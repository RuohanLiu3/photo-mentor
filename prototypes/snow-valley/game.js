import { createScene, moods } from "./scene.js";
import { createStillMap } from "./fallback.js";
import { icon } from "./field-icons.js";
import { PerspectiveCamera, Vector3 } from "three";
import { DOCK, HUT } from "./model.js";
import { roomView } from "./room-views.js";
import { createChalkLesson } from "./chalk-lesson.js";

const root = document.getElementById("frame-snow-game");
const find = (sel) => root.querySelector(sel),
  all = (sel) => Array.from(root.querySelectorAll(sel));
const assets = JSON.parse(
  document.getElementById("frame-valley-images").textContent,
);
const inline = root.dataset.embed === "true";
const siteBase =
  root.dataset.siteBase ||
  "https://ruohanliu3.github.io/photo-mentor/";
const workbenchBase = root.dataset.siteBase
  ? siteBase + "?workbench=1#"
  : siteBase + "#";
const destinations = {
  learn: [
    "摄影课程",
    "通过已有的快门、景深和构图课程，用同一个场景观察每种调整。",
    "/learn",
  ],
  motion: [
    "快门练习",
    "调整快门、光圈和 ISO，试着同时控制运动模糊和画面亮度。",
    "/lesson/motion",
  ],
  depth: [
    "景深练习",
    "调整光圈，观察背景清晰度怎样影响人物和环境的关系。",
    "/lesson/depth",
  ],
  composition: [
    "构图练习",
    "移动机位，使背景线条和人物头部错开。",
    "/lesson/composition",
  ],
  styles: ["风格样片", "查看风格样片，带着想尝试的表达进入练习。", "/styles"],
  simulator: [
    "桌上相机 · 模拟器",
    "选择相机，调节光圈、快门和 ISO，观察取舍。",
    "/simulator",
  ],
  coach: ["情境拍摄示例", "通过内置场景练习机位、构图和用光。", "/coach"],
  journal: ["摄影日志", "查看个人器材、收藏、练习和对比记录。", "/journal"],
  portrait: [
    "AI 人像实拍指导",
    "拍下人物和环境，生成参考成片、机位图、动作图与设备参数。",
    "/portrait",
  ],
  gear: ["器材架", "了解机身和镜头，选择适合此次拍摄的组合。", "/gear"],
  photos: ["照片对比台", "放上两张自己的照片，手动对照构图与用光。", "/photos"],
};
const rooms = {
  dock: {
    title: "码头摄影教室",
    primary: "learn",
    extras: [
      "motion",
      "depth",
      "composition",
      "styles",
      "simulator",
      "coach",
      "journal",
    ],
  },
  hut: {
    title: "半山实拍指导站",
    primary: "portrait",
    extras: ["gear", "photos"],
  },
};
const hints = {
  position: [
    "看着取景框向右挪，等背景木条离开头顶就停。",
    "俯视机位图，摄影师向右移动，窗在模特左侧。",
    "position",
  ],
  pose: [
    "让她把肩膀转向窗，双手捧杯，眼睛看回镜头。你可以把这句话直接说给模特听。",
    "模特侧肩捧杯的动作示意。",
    "pose",
  ],
  phone: [
    "这张窗边示例先用 1× 主摄，点按近眼对焦。亮侧脸颊还能看见纹理时再按快门。",
    "窗边目标人像，靠窗一侧保留肤色层次。",
    "portrait",
  ],
  camera: [
    "这扇窗边可从 1/200 秒、f/2.8、自动 ISO 起拍。镜头支持时开启人眼对焦，放大检查睫毛和杯沿。",
    "调整后的窗边半身人像。",
    "portrait",
  ],
};
const objects = {
  learn: ["构图黑板", "打开摄影课程", "board"],
  simulator: ["胶片相机", "打开相机模拟器", "camera"],
  journal: ["摄影手记", "打开摄影日志", "book"],
  styles: ["晾片绳", "查看风格样片", "photos"],
  lamp: ["工作灯", "切换工作灯", "lamp"],
  portrait: ["机位图", "上传现场照，获取 AI 指导", "route"],
  guide: ["机器人", "问机器人", "robot"],
  gear: ["镜头组", "查看器材架", "gear"],
  photos: ["阅片灯箱", "打开照片对比台", "photos"],
};
const localMarks = {
  dock: {
    learn: [0, 1.4, -DOCK.depth / 2 + 0.21],
    simulator: [-0.44, 0.99, -0.16],
    journal: [0.35, 0.903, -0.13],
    styles: [1.85, 1.48, -DOCK.depth / 2 + 0.29],
  },
  hut: {
    portrait: [0, 1.4, -HUT.depth / 2 + 0.21],
    guide: [0.69, 1.38, -0.12],
    gear: [-0.6, 0.99, -0.37],
    photos: [-1.45, 1.18, -0.47],
  },
};
function bakedMarkers(place, aspect) {
  const site = place === "dock" ? DOCK : HUT;
  const view = roomView(site, "wide", aspect),
    camera = new PerspectiveCamera(view.fov, aspect, 0.07, 180);
  camera.position.copy(view.eye);
  camera.lookAt(view.target);
  camera.updateMatrixWorld();
  return Object.entries(localMarks[place]).map(([key, [x, y, z]]) => {
    const p = new Vector3(x + site.x, y + site.y, z + site.z).project(camera);
    return [key, [0.5 + p.x * 0.5, 0.5 - p.y * 0.5]];
  });
}
const menuIcons = {
  motion: "camera",
  depth: "portrait",
  composition: "wide",
  coach: "route",
  photo: "camera",
  dock: "board",
  hut: "route",
  robot: "robot",
};
let engine,
  screen = "map",
  place = "",
  originButton = null,
  openRobotAfter = false,
  staticMode = false,
  lastBench = "",
  benchTrigger = null;
