import assert from "node:assert/strict";
import test from "node:test";
import { once } from "node:events";
import { createPortraitServer } from "../server/portrait.mjs";
import { analyze, editPhoto, ServiceError } from "../server/provider.mjs";
import { isPortraitPlan } from "../src/portrait.ts";

const urlOrigin = "https://photos.example";
const scene =
  "data:image/jpeg;base64," +
  Buffer.concat([
    Buffer.from([255, 216, 255, 224]),
    Buffer.alloc(32),
    Buffer.from([255, 217]),
  ]).toString("base64");
const input = { photo: scene, device: "camera", equipment: "R50" };
const plan = {
  title: "窗边",
  observation: "背景有木条",
  camera: "向右挪",
  pose: "肩朝窗",
  light: "自然侧光",
  stop: "让开木条",
  move: "right",
  shoulders: "left",
  gaze: "front",
  hands: "waist",
  settings: [
    { label: "快门", value: "1/200 秒" },
    { label: "ISO", value: "自动" },
  ],
  dark: "转向窗光",
  blur: "提高快门",
};
async function fixture(t, overrides = {}) {
  const server = createPortraitServer({
    env: {
      OPENAI_API_KEY: "test-only",
      PORTRAIT_ORIGINS: urlOrigin,
      PORTRAIT_DAILY_CALLS: "6",
    },
    planProvider: async () => plan,
    imageProvider: async () => scene,
    ...overrides,
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    const closed = once(server, "close");
    server.close();
    server.closeAllConnections();
    await closed;
  });
  const base = "http://127.0.0.1:" + server.address().port + "/api/portrait/";
  return (path, data?, origin = urlOrigin, language = "zh") =>
    fetch(base + path, {
      method: data === undefined ? "GET" : "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: origin,
        "Accept-Language": language,
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
}
test("routes keep origin, image validation and configured state separate", async (t) => {
  const req = await fixture(t);
  assert.equal(
    (await req("status")).headers.get("access-control-allow-origin"),
    urlOrigin,
  );
  assert.equal((await req("plan", input, "https://other.example")).status, 403);
  assert.equal(
    (await req("plan", { ...input, photo: "https://other.example/test.jpg" }))
      .status,
    400,
  );
  const offline = await fixture(t, { env: { PORTRAIT_ORIGINS: urlOrigin } });
  assert.deepEqual(await (await offline("status")).json(), {
    configured: false,
  });
  assert.equal((await offline("plan", input)).status, 503);
});
test("reference uses the original plan and photo, rejects replay and reserves quota", async (t) => {
  const req = await fixture(t, {
    env: {
      OPENAI_API_KEY: "test",
      PORTRAIT_ORIGINS: urlOrigin,
      PORTRAIT_DAILY_CALLS: "2",
    },
    imageProvider: async (data) => {
      assert.deepEqual(data.plan, plan);
      assert.equal(data.photo, scene);
      return scene;
    },
  });
  const result = await (await req("plan", input)).json();
  assert.ok(isPortraitPlan(result.plan));
  assert.equal((await req("plan", input)).status, 429);
  assert.deepEqual(
    await (await req("reference", { ticket: result.ticket })).json(),
    { image: scene },
  );
  assert.equal((await req("reference", { ticket: result.ticket })).status, 410);
});
test("image failure allows bounded retry, expiry invalidates unused tickets", async (t) => {
  let time = 0,
    attempts = 0;
  const req = await fixture(t, {
    now: () => time,
    imageProvider: async () => {
      attempts++;
      throw new ServiceError(502, "生成失败");
    },
  });
  const result = await (await req("plan", input)).json();
  assert.equal((await req("reference", { ticket: result.ticket })).status, 502);
  assert.equal((await req("reference", { ticket: result.ticket })).status, 502);
  assert.equal((await req("reference", { ticket: result.ticket })).status, 410);
  assert.equal(attempts, 2);
  const other = await (await req("plan", input)).json();
  time = 610_000;
  assert.equal((await req("reference", { ticket: other.ticket })).status, 410);
});
test("a concurrent reference request cannot start a second paid edit", async (t) => {
  let begin, finish;
  const started = new Promise((resolve) => {
    begin = resolve;
  });
  const req = await fixture(t, {
    imageProvider: async () => {
      begin();
      await new Promise((resolve) => {
        finish = resolve;
      });
      return scene;
    },
  });
  const { ticket } = await (await req("plan", input)).json();
  const pending = req("reference", { ticket });
  await started;
  try {
    assert.equal((await req("reference", { ticket })).status, 409);
  } finally {
    finish();
  }
  assert.equal((await pending).status, 200);
});
test("OpenAI adapters send image input and strict schema, then multipart edit with original", async (t) => {
  let stage = 0;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(opts.headers.Authorization, "Bearer fixture");
    if (stage++ === 0) {
      assert.equal(url, "https://api.openai.com/v1/responses");
      const body = JSON.parse(opts.body);
      assert.equal(body.input[0].content[1].image_url, scene);
      assert.equal(body.store, false);
      assert.equal(body.text.format.strict, true);
      return Response.json({
        output: [
          {
            content: [
              {
                type: "output_text",
                text: JSON.stringify({ ...plan, usable: true }),
              },
            ],
          },
        ],
      });
    }
    assert.equal(url, "https://api.openai.com/v1/images/edits");
    assert.equal(opts.body.get("image").type, "image/jpeg");
    assert.equal(opts.body.get("output_format"), "jpeg");
    assert.ok(opts.body.get("prompt").includes(plan.pose));
    return Response.json({ data: [{ b64_json: scene.split(",")[1] }] });
  });
  const p = await analyze({
    key: "fixture",
    visionModel: "fixture",
    device: "phone",
    equipment: "",
    photo: scene,
  });
  assert.deepEqual(p, plan);
  assert.equal(
    await editPhoto({
      key: "fixture",
      imageModel: "fixture",
      photo: scene,
      plan: p,
    }),
    scene,
  );
});

test("portrait requests honor English and reject unsupported locales before calling the provider", async (t) => {
  let calls = 0;
  const req = await fixture(t, {
    planProvider: async (data) => {
      calls++;
      assert.equal(data.language, "en");
      assert.equal(data.equipment, input.equipment);
      return plan;
    },
  });
  assert.equal((await req("plan", { ...input, language: "en" })).status, 200);
  const invalid = await req(
    "plan",
    { ...input, language: "fr" },
    urlOrigin,
    "en",
  );
  assert.equal(invalid.status, 400);
  assert.equal(
    (await invalid.json()).error,
    "Invalid photo or gear settings. Select the photo again.",
  );
  assert.equal(calls, 1);
  const offline = await fixture(t, { env: { PORTRAIT_ORIGINS: urlOrigin } });
  const response = await offline("plan", input, urlOrigin, "en");
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /^The site is connecting/);
});

test("English model instructions change prose language without changing schema enums", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, opts) => {
    const body = JSON.parse(opts.body);
    assert.match(
      body.instructions,
      /every user-facing text field in concise English/,
    );
    assert.ok(!body.instructions.includes("只用简体中文短句"));
    assert.deepEqual(body.text.format.schema.properties.move.enum, [
      "left",
      "right",
      "forward",
      "back",
      "stay",
    ]);
    return Response.json({
      output: [
        {
          content: [
            {
              type: "output_text",
              text: JSON.stringify({ ...plan, usable: true }),
            },
          ],
        },
      ],
    });
  });
  assert.deepEqual(
    await analyze({
      key: "fixture",
      visionModel: "fixture",
      photo: scene,
      device: "phone",
      equipment: "",
      language: "en",
    }),
    plan,
  );
});
