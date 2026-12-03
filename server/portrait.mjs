import { t } from "../src/i18n/core.ts";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { analyze, editPhoto, ServiceError } from "./provider.mjs";

const base = "/api/portrait";
const minute = 60_000;
const day = 24 * 60 * minute;
const fail = (status, message) => new ServiceError(status, message);

async function readJson(req, limit) {
  if (req.headers["content-type"]?.split(";")[0] !== "application/json")
    throw fail(415, "请发送 JSON 格式的照片请求。");
  if (Number(req.headers["content-length"]) > limit)
    throw fail(413, "照片过大，请缩小后重试。");
  const parts = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > limit) throw fail(413, "照片过大，请缩小后重试。");
    parts.push(part);
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString("utf8"));
  } catch {
    throw fail(400, "照片请求格式错误。");
  }
}

function validPhoto(photo) {
  if (
    typeof photo !== "string" ||
    !photo.startsWith("data:image/jpeg;base64,/9j/")
  )
    return false;
  const data = photo.slice("data:image/jpeg;base64,".length);
  if (
    data.length < 24 ||
    data.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(data)
  )
    return false;
  const bytes = Buffer.from(data, "base64");
  return bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9;
}

export function createPortraitServer({
  env = process.env,
  planProvider = analyze,
  imageProvider = editPhoto,
  now = Date.now,
} = {}) {
  const origins = new Set(
    (env.PORTRAIT_ORIGINS ?? "http://127.0.0.1:5173,http://localhost:5173")
      .split(",")
      .map((v) => v.trim()),
  );
  const parsedLimit = Number(env.PORTRAIT_DAILY_CALLS ?? 24);
  if (!Number.isSafeInteger(parsedLimit) || parsedLimit < 1)
    throw new Error("PORTRAIT_DAILY_CALLS must be a positive integer");
  const tickets = new Map();
  const callers = new Map();
  const starts = [];
  let active = 0;
  function clean() {
    const t = now();
    for (const [id, entry] of tickets)
      if (entry.expires <= t && !entry.busy) tickets.delete(id);
    for (const [id, entry] of callers) if (t >= entry.until) callers.delete(id);
    while (starts.length && t - starts[0] >= day) starts.shift();
  }
  const timer = setInterval(clean, minute).unref();
  function reserve(ip, slots = 1) {
    clean();
    const rate = callers.get(ip) ?? { count: 0, until: now() + 10 * minute };
    if (starts.length + slots > parsedLimit)
      throw fail(429, "今日 AI 体验额度已用完，请稍后再来。");
    if (rate.count + slots > 8 || active >= 3)
      throw fail(429, "当前请求较多，请稍后再试。");
    for (let i = 0; i < slots; i++) starts.push(now());
    rate.count += slots;
    callers.set(ip, rate);
    active++;
  }
  const server = createServer(async (req, res) => {
    const language = req.headers["accept-language"]?.startsWith("en")
      ? "en"
      : "zh";
    const origin = req.headers.origin;
    const path = req.url?.split("?")[0];
    const send = (status, data) => {
      if (!res.destroyed)
        res
          .writeHead(status, {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          })
          .end(
            JSON.stringify(
              data?.error ? { ...data, error: t(data.error, language) } : data,
            ),
          );
    };
    const aborted = new AbortController();
    res.on("close", () => {
      if (!res.writableEnded) aborted.abort();
    });
    try {
      if (req.method === "GET" && path === "/health")
        return send(200, { status: "ok" });
      if (origin && !origins.has(origin))
        throw fail(403, "当前网站无权调用此接口。");
      if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
      }
      if (req.method === "OPTIONS") {
        res
          .writeHead(204, {
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Max-Age": "600",
          })
          .end();
        return;
      }
      if (req.method === "GET" && path === base + "/status")
        return send(200, { configured: Boolean(env.OPENAI_API_KEY) });
      if (
        req.method !== "POST" ||
        ![base + "/plan", base + "/reference"].includes(path)
      )
        throw fail(404, "找不到接口。");
      const key = env.OPENAI_API_KEY;
      if (!key) throw fail(503, "网站正在连接 AI 服务，可先查看窗边人像示例。");
      const ip =
        (env.RENDER && typeof req.headers["x-forwarded-for"] === "string"
          ? req.headers["x-forwarded-for"].split(",").at(-1).trim()
          : req.socket.remoteAddress) || "local";
      if (path === base + "/plan") {
        const data = await readJson(req, 2_550_000);
        if (
          !validPhoto(data?.photo) ||
          !["phone", "camera"].includes(data.device) ||
          typeof data.equipment !== "string" ||
          data.equipment.length > 160 ||
          (data.language !== undefined && !["zh", "en"].includes(data.language))
        )
          throw fail(400, "照片或器材设置无效，请重新选择照片。");
        reserve(ip, 2);
        try {
          const plan = await planProvider({
            key,
            visionModel: env.OPENAI_VISION_MODEL || "gpt-5.4-mini",
            photo: data.photo,
            device: data.device,
            equipment: data.equipment,
            language: data.language ?? language,
            signal: AbortSignal.any([
              aborted.signal,
              AbortSignal.timeout(90_000),
            ]),
          });
          if (aborted.signal.aborted) return;
          const ticket = randomUUID();
          tickets.set(ticket, {
            plan,
            photo: data.photo,
            expires: now() + 10 * minute,
            attempts: 0,
            busy: false,
          });
          send(200, { plan, ticket });
        } finally {
          active--;
        }
        return;
      }
      const data = await readJson(req, 256);
      clean();
      const entry = tickets.get(data?.ticket);
      if (!entry || entry.expires <= now())
        throw fail(410, "这次生成会话已结束，请重新分析现场照。");
      if (entry.busy) throw fail(409, "这张参考成片正在生成。");
      reserve(ip, entry.attempts === 0 ? 0 : 1);
      entry.busy = true;
      entry.attempts++;
      try {
        const image = await imageProvider({
          key,
          imageModel: env.OPENAI_IMAGE_MODEL || "gpt-image-2.5-sunburst",
          photo: entry.photo,
          plan: entry.plan,
          signal: AbortSignal.any([
            aborted.signal,
            AbortSignal.timeout(240_000),
          ]),
        });
        tickets.delete(data.ticket);
        send(200, { image });
      } finally {
        active--;
        entry.busy = false;
        if (entry.attempts >= 2) tickets.delete(data.ticket);
      }
    } catch (err) {
      send(err instanceof ServiceError ? err.status : 500, {
        error:
          err instanceof ServiceError
            ? err.message
            : "服务暂时不可用，请稍后重试。",
      });
    }
  });
  server.on("close", () => clearInterval(timer));
  return server;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const port = Number(process.env.PORT ?? 8787);
  createPortraitServer().listen(
    port,
    process.env.RENDER ? "0.0.0.0" : process.env.HOST || "127.0.0.1",
    () => console.log("Portrait API listening on port", port),
  );
}
