import { messages } from "./messages.ts";

export type Language = "zh" | "en";
export const LANGUAGE_KEY = "frame-language-v1";
const listeners = new Set<() => void>();
function storedLanguage(): Language {
  try {
    return globalThis.localStorage?.getItem(LANGUAGE_KEY) === "en"
      ? "en"
      : "zh";
  } catch {
    return "zh";
  }
}
let language: Language = storedLanguage();
export const getLanguage = () => language;
export const localeTag = () => (language === "en" ? "en-US" : "zh-CN");
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function setLanguage(next: Language) {
  if (next !== "zh" && next !== "en") return;
  const changed = next !== language;
  language = next;
  try {
    globalThis.localStorage?.setItem(LANGUAGE_KEY, next);
  } catch {
    /* Session switching still works. */
  }
  if (typeof document !== "undefined")
    document.documentElement.lang = localeTag();
  if (changed) {
    for (const listener of listeners) listener();
    if (typeof window !== "undefined") {
      const message = { type: "frame-language", language: next };
      if (window.parent !== window)
        window.parent.postMessage(message, window.location.origin);
      document
        .querySelectorAll("iframe")
        .forEach((frame) =>
          frame.contentWindow?.postMessage(message, window.location.origin),
        );
    }
  }
}
if (typeof window !== "undefined") {
  document.documentElement.lang = localeTag();
  window.addEventListener("storage", (event) => {
    if (event.key === LANGUAGE_KEY)
      setLanguage(event.newValue === "en" ? "en" : "zh");
  });
  window.addEventListener("message", (event) => {
    const knownSource =
      event.source === window.parent ||
      [...document.querySelectorAll("iframe")].some(
        (frame) => frame.contentWindow === event.source,
      );
    if (
      event.origin === window.location.origin &&
      knownSource &&
      event.data?.type === "frame-language"
    )
      setLanguage(event.data.language);
  });
}

const normalize = (value: string) => value.replace(/\s+/g, " ").trim();
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const templates = Object.entries(messages)
  .filter(([key]) => /\{\d+\}/.test(key))
  .sort(([a], [b]) => b.length - a.length)
  .map(([key, value]) => ({
    pattern: new RegExp(
      "^" +
        key
          .split(/\{\d+\}/)
          .map(escape)
          .join("(.+?)") +
        "$",
    ),
    value,
  }));
// Fallback supports JSX sentences split by a number or an inline element.
const phrases = Object.keys(messages)
  .filter((key) => /[\u3400-\u9fff]/.test(key) && !/[{}<>]/.test(key))
  .sort((a, b) => b.length - a.length);
const phrasePattern = new RegExp(phrases.map(escape).join("|"), "g");
export function t(source: string, locale: Language = language): string {
  if (locale !== "en" || !/[\u3400-\u9fff]/.test(source)) return source;
  const key = normalize(source);
  let result = messages[key];
  if (result === undefined) {
    for (const template of templates) {
      const match = key.match(template.pattern);
      if (match) {
        result = template.value.replace(/\{(\d+)\}/g, (_, index) =>
          t(match[Number(index) + 1], locale),
        );
        break;
      }
    }
  }
  if (result === undefined)
    result = key
      .replace(phrasePattern, (phrase) => " " + messages[phrase] + " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\s+([.,;?!:])/g, "$1");
  return (
    (source.match(/^\s*/)?.[0] ?? "") +
    result +
    (source.match(/\s*$/)?.[0] ?? "")
  );
}

export function localizeTitle(source: string) {
  const update = () => {
    document.title = t(source);
  };
  update();
  return subscribe(update);
}
