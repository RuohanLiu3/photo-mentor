// Workbench pages keep their original hash links and local storage origin.
import { localizeTitle } from "./i18n/core.ts";
import "./i18n/language.css";
localizeTitle(document.title);
const showValley = () =>
  !new URLSearchParams(location.search).has("workbench") &&
  ["", "#/", "#dock", "#hut"].includes(location.hash);

const valley = showValley();
window.addEventListener("hashchange", () => {
  if (valley !== showValley()) location.reload();
});

const launch = {
  valley: () => import("../prototypes/snow-valley/site.js"),
  workbench: () => import("./main.tsx"),
};
void launch[valley ? "valley" : "workbench"]();
