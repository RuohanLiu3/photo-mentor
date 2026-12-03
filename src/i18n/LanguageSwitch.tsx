import { useSyncExternalStore } from "react";
import { getLanguage, setLanguage, subscribe } from "./core.ts";
export const useLanguage = () =>
  useSyncExternalStore(subscribe, getLanguage, () => "zh" as const);
export function LanguageSwitch() {
  const language = useLanguage();
  return (
    <button
      className="language-switch"
      type="button"
      data-i18n="off"
      lang={language === "zh" ? "en" : "zh-CN"}
      aria-label={language === "zh" ? "Switch to English" : "切换为中文"}
      onClick={() => setLanguage(language === "zh" ? "en" : "zh")}
    >
      {language === "zh" ? "English" : "中文"}
    </button>
  );
}