let arrivalTimer = null,
  lastPoints = null,
  paperTrigger = null;
const canvas = find(".valley-canvas"),
  hintsLayer = find(".object-signs"),
  hint = find(".object-hint");
const book = find(".book-sheet"),
  viewChoices = find(".view-choices"),
  viewToggle = find(".view-toggle");
for (const el of all("[data-glyph]")) el.innerHTML = icon(el.dataset.glyph);
const announce = (value) => {
  find(".game-status").textContent = value;
};
function hover(key, x, y) {
  const active =
    Boolean(key) &&
    screen === "room" &&
    book.hidden &&
    find(".robot-notes").hidden &&
    find(".local-detail").hidden;
  canvas.toggleAttribute("data-actionable", active);
  hint.hidden = !active;
  if (!active) return;
  const rect = canvas.getBoundingClientRect();
  hint.textContent = objects[key]?.[0] || "";
  hint.style.left =
    Math.max(
      4,
      Math.min(x - rect.left + 14, rect.width - hint.offsetWidth - 4),
    ) + "px";
  hint.style.top =
    Math.max(
      4,
      Math.min(y - rect.top + 14, rect.height - hint.offsetHeight - 4),
    ) + "px";
}
function locate(points) {
  for (const [k, p] of Object.entries(points)) {
    const el = find("." + k + "-pin");
    if (!el) continue;
    el.style.left = p.x * 100 + "%";
    el.style.top = p.y * 100 + "%";
    el.hidden =
      !p.visible || p.x < 0.035 || p.x > 0.96 || p.y < 0.09 || p.y > 0.96;
  }
}
function onMarkers(points) {
  lastPoints = points;
  if (screen !== "room" || staticMode) return;
  positionMarkers(points);
}
const nearbyOffsets = [
  [0, 0],
  [0, -28],
  [0, 28],
  [-28, 0],
  [28, 0],
  [-30, -26],
  [30, -26],
  [-30, 26],
  [30, 26],
  [0, -52],
  [0, 52],
];
function positionMarkers(points) {
  const width = hintsLayer.clientWidth,
    height = hintsLayer.clientHeight,
    occupied = [];
  for (const el of hintsLayer.children) {
    const p = points?.[el.dataset.object];
    el.hidden =
      !p?.visible || p.x < 0.025 || p.x > 0.975 || p.y < 0.05 || p.y > 0.95;
    if (el.hidden) continue;
    const x = p.x * width,
      y = p.y * height;
    // On small projections, spread adjacent touch targets while keeping a fine
    // leader attached to the original point on the lens, journal or robot.
    const [dx, dy] =
      nearbyOffsets.find(
        ([a, b]) =>
          x + a >= 21 &&
          x + a <= width - 21 &&
          y + b >= 21 &&
          y + b <= height - 21 &&
          occupied.every(
            ([ox, oy]) =>
              Math.abs(x + a - ox) >= 43 || Math.abs(y + b - oy) >= 43,
          ),
      ) || nearbyOffsets[0];
    occupied.push([x + dx, y + dy]);
    el.style.left = x + dx + "px";
    el.style.top = y + dy + "px";
    el.style.setProperty("--line-length", Math.hypot(dx, dy) + "px");
    el.style.setProperty("--line-angle", Math.atan2(-dy, -dx) + "rad");
    el.dataset.align =
      (x + dx) / width > 0.74
        ? "left"
        : (x + dx) / width < 0.16
          ? "right"
          : "center";
  }
}
function positionStillMarkers() {
  if (!staticMode || screen !== "room" || !localMarks[place]) return;
  const img = find(".still-image"),
    stage = find(".scene-wrap").getBoundingClientRect(),
    rect = img.getBoundingClientRect();
  positionMarkers(
    Object.fromEntries(
      bakedMarkers(
        place,
        img.naturalWidth / img.naturalHeight || 1100 / 720,
      ).map(([id, [x, y]]) => [
        id,
        {
          visible: true,
          x: (rect.left - stage.left + x * rect.width) / stage.width,
          y: (rect.top - stage.top + y * rect.height) / stage.height,
        },
      ]),
    ),
  );
}
function makeMarker(id) {
  const [name, action, glyph] = objects[id],
    b = document.createElement("button");
  b.type = "button";
  b.className = "object-pin" + (id === "lamp" ? " lamp-switch" : "");
  b.dataset.object = id;
  b.setAttribute("aria-label", action);
  b.innerHTML =
    '<span class="wisp"></span><span class="object-glyph">' +
    icon(glyph) +
    '</span><span class="object-name"></span>';
  b.querySelector(".object-name").textContent = name;
  if (id === rooms[place].primary) b.dataset.keyObject = "true";
  return b;
}
function fillRoom() {
  const ids = Object.keys(localMarks[place]);
  if (!staticMode) ids.push("lamp");
  hintsLayer.replaceChildren(...ids.map(makeMarker));
  if (staticMode) requestAnimationFrame(positionStillMarkers);
  else {
    positionMarkers(lastPoints);
    const lamp = find(".lamp-switch");
    lamp.setAttribute("aria-pressed", String(engine.isLampOn()));
  }
}
function selectView(name) {
  all("[data-view]").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.view === name)),
  );
}
function switchLamp() {
  if (staticMode) return;
  const lit = engine.toggleLamp();
  find(".lamp-switch")?.setAttribute("aria-pressed", String(lit));
  announce(lit ? "工作灯已开" : "工作灯已关");
}
function toggleViews(open) {
  viewChoices.hidden = !open;
  viewToggle.setAttribute("aria-expanded", String(open));
}
function closeBook() {
  book.hidden = true;
  find(".directory-btn").setAttribute("aria-expanded", "false");
}
function closePapers() {
  closeBook();
  for (const name of [".robot-notes", ".local-detail", ".shot-result"])
    find(name).hidden = true;
  root.removeAttribute("data-paper");
}
function menuItem(key, text, action) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset[action] = key;
  b.innerHTML =
    icon(objects[key]?.[2] || menuIcons[key] || "ripple") + "<span></span>";
  b.querySelector("span").textContent = text;
  return b;
}
function openBook() {
  closePapers();
  toggleViews(false);
  hover("");
  root.dataset.paper = "book";
  const map = screen === "map";
  const list = find(".directory");
  const entries = map
    ? [
        menuItem("dock", "码头摄影教室", "place"),
        menuItem("hut", "半山实拍指导站", "place"),
        menuItem("robot", "机器人向导", "place"),
        menuItem("photo", "取景挑战", "action"),
      ]
    : [rooms[place].primary, ...rooms[place].extras]
        .map((key) => menuItem(key, destinations[key][0], "feature"))
        .concat(
          place === "dock"
            ? menuItem("photo", "三分构图挑战", "action")
            : menuItem("guide", "机器人向导", "action"),
        );
  list.replaceChildren(...entries);
  find(".book-title").textContent = map ? "山谷手册" : rooms[place].title;
  find(".nav-tools").hidden = !map;
  book.hidden = false;
  find(".directory-btn").setAttribute("aria-expanded", "true");
  find(".close-book").focus({ preventScroll: true });
}
let boardJourney = 0;
function stopApproach() {
  if (!root.hasAttribute("data-approaching")) return;
  ++boardJourney;
  delete root.dataset.approaching;
  engine?.returnFromBoard?.();
}
function setScreen(k) {
  stopApproach();
  screen = k;
  root.dataset.screen = k;
  delete root.dataset.arrived;
  clearTimeout(arrivalTimer);
  hover("");
  closePapers();
  toggleViews(false);
  if (k !== "room") find(".place-title").textContent = "";
  canvas.setAttribute(
    "aria-label",
    k === "room"
      ? "木屋内景。用方向键环顾或直接选择发光的物件。"
      : "雪山场景，用方向键调整视角，加减键缩放",
  );
  hintsLayer.hidden = k !== "room";
  find(".map-signs").hidden = k !== "map";
  find(".explore-tools").hidden = k !== "map";
  find(".room-views").hidden = k !== "room" || staticMode;
  find(".field-kit").hidden = k !== "room" && k !== "map";
  find(".mood-select").hidden = k !== "map" || staticMode;
  find(".inside-back").hidden = k === "map";
  find(".viewfinder").hidden = k !== "photo";
  find(".photo-tools").hidden = k !== "photo";
  find(".loading-line").textContent = k === "entering" ? "推门进屋…" : "";
}
function completed(key) {
  place = key === "dock" ? "dock" : "hut";
  const cfg = rooms[place];
  setScreen("room");
  selectView("wide");
  fillRoom();
  find(".place-title").textContent = cfg.title;
  root.dataset.arrived = "true";
  arrivalTimer = setTimeout(() => {
    delete root.dataset.arrived;
  }, 3700);
  if (openRobotAfter) {
    openRobotAfter = false;
    guide(true);
  } else {
    if (!inline || originButton)
      (staticMode ? find(".still") : canvas).focus({ preventScroll: true });
    announce(cfg.title + "。可以直接选择发光的物件。");
  }
}
function enter(key, origin) {
  if (screen !== "map") return;
  originButton = origin || find("." + key + "-pin");
  openRobotAfter = key === "robot";
  setScreen("entering");
  engine.arrive(key === "dock" ? "dock" : "hut");
}
function back() {
  openRobotAfter = false;
  setScreen("map");
  engine.back();
  place = "";
  announce("回到雪山地图");
  const target =
    originButton && !originButton.closest("[hidden]") && !originButton.hidden
      ? originButton
      : find(".directory-btn");
  target.focus({ preventScroll: true });
}
function photography(origin) {
  if (screen === "map") originButton = origin;
  place = "";
  setScreen("photo");
  engine.photo();
  announce("三分构图挑战。拖动取景，空格拍照。");
  (staticMode ? find(".still") : find("canvas")).focus({ preventScroll: true });
}
function shutter() {
  const shot = engine.sample(),
    a = shot.point.x - 1 / 3,
    b = shot.point.y - 2 / 3;
  const success =
    shot.point.visible && Math.abs(a) < 0.073 && Math.abs(b) < 0.085;
  const title = success ? "拍到了，暖窗落在左下交点" : "再调整一次取景";
  let hint;
  if (success) hint = "左侧暖窗吸引视线，右侧留下了山路和环境。";
  else if (Math.abs(a) > 0.58 || Math.abs(b) > 0.65)
    hint = "暖窗已经出了取景框。点「重新取景」找回木屋。";
  else if (Math.abs(a) > Math.abs(b))
    hint = "把画面往" + (a > 0 ? "左" : "右") + "拖，让暖窗靠近金色圆圈。";
  else hint = "把画面往" + (b > 0 ? "上" : "下") + "拖，让暖窗靠近金色圆圈。";
  find(".last-shot").src = shot.image;
  find(".shot-title").textContent = title;
  find(".shot-hint").textContent = hint;
  find(".save-shot").href = shot.image;
  find(".save-shot").hidden = inline;
  paperTrigger = find(".shutter");
  root.dataset.paper = "shot";
  find(".shot-result").hidden = false;
  find(".close-shot").focus({ preventScroll: true });
  announce(title + "。" + hint);
}
function setTip(k) {
  engine?.greetGuide?.();
  const [copy, alt, id] = hints[k];
  find(".tip-copy").textContent = copy;
  const img = find(".tip-picture");
  img.src = assets[id];
  img.alt = alt;
  all("[data-tip]").forEach((el) =>
    el.setAttribute("aria-pressed", String(el.dataset.tip === k)),
  );
}
function guide(moveFocus = false, origin) {
  closePapers();
  toggleViews(false);
  paperTrigger =
    origin || find('[data-object="guide"]') || find(".directory-btn");
  root.dataset.paper = "guide";
  find(".robot-notes").hidden = false;
  setTip("position");
  if (moveFocus) find('[data-tip="position"]').focus({ preventScroll: true });
  announce("机器人向导，窗边人像示例");
}
function workbench(key, origin) {
  const [name, desc, path] = destinations[key];
  if (inline) {
    closePapers();
    toggleViews(false);
    paperTrigger = origin;
    root.dataset.paper = "preview";
    const detail = find(".local-detail");
    detail.hidden = false;
    detail.querySelector("strong").textContent = name;
    detail.querySelector("p").textContent =
      desc + " 在独立试玩中可使用完整工作台。";
    const picture = detail.querySelector("img");
    picture.src =
      assets[
        key === "portrait" || key === "coach"
          ? "position"
          : key === "styles" || key === "photos"
            ? "portrait"
            : key === "composition" || key === "depth"
              ? "pose"
              : place === "dock"
                ? "dockRoom"
                : "fieldRoom"
      ];
    picture.alt =
      key === "portrait" || key === "coach"
        ? "人物、窗和机位的位置示例"
        : "摄影工作台示例";
    detail.querySelector(".close-preview").focus({ preventScroll: true });
    announce(name);
    return;
  }
  benchTrigger = origin;
  find(".desk-name").textContent = name;
  find(".desk-link").href = siteBase + "#" + path;
  const frame = find("iframe");
  frame.title = name;
  const routeChanged =
    root.dataset.siteBase &&
    frame.contentDocument?.location.hash !== "#" + path;
  if (lastBench !== key || routeChanged) {
    frame.src = workbenchBase + path;
    lastBench = key;
  }
  const dialog = find(".workbench");
  if (!dialog.open) dialog.showModal();
  engine.pause(true);
  find(".close-desk").focus({ preventScroll: true });
}
find(".workbench").addEventListener("close", () => {
  engine.pause(false);
  benchTrigger?.focus({ preventScroll: true });
});
find(".close-desk").addEventListener("click", () => find(".workbench").close());
root.addEventListener("click", (event) => {
  if (event.target.matches(".paper-veil")) {
    const source = !book.hidden
      ? find(".directory-btn")
      : screen === "photo"
        ? find(".shutter")
        : paperTrigger;
    closePapers();
    (source?.isConnected && !source.closest("[hidden]")
      ? source
      : find(".directory-btn")
    ).focus({ preventScroll: true });
    return;
  }
  const b = event.target.closest("button");
  if (!b) return;
  if (b.dataset.object !== "learn") stopApproach();
  if (b.matches(".directory-btn")) {
    if (book.hidden) openBook();
    else {
      closePapers();
      b.focus({ preventScroll: true });
    }
    return;
  }
  if (b.matches(".close-book")) {
    closePapers();
    find(".directory-btn").focus({ preventScroll: true });
    return;
  }
  if (b.matches(".fold,.close-preview,.close-shot")) {
    closePapers();
    const anchor =
      paperTrigger?.isConnected && !paperTrigger.closest("[hidden]")
        ? paperTrigger
        : screen === "photo"
          ? find(".shutter")
          : find(".directory-btn");
    anchor.focus({ preventScroll: true });
    return;
  }
  if (b.matches(".view-toggle")) {
    closePapers();
    toggleViews(viewChoices.hidden);
    if (!viewChoices.hidden)
      find('[data-view][aria-pressed="true"]').focus({ preventScroll: true });
    return;
  }
  if (b.dataset.view) {
    engine.lookAtPreset(b.dataset.view);
    selectView(b.dataset.view);
    toggleViews(false);
    viewToggle.focus({ preventScroll: true });
    return;
  }
  if (b.dataset.object) {
    activate(b.dataset.object, b);
    return;
  }
  if (b.dataset.place) {
    enter(b.dataset.place, b);
    return;
  }
  if (b.dataset.feature) {
    workbench(b.dataset.feature, b);
    return;
  }
  if (b.dataset.tip) {
    setTip(b.dataset.tip);
    return;
  }
  if (b.matches(".inside-back")) {
    back();
    return;
  }
  if (b.matches(".shoot-mode") || b.dataset.action === "photo") {
    photography(b);
    return;
  }
  if (b.matches(".shutter")) {
    shutter();
    return;
  }
  if (b.matches(".reframe")) {
    engine.photo();
    closePapers();
    return;
  }
  if (b.matches(".reset-view")) {
    engine.reset();
    announce("已复位");
    return;
  }
  if (b.matches(".zoom-in,.zoom-out")) {
    engine.zoom(b.matches(".zoom-in") ? 0.86 : 1.16);
    return;
  }
  if (b.dataset.action === "guide") guide(true, b);
});
function activate(key, origin) {
  hover("");
  if (key === "learn") {
    closePapers();
    toggleViews(false);
    if (root.hasAttribute("data-approaching") || chalkLesson.isOpen()) return;
    const trip = ++boardJourney;
    root.dataset.approaching = "board";
    const open = () => {
      if (trip !== boardJourney || screen !== "room" || place !== "dock")
        return;
      delete root.dataset.approaching;
      engine.pause(true);
      chalkLesson.open(origin || canvas);
    };
    if (engine.approachBoard) engine.approachBoard(open);
    else open();
    return;
  }
  stopApproach();
  if (key === "guide") guide(true, origin);
  else if (key === "lamp") switchLamp();
  else workbench(key, origin);
}
root.addEventListener("keydown", (e) => {
  if (
    (root.hasAttribute("data-approaching") && e.key !== "Escape") ||
    chalkLesson.isOpen() ||
    find(".workbench").open ||
    e.target.tagName === "SELECT"
  )
    return;
  if (e.key === "Escape") {
    if (root.hasAttribute("data-approaching")) {
      stopApproach();
      e.preventDefault();
      return;
    }
    if (!viewChoices.hidden) {
      toggleViews(false);
      viewToggle.focus({ preventScroll: true });
    } else if (root.hasAttribute("data-paper")) {
      const anchor = !book.hidden
        ? find(".directory-btn")
        : screen === "photo"
          ? find(".shutter")
          : paperTrigger;
      closePapers();
      (anchor?.isConnected && !anchor.closest("[hidden]")
        ? anchor
        : find(".directory-btn")
      ).focus({ preventScroll: true });
    } else if (screen !== "map") back();
    else return;
    e.preventDefault();
    return;
  }
  if (
    !["map", "photo", "room"].includes(screen) ||
    (!e.target.matches("canvas,.still") && e.key !== "Escape")
  )
    return;
  const moves = {
    ArrowLeft: [-16, 0],
    ArrowRight: [16, 0],
    ArrowUp: [0, -16],
    ArrowDown: [0, 16],
  };
  if (moves[e.key]) {
    e.preventDefault();
    engine.move(...moves[e.key]);
  } else if (["=", "+", "-"].includes(e.key)) {
    e.preventDefault();
    engine.zoom(e.key === "-" ? 1.13 : 0.87);
  } else if (screen === "photo" && (e.key === " " || e.key === "Enter")) {
    e.preventDefault();
    shutter();
  }
});
function mood(k) {
  root.style.setProperty("--sky", moods[k].sky);
  root.style.setProperty("--floor", moods[k].floor);
  engine.setMood(k);
}
find("select").addEventListener("change", (e) => mood(e.target.value));
const chalkLesson = createChalkLesson(root, {
  onCourses: () => workbench("learn", canvas),
  onExit: () => {
    engine.pause(false);
    engine.returnFromBoard?.();
  },
});
const callbacks = {
  locate,
  assets,
  enter: (key) => enter(key),
  onHover: hover,
  onMarkers,
  onObject: (key) => activate(key, canvas),
  onReady: completed,
  onLost: useFallback,
};
function useFallback() {
  if (staticMode) return;
  staticMode = true;
  root.dataset.renderer = "map";
  setScreen("map");
  engine = createStillMap(root, assets, callbacks);
  find(".still-image").addEventListener("load", () =>
    requestAnimationFrame(positionStillMarkers),
  );
  new ResizeObserver(() => requestAnimationFrame(positionStillMarkers)).observe(
    find(".scene-wrap"),
  );
  announce("已切换为静态山景，可继续使用摄影功能。");
}
setScreen("map");
try {
  engine = createScene(root, callbacks);
  root.dataset.renderer = "3d";
  mood("night");
} catch (err) {
  console.warn("3D scene unavailable", err);
  useFallback();
}
function visitLinkedRoom() {
  const key = location.hash.slice(1);
  if (key !== "dock" && key !== "hut") return;
  if (screen === "room" && place === key) return;
  if (screen !== "map") back();
  enter(key);
}
if (inline) {
  setScreen("entering");
  engine.arrive("dock", true);
} else {
  visitLinkedRoom();
  window.addEventListener("hashchange", visitLinkedRoom);
}
