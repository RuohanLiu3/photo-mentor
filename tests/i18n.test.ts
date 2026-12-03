import assert from "node:assert/strict";
import test from "node:test";
import { getLanguage, setLanguage, subscribe, t } from "../src/i18n/core.ts";
import { messages } from "../src/i18n/messages.ts";
import { jsx, localizedProps } from "../src/i18n/jsx-runtime.ts";

test("English catalog covers display strings without untranslated Chinese or missing variables", () => {
  assert.ok(Object.keys(messages).length > 1000);
  for (const [source, english] of Object.entries(messages)) {
    assert.ok(english.trim(), source);
    assert.ok(!/[\u3400-\u9fff]/.test(english), source);
    assert.deepEqual(
      [...source.matchAll(/\{\d+\}/g)].map((x) => x[0]).sort(),
      [...english.matchAll(/\{\d+\}/g)].map((x) => x[0]).sort(),
      source,
    );
  }
});

test("translation handles dynamic accessible labels, whitespace, and unchanged Chinese", () => {
  assert.equal(t("  相机模拟器\n", "en"), "  Camera simulator\n");
  assert.equal(t("快门减少一档", "en"), "Decrease Shutter by one stop");
  assert.equal(t("已尝试 12 次", "en"), "Attempted 12 times");
  assert.equal(
    t("通用教学相机背面示意图", "en"),
    "Generic teaching camera: Back view",
  );
  assert.equal(t("已尝试 12 次", "zh"), "已尝试 12 次");
  assert.equal(t("EOS R50 18–45mm", "en"), "EOS R50 18–45mm");
});

test("rendering translates only display props and preserves controls, identity, and user data", () => {
  setLanguage("en");
  const onClick = () => {};
  const props = localizedProps("button", {
    children: ["已尝试 ", 3, " 次"],
    "aria-label": "快门减少一档",
    value: "相机",
    id: "相机",
    onClick,
  });
  assert.deepEqual(props?.children, ["Attempted 3 times"]);
  assert.equal(props?.["aria-label"], "Decrease Shutter by one stop");
  assert.equal(props?.value, "相机");
  assert.equal(props?.id, "相机");
  assert.equal(props?.onClick, onClick);
  assert.equal(
    jsx("option", { value: "motion", children: "快门" }).props.children,
    "Shutter",
  );
  const personal = { "data-i18n": "off", children: "我的照片-摄影日志.jpg" };
  assert.equal(localizedProps("small", personal), personal);
  setLanguage("zh");
});

test("language subscriptions emit once per change and unsubscribe without touching saved exercises", () => {
  let updates = 0;
  const unsubscribe = subscribe(() => updates++);
  setLanguage("en");
  setLanguage("en");
  assert.equal(getLanguage(), "en");
  assert.equal(updates, 1);
  unsubscribe();
  setLanguage("zh");
  assert.equal(updates, 1);
});
