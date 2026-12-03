import {
  jsx as reactJsx,
  jsxs as reactJsxs,
  Fragment,
} from "react/jsx-runtime";
import { t } from "./core.ts";
export { Fragment };
export type { JSX } from "react/jsx-runtime";

export function localizedProps(type: unknown, input: unknown) {
  const props =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : null;
  if (
    !props ||
    props["data-i18n"] === "off" ||
    (typeof type !== "string" && type !== Fragment)
  )
    return props;
  const result = { ...props };
  function children(value: unknown): unknown {
    if (typeof value === "string") return t(value);
    if (!Array.isArray(value)) return value;
    // Translate adjoining text and number nodes as a sentence, retaining elements and keys.
    const output: unknown[] = [];
    let pending = "";
    const flush = () => {
      if (pending) output.push(t(pending));
      pending = "";
    };
    for (const child of value) {
      if (typeof child === "string" || typeof child === "number")
        pending += child;
      else {
        flush();
        output.push(child);
      }
    }
    flush();
    return output;
  }
  if (type !== "textarea" && type !== "script" && type !== "style")
    result.children = children(props.children);
  for (const name of [
    "title",
    "placeholder",
    "alt",
    "aria-label",
    "aria-description",
    "aria-valuetext",
  ]) {
    if (typeof props[name] === "string") result[name] = t(props[name]);
  }
  return result;
}
export const jsx: typeof reactJsx = (type, props, key) =>
  reactJsx(type, localizedProps(type, props), key);
export const jsxs: typeof reactJsxs = (type, props, key) =>
  reactJsxs(type, localizedProps(type, props), key);
