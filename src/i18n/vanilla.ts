import { getLanguage, setLanguage, subscribe, t } from "./core.ts";

export function mountLanguageSwitch(parent: Element) {
  if (parent.querySelector(":scope > .language-switch")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "language-switch";
  button.dataset.i18n = "off";
  const update = () => {
    const english = getLanguage() === "en";
    button.textContent = english ? "中文" : "English";
    button.lang = english ? "zh-CN" : "en";
    button.setAttribute(
      "aria-label",
      english ? "切换为中文" : "Switch to English",
    );
  };
  button.addEventListener("click", () =>
    setLanguage(getLanguage() === "en" ? "zh" : "en"),
  );
  update();
  subscribe(update);
  parent.append(button);
}

// Only the vanilla valley is observed. React translates before rendering.
export function localizeValley(root: HTMLElement) {
  const originals = new WeakMap<Node, { source: string; rendered: string }>();
  const attributes = new WeakMap<
    Element,
    Map<string, { source: string; rendered: string }>
  >();
  const names = [
    "aria-label",
    "aria-description",
    "title",
    "alt",
    "placeholder",
    "data-caption",
  ];
  const skip = (element: Element | null) =>
    element?.closest('script, style, textarea, [data-i18n="off"]');
  const observer = new MutationObserver(update);
  function update() {
    observer.disconnect();
    root.lang = getLanguage() === "en" ? "en-US" : "zh-CN";
    for (const selector of [
      ".top-actions",
      ".deskbar > div",
      ".chalk-heading",
    ]) {
      root.querySelectorAll(selector).forEach(mountLanguageSwitch);
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (skip(node.parentElement)) continue;
      const value = node.nodeValue ?? "";
      const previous = originals.get(node);
      const source =
        previous && value === previous.rendered ? previous.source : value;
      const rendered = t(source);
      originals.set(node, { source, rendered });
      if (value !== rendered) node.nodeValue = rendered;
    }
    for (const element of [root, ...root.querySelectorAll("*")]) {
      if (skip(element)) continue;
      const records = attributes.get(element) ?? new Map();
      for (const name of names) {
        const value = element.getAttribute(name);
        if (value === null) {
          records.delete(name);
          continue;
        }
        const previous = records.get(name);
        const source =
          previous && value === previous.rendered ? previous.source : value;
        const rendered = t(source);
        records.set(name, { source, rendered });
        if (value !== rendered) element.setAttribute(name, rendered);
      }
      attributes.set(element, records);
    }
    observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: names,
    });
  }
  subscribe(update);
  update();
}
