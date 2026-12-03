import markup from "./interface.html?raw";
import still from "./assets/still.webp";
import dockRoom from "./assets/dockRoom.webp";
import fieldRoom from "./assets/fieldRoom.webp";
import "./game.css";
import "./chalk-lesson.css";
import { localizeTitle } from "../../src/i18n/core.ts";
import { localizeValley } from "../../src/i18n/vanilla.ts";

localizeTitle("雪线摄影谷 · 取景 FRAME");
document.querySelector('meta[name="theme-color"]').content = "#0a172b";
document.documentElement.style.background = "#0a172b";
document.body.style.margin = "0";
document.getElementById("root").innerHTML = markup;

const site = new URL("./", document.baseURI);
const root = document.getElementById("frame-snow-game");
root.dataset.siteBase = site.href;
localizeValley(root);
const images = { still, dockRoom, fieldRoom };
for (const key of ["position", "pose", "portrait"]) {
  images[key] = new URL("portrait-example/window-" + key + ".webp", site).href;
}
const data = document.createElement("script");
data.type = "application/json";
data.id = "frame-valley-images";
data.textContent = JSON.stringify(images);
root.append(data);
void import("./game.js");
