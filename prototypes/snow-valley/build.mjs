import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { rolldown } from "rolldown";

const source = dirname(fileURLToPath(import.meta.url));
const project = resolve(source, "../..");
const output = join(project, "output", "design-research", "snow-mountain");
const read = (file) => readFile(join(source, file), "utf8");
const bundle = await rolldown({
  input: join(source, "game.js"),
  platform: "browser",
  treeshake: true,
});
const { output: compiled } = await bundle.generate({
  format: "iife",
  minify: true,
  comments: { legal: false },
});
await bundle.close();
const css = (await read("game.css")) + "\n" + (await read("chalk-lesson.css"));
const ui = await read("interface.html");
const threeEntry = fileURLToPath(import.meta.resolve("three"));
const license = await readFile(
  resolve(dirname(threeEntry), "../LICENSE"),
  "utf8",
);
const assetPaths = {
  still: join(source, "assets", "still.webp"),
  dockRoom: join(source, "assets", "dockRoom.webp"),
  fieldRoom: join(source, "assets", "fieldRoom.webp"),
};
for (const key of ["position", "pose", "portrait"])
  assetPaths[key] = join(
    project,
    "public",
    "portrait-example",
    "window-" + key + ".webp",
  );
const images = {};
for (const [key, path] of Object.entries(assetPaths))
  images[key] =
    "data:image/webp;base64," + (await readFile(path)).toString("base64");
const scripts =
  '<script type="application/json" id="frame-valley-images">' +
  JSON.stringify(images) +
  "</script>\n<script>/*\n" +
  license.replaceAll("*/", "* /") +
  "*/\n" +
  compiled[0].code.replaceAll(/<\/script/gi, "<\\/script") +
  "\n</script>";
function content(embedded) {
  return (
    "<style>\n" +
    css +
    "\n</style>\n" +
    ui.replace(
      'id="frame-snow-game"',
      'id="frame-snow-game" data-embed="' + embedded + '"',
    ) +
    scripts
  );
}
const document =
  '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="icon" href="data:,"><title>雪线摄影谷 · 取景 FRAME</title><style>html,body{margin:0;background:#0a172b}</style></head><body>\n' +
  content(false) +
  "\n</body></html>\n";
await mkdir(output, { recursive: true });
await writeFile(join(output, "雪线摄影谷-3D试玩.html"), document);
if (process.argv[2]) {
  const fragment = content(true);
  if (Buffer.byteLength(fragment) >= 1_000_000)
    throw new Error("Inline scene exceeds size limit");
  await writeFile(resolve(process.argv[2]), fragment);
}
console.log("Standalone game size", Buffer.byteLength(document), "bytes");
