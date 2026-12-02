import { drawSnowView } from "./snow-view.js";

const target = { x: 1 / 3, y: 2 / 3 };
const icons = {
  exit: '<path d="M15 5l-7 7 7 7"/>',
  restart: '<path d="M4 10a8 8 0 1 1 1.7 7M4 4v6h6"/>',
  book: '<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zm9 1v14"/>',
};
const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
  icons[name] +
  "</svg>";

function drawHiker(canvas) {
  const c = canvas.getContext("2d");
  const shape = (points, color) => {
    c.fillStyle = color;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  };
  // The photographer is a painted magnetic cutout. The face is its focus point.
  c.save();
  c.scale(2, 2);
  c.translate(2, 0);
  shape(
    [
      [7, 45],
      [15, 43],
      [23, 45],
      [31, 47],
      [26, 49],
      [6, 49],
    ],
    "#192631",
  );
  shape(
    [
      [9, 28],
      [23, 26],
      [24, 36],
      [28, 44],
      [24, 46],
      [18, 38],
      [16, 34],
      [14, 43],
      [9, 45],
      [7, 43],
    ],
    "#263440",
  );
  shape(
    [
      [8, 22],
      [10, 15],
      [17, 13],
      [21, 16],
      [24, 27],
      [19, 31],
      [7, 29],
    ],
    "#d46d3b",
  );
  shape(
    [
      [9, 18],
      [12, 16],
      [14, 29],
      [8, 28],
    ],
    "#a94c34",
  );
  shape(
    [
      [6, 19],
      [10, 17],
      [10, 26],
      [7, 30],
      [3, 28],
      [3, 23],
    ],
    "#555f58",
  );
  shape(
    [
      [13, 9],
      [21, 9],
      [21, 14],
      [18, 16],
      [14, 14],
    ],
    "#e8c095",
  );
  shape(
    [
      [12, 9],
      [14, 5],
      [19, 4],
      [22, 8],
      [24, 9],
      [22, 11],
      [12, 11],
    ],
    "#e9ac5d",
  );
  shape(
    [
      [17, 19],
      [20, 17],
      [23, 20],
      [27, 15],
      [29, 17],
      [26, 23],
      [22, 25],
    ],
    "#f09952",
  );
  shape(
    [
      [23, 14],
      [30, 14],
      [30, 18],
      [23, 18],
    ],
    "#172a33",
  );
  shape(
    [
      [27, 14],
      [31, 14],
      [31, 16],
      [27, 16],
    ],
    "#5a787c",
  );
  c.restore();
}

export function createChalkLesson(root, { onCourses, onExit }) {
  const desk = document.createElement("dialog");
  desk.className = "chalk-lesson";
  desk.setAttribute("aria-label", "黑板上的三分构图练习");
  desk.innerHTML = `<div class="chalk-slate">
    <div class="chalk-heading"><button type="button" data-chalk="exit" aria-label="返回木屋">${icon("exit")}</button><h2>三分构图</h2><button type="button" data-chalk="restart" aria-label="重摆磁贴">${icon("restart")}</button></div>
    <div class="chalk-print"><div class="chalk-image"><canvas class="chalk-land" width="800" height="440" aria-hidden="true"></canvas><div class="chalk-grid" aria-hidden="true"></div><i class="chalk-target" aria-hidden="true"></i><button class="chalk-magnet" type="button" aria-label="人物磁贴，用方向键移动" aria-describedby="chalk-hint"><canvas width="72" height="100" aria-hidden="true"></canvas></button></div></div>
    <div class="chalk-ledge"><p id="chalk-hint" role="status"></p><button type="button" data-chalk="courses">${icon("book")}<span>摄影课程</span></button></div>
    </div>`;
  root.append(desk);
  const land = desk.querySelector(".chalk-land"),
    area = desk.querySelector(".chalk-image"),
    magnet = desk.querySelector(".chalk-magnet"),
    hint = desk.querySelector("#chalk-hint");
  drawSnowView(land.getContext("2d"), land.width, land.height, true);
  drawHiker(magnet.querySelector("canvas"));
  let x,
    y,
    matched,
    origin,
    drag = null;
  function position(nx, ny) {
    x = Math.min(0.94, Math.max(0.05, nx));
    y = Math.min(0.85, Math.max(0.08, ny));
    const hit =
      Math.abs(x - target.x) < 0.038 && Math.abs(y - target.y) < 0.052;
    magnet.style.left = x * 100 + "%";
    magnet.style.top = y * 100 + "%";
    if (hit !== matched) {
      matched = hit;
      desk.toggleAttribute("data-complete", hit);
      hint.textContent = hit
        ? "眼睛落在交点上了，右侧留下了山谷。"
        : "把摄影师的眼睛移到金色交点。";
    }
  }
  function restart() {
    matched = null;
    position(0.71, 0.58);
  }
  function point(e) {
    const r = area.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top) / r.height,
    };
  }
  area.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || drag !== null) return;
    const p = point(e),
      onMagnet = magnet.contains(e.target);
    drag = {
      id: e.pointerId,
      dx: onMagnet ? x - p.x : 0,
      dy: onMagnet ? y - p.y : 0,
    };
    area.setPointerCapture(e.pointerId);
    magnet.focus({ preventScroll: true });
    position(p.x + drag.dx, p.y + drag.dy);
    e.preventDefault();
  });
  area.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e);
    position(p.x + drag.dx, p.y + drag.dy);
  });
  area.addEventListener("lostpointercapture", () => {
    drag = null;
  });
  magnet.addEventListener("keydown", (e) => {
    const steps = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };
    if (!steps[e.key]) return;
    e.preventDefault();
    e.stopPropagation();
    const [dx, dy] = steps[e.key];
    position(x + dx * 0.027, y + dy * 0.035);
  });
  function close(goToCourse = false) {
    if (!desk.open) return;
    desk.close();
    onExit();
    origin?.focus({ preventScroll: true });
    if (goToCourse) onCourses();
  }
  desk.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  desk.addEventListener("click", (e) => {
    const action = e.target.closest("[data-chalk]")?.dataset.chalk;
    if (action === "restart") {
      restart();
      magnet.focus({ preventScroll: true });
    }
    if (action === "exit" || e.target === desk) close();
    if (action === "courses") close(true);
  });
  return {
    isOpen: () => desk.open,
    open(trigger) {
      if (desk.open) return;
      origin = trigger;
      restart();
      desk.showModal();
      magnet.focus({ preventScroll: true });
    },
  };
}
