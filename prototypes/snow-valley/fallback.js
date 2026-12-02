// The still map keeps all workbenches and the photography exercise usable without WebGL.
export function createStillMap(root, assets, { locate, onReady }) {
  const stage = root.querySelector(".scene-wrap"),
    canvas = root.querySelector(".valley-canvas");
  const wrap = root.querySelector(".still"),
    img = root.querySelector(".still-image");
  // Normalized landmarks in the baked 1100 × 720 map, measured using the
  // same orbit and projection as the initial 3D view.
  const pins = {
    dock: { x: 0.321093, y: 0.445241 },
    hut: { x: 0.63148, y: 0.321497 },
    robot: { x: 0.681845, y: 0.441052 },
  };
  const windowPoint = { x: 0.281322, y: 0.557159 };
  let mode = "map",
    scale = 1,
    offsetX = 0,
    offsetY = 0,
    pointer = null;
  canvas.hidden = true;
  wrap.hidden = false;
  wrap.tabIndex = 0;
  wrap.setAttribute("aria-label", "静态雪山地图，可用方向键取景");
  root.querySelector(".mood-select").hidden = true;
  img.src = assets.still;
  function bounds() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    const originalW = img.naturalWidth || 770,
      originalH = img.naturalHeight || 504,
      cover = Math.max(w / originalW, h / originalH),
      fit = mode === "photo" ? cover : Math.min(cover, (1.4 * w) / originalW);
    const dw = originalW * fit * scale,
      dh = originalH * fit * scale;
    return {
      w,
      h,
      dw,
      dh,
      x: (w - dw) / 2 + offsetX,
      y: (h - dh) / 2 + offsetY,
    };
  }
  function projected(p) {
    const b = bounds();
    return {
      x: (b.x + p.x * b.dw) / b.w,
      y: (b.y + p.y * b.dh) / b.h,
      visible: true,
    };
  }
  function display() {
    const b = bounds();
    const slackX = Math.max(0, (b.dw - b.w) / 2),
      slackY = Math.max(0, (b.dh - b.h) / 2);
    offsetX = Math.max(-slackX, Math.min(slackX, offsetX));
    offsetY = Math.max(-slackY, Math.min(slackY, offsetY));
    const rect = bounds();
    Object.assign(img.style, {
      position: "absolute",
      objectFit: "fill",
      width: rect.dw + "px",
      height: rect.dh + "px",
      left: rect.x + "px",
      top: rect.y + "px",
    });
    locate(
      Object.fromEntries(
        Object.entries(pins).map(([k, v]) => [k, projected(v)]),
      ),
    );
  }
  function zoom(factor) {
    scale = Math.max(1, Math.min(4, scale / factor));
    display();
  }
  function move(x, y) {
    offsetX += x;
    offsetY += y;
    display();
  }
  function reset() {
    mode = "map";
    scale = 1;
    offsetX = 0;
    offsetY = 0;
    img.src = assets.still;
    img.alt = "雪山、村庄码头与半山木屋";
    display();
  }
  function photo() {
    reset();
    mode = "photo";
    scale = 2.1;
    // Begin with the warm window in the finder even on a portrait screen.
    const b = bounds();
    offsetX = b.w * 0.49 - (b.x + windowPoint.x * b.dw);
    offsetY = b.h * 0.48 - (b.y + windowPoint.y * b.dh);
    display();
  }
  function arrive(key) {
    mode = "room";
    scale = 1;
    offsetX = offsetY = 0;
    img.src = key === "dock" ? assets.dockRoom : assets.fieldRoom;
    img.alt =
      key === "dock"
        ? "码头教室内的湖景窗、构图黑板、摄影手记和样片墙"
        : "半山站内的机位图、双片阅片台、镜头组和机器人";
    onReady(key);
    display();
  }
  function sample() {
    const b = bounds(),
      pic = document.createElement("canvas");
    pic.width = b.w;
    pic.height = b.h;
    const ctx = pic.getContext("2d");
    ctx.fillStyle = "#203447";
    ctx.fillRect(0, 0, b.w, b.h);
    if (img.complete && img.naturalWidth)
      ctx.drawImage(img, b.x, b.y, b.dw, b.dh);
    return {
      image: pic.toDataURL("image/jpeg", 0.82),
      point: projected(windowPoint),
    };
  }
  wrap.addEventListener("pointerdown", (e) => {
    if (mode === "room") return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
    wrap.setPointerCapture(e.pointerId);
  });
  wrap.addEventListener("pointermove", (e) => {
    if (pointer?.id !== e.pointerId) return;
    move(e.clientX - pointer.x, e.clientY - pointer.y);
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });
  for (const end of ["pointerup", "pointercancel"])
    wrap.addEventListener(end, () => {
      pointer = null;
    });
  img.addEventListener("load", display);
  new ResizeObserver(display).observe(stage);
  display();
  return {
    arrive,
    back: reset,
    reset,
    photo,
    zoom,
    move,
    sample,
    setMood() {},
    pause() {},
  };
}
