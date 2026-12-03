import { t, subscribe } from "../../src/i18n/core.ts";
import * as T from "three";
import { drawSnowView } from "./snow-view.js";
import { dressStudio, hangDrapes } from "./studio-props.js";

const metal = "#475551",
  brass = "#c6a068",
  linen = "#d9c9ac";
const paperMaterial = (map) =>
  new T.MeshLambertMaterial({ map, emissive: 0x4b4441, emissiveMap: map });
const plane = new T.PlaneGeometry(1, 1);

function paint(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const redraw = () => {
    context.reset();
    context.save();
    draw(context, width, height);
    context.restore();
  };
  redraw();
  const map = new T.CanvasTexture(canvas);
  const unsubscribe = subscribe(() => {
    redraw();
    map.needsUpdate = true;
  });
  map.addEventListener("dispose", unsubscribe);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  return map;
}

function mount(
  group,
  material,
  x,
  y,
  z,
  width,
  height,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  const surface = new T.Mesh(plane, material);
  surface.position.set(x, y, z);
  surface.rotation.set(rx, ry, rz);
  surface.scale.set(width, height, 1);
  group.add(surface);
  return surface;
}

function windowBay(group, p, dock, width) {
  const x = -width / 2 + 0.145,
    y = dock ? 1.57 : 1.6,
    z = dock ? -0.06 : -0.12;
  const ww = dock ? 1.66 : 1.44,
    hh = 0.93;
  p.box(x, y, z, 0.11, hh + 0.2, ww + 0.2, "#554338");
  const view = mount(
    group,
    new T.MeshBasicMaterial({
      map: paint(800, 440, (c, w, h) => drawSnowView(c, w, h, dock)),
      toneMapped: false,
    }),
    x + 0.061,
    y,
    z,
    ww,
    hh,
    0,
    Math.PI / 2,
  );
  const frame = dock ? "#7f6857" : "#647379";
  for (const edge of [-1, 1]) {
    p.box(
      x + 0.086,
      y + edge * (hh / 2 + 0.016),
      z,
      0.1,
      0.067,
      ww + 0.16,
      frame,
    );
    p.box(x + 0.086, y, z + (edge * ww) / 2, 0.1, hh, 0.066, frame);
  }
  p.box(x + 0.091, y, z - 0.17, 0.052, hh, 0.035, frame);
  p.box(x + 0.091, y + 0.16, z, 0.052, 0.032, ww, frame);
  p.box(x + 0.16, y - hh / 2 - 0.05, z, 0.32, 0.09, ww + 0.28, frame);
  // Inner bevels and glazing bars give the night view a recess in the timber.
  for (const side of [-1, 1]) {
    p.box(
      x + 0.075,
      y + side * (hh * 0.5 - 0.023),
      z,
      0.065,
      0.027,
      ww - 0.035,
      "#9b8975",
    );
    p.box(
      x + 0.095,
      y,
      z + side * (ww * 0.5 + 0.014),
      0.056,
      hh + 0.044,
      0.024,
      "#67717b",
    );
    p.rounded(
      x + 0.2,
      y - hh * 0.5 - 0.064,
      z + side * ww * 0.37,
      0.105,
      0.12,
      0.094,
      "#53504b",
    );
  }
  p.box(
    x + 0.12,
    y + 0.143,
    z - 0.16,
    0.032,
    0.064,
    0.085,
    brass,
    0,
    0,
    0,
    "metal",
  );
  hangDrapes(group, p, x, y, z, ww, hh);
  return { x, y, z, material: view.material };
}

function plant(p, x, y, z, s) {
  p.cyl(x, y + 0.115 * s, z, 0.26 * s, 0.23 * s, 0.26 * s, "#b3775e");
  p.cyl(x, y + 0.219 * s, z, 0.29 * s, 0.045 * s, 0.29 * s, "#cc9578");
  p.cyl(x, y + 0.236 * s, z, 0.24 * s, 0.01 * s, 0.24 * s, "#514038");
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      dx = Math.cos(a) * s,
      dz = Math.sin(a) * s,
      reach = 0.1 + (i % 3) * 0.045,
      rise = 0.15 + (i % 4) * 0.044;
    p.beam(
      x,
      y + 0.24 * s,
      z,
      x + dx * reach,
      y + s * (0.22 + rise),
      z + dz * reach,
      0.011 * s,
      "#617858",
    );
    p.ball(
      x + dx * reach,
      y + s * (0.2 + rise),
      z + dz * reach,
      0.09 * s,
      0.18 * s,
      0.045 * s,
      i % 2 ? "#758962" : "#536e53",
      0.56 * Math.sin(a),
      a,
      -0.57 * Math.cos(a),
    );
  }
}

function wovenMat(dock) {
  return paint(512, 300, (c, w, h) => {
    c.fillStyle = dock ? "#4c5960" : "#384c5c";
    c.fillRect(0, 0, w, h);
    const colors = dock
      ? ["#afa591", "#936b5b", "#6b7a80"]
      : ["#c7c2a7", "#b08a63", "#607a82"];
    for (const side of [1, -1])
      for (const [j, color] of colors.entries()) {
        c.fillStyle = color;
        c.fillRect(0, side === 1 ? 11 + j * 7 : h - 15 - j * 7, w, 3 + (j % 2));
      }
    for (let i = 0; i < 10; i++) {
      const x = ((i + 0.5) * w) / 10,
        y = h / 2;
      for (const [j, col] of colors.entries()) {
        const size = 24 - j * 8;
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x, y - size);
        c.lineTo(x + size * 0.78, y);
        c.lineTo(x, y + size);
        c.lineTo(x - size * 0.78, y);
        c.fill();
      }
    }
    c.fillStyle = "rgba(238,228,200,.15)";
    for (let i = 0; i < w; i += 3) c.fillRect(i, 0, 1, h);
    c.fillStyle = "rgba(26,40,44,.13)";
    for (let i = 0; i < h; i += 3) c.fillRect(0, i, w, 1);
  });
}

function journal() {
  return paint(440, 244, (c, w, h) => {
    const parchment = c.createLinearGradient(0, 0, w, 26);
    for (const [t, color] of [
      [0, "#cbbda4"],
      [0.17, "#e0d5bd"],
      [0.44, "#d9cbb1"],
      [0.5, "#9b8b77"],
      [0.56, "#d9cab0"],
      [0.79, "#e1d7c3"],
      [1, "#cbb99e"],
    ])
      parchment.addColorStop(t, color);
    c.fillStyle = parchment;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 610; i++) {
      const x = (i * 113) % w,
        y = (i * 41.7) % h;
      c.fillStyle = i % 3 ? "rgba(77,61,43,.073)" : "rgba(243,236,220,.25)";
      c.fillRect(x, y, 1 + (i % 4), 0.6);
    }
    c.fillStyle = "#c3ab8e";
    c.fillRect(218, 0, 6, h);
    c.fillStyle = "#596e60";
    c.font = "600 23px serif";
    c.fillText(t("摄影日志"), 20, 39, 210);
    c.strokeStyle = "#baac8e";
    c.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(22, 60 + i * 26);
      c.lineTo(194, 60 + i * 26);
      c.stroke();
    }
    c.strokeStyle = "#6c7766";
    c.lineWidth = 2;
    for (let j = 0; j < 4; j++) {
      c.beginPath();
      for (let i = 0; i < 16 - j; i++) {
        const x = 25 + 8 * i,
          y = 78 + j * 27 + 4 * Math.sin(i * 2.4 + j);
        if (!i) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    }
    c.save();
    c.translate(238, 25);
    c.rotate(-0.035);
    c.fillStyle = "#8f8271";
    c.fillRect(4, 3, 173, 136);
    c.fillStyle = "#f2e9d5";
    c.fillRect(0, 0, 173, 136);
    c.save();
    c.translate(7, 6);
    drawSnowView(c, 159, 116, true);
    c.restore();
    c.fillStyle = "#beab86";
    c.fillRect(-4, -7, 47, 12);
    c.fillRect(137, 124, 37, 13);
    c.restore();
    c.fillStyle = "#718470";
    c.font = "17px monospace";
    c.fillText("35 mm   f/5.6", 246, 190);
    c.fillStyle = "#ae765c";
    c.fillRect(370, 0, 17, 48);
  });
}

function darkroom(group, p, prints, dims) {
  const { width: w, depth: d } = dims,
    back = -d / 2 + 0.26;
  const z = -0.13;
  p.rounded(0.35, 0.889, z, 0.76, 0.052, 0.49, "#45665d", 0, -0.03);
  mount(
    group,
    paperMaterial(journal()),
    0.35,
    0.919,
    z,
    0.715,
    0.45,
    -Math.PI / 2,
    0,
    0.03,
  );
  p.box(0.722, 0.881, -0.036, 0.038, 0.015, 0.19, "#b58358", 0, -0.075);
  // Clothespins hold sample prints above the side cabinet.
  const railX = 1.86;
  p.box(railX, 1.47, back - 0.094, 1.035, 0.875, 0.058, "#3c4246");
  for (const sign of [-1, 1]) {
    p.box(
      railX + sign * 0.508,
      1.47,
      back - 0.05,
      0.026,
      0.882,
      0.051,
      "#6b6156",
    );
    p.box(
      railX,
      1.47 + sign * 0.426,
      back - 0.052,
      1.014,
      0.026,
      0.053,
      "#6b6156",
    );
    for (const sy of [-1, 1])
      p.cyl(
        railX + sign * 0.487,
        1.47 + sy * 0.402,
        back - 0.021,
        0.022,
        0.012,
        0.022,
        brass,
        Math.PI / 2,
        0,
        0,
        "metal",
      );
  }
  for (let i = 0; i < 2; i++) {
    const yy = 1.81 - i * 0.348;
    p.beam(
      railX - 0.48,
      yy + 0.05,
      back + 0.036,
      railX,
      yy,
      back + 0.052,
      0.012,
      "#aa976b",
    );
    p.beam(
      railX,
      yy,
      back + 0.052,
      railX + 0.48,
      yy + 0.045,
      back + 0.036,
      0.012,
      "#aa976b",
    );
    for (let j = 0; j < 3; j++) {
      const xx = railX + (j - 1) * 0.286,
        ang = Math.sin(i * 9 + j * 3.4 + 0.4) * 0.087,
        py = yy - 0.134;
      mount(
        group,
        new T.MeshLambertMaterial({ color: 0xdcccad, emissive: 0x191815 }),
        xx,
        py,
        back + 0.066,
        0.237,
        0.285,
        0,
        0,
        ang,
      );
      mount(
        group,
        paperMaterial(
          [prints.portrait, prints.position, prints.pose][(i * 2 + j) % 3],
        ),
        xx,
        py + 0.013,
        back + 0.07,
        0.205,
        0.219,
        0,
        0,
        ang,
      );
      p.box(
        xx,
        yy + 0.005,
        back + 0.082,
        0.037,
        0.073,
        0.036,
        "#b39669",
        0,
        0,
        ang,
      );
    }
  }
  // Flat portfolio drawers sit directly below the hanging contact sheets.
  const chestZ = back + 0.13;
  p.rounded(railX, 0.56, chestZ, 1.03, 0.44, 0.45, "#495354");
  p.rounded(railX, 0.784, chestZ, 1.08, 0.052, 0.48, "#826c58");
  for (let i = 0; i < 3; i++) {
    const yy = 0.429 + i * 0.113;
    p.rounded(
      railX,
      yy,
      chestZ + 0.236,
      0.92,
      0.094,
      0.035,
      i % 2 ? "#586164" : "#4c575b",
    );
    p.rounded(
      railX,
      yy,
      chestZ + 0.257,
      0.122,
      0.046,
      0.012,
      brass,
      0,
      0,
      0,
      "metal",
    );
    p.box(railX, yy + 0.003, chestZ + 0.265, 0.095, 0.022, 0.004, "#bfbaa9");
    for (const side of [-1, 1])
      p.rounded(
        railX + side * 0.28,
        yy,
        chestZ + 0.269,
        0.075,
        0.015,
        0.022,
        "#a19276",
        0,
        0,
        0,
        "metal",
      );
  }
  p.rounded(
    railX + 0.12,
    0.82,
    chestZ - 0.02,
    0.43,
    0.031,
    0.3,
    "#6f5147",
    0,
    0.085,
  );
  p.rounded(
    railX + 0.1,
    0.85,
    chestZ - 0.025,
    0.42,
    0.026,
    0.3,
    "#64747b",
    0,
    -0.03,
  );
  // Film reels and developing trays live together on the side workbench.
  const workX = -w / 2 + 0.45;
  p.box(workX, 0.73, -0.66, 0.63, 0.075, 1.43, "#8e775b");
  p.box(workX, 0.49, -0.74, 0.57, 0.43, 1.19, "#677969");
  for (const zz of [-1.01, -0.49]) {
    p.rounded(workX + 0.294, 0.52, zz, 0.031, 0.3, 0.49, "#4f6264");
    p.rounded(
      workX + 0.314,
      0.612,
      zz,
      0.029,
      0.018,
      0.124,
      brass,
      0,
      0,
      0,
      "metal",
    );
    p.rounded(
      workX + 0.315,
      0.49,
      zz,
      0.012,
      0.061,
      0.096,
      "#a7a28e",
      0,
      0,
      0,
      "metal",
    );
  }
  const smallPrint = paint(180, 144, (c, w, h) => {
    c.fillStyle = "#e5dfce";
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(8, 6);
    c.filter = "grayscale(1)";
    drawSnowView(c, w - 16, h - 19);
    c.restore();
  });
  for (let i = 0; i < 2; i++) {
    const zz = -0.99 + i * 0.49;
    p.rounded(workX, 0.804, zz, 0.45, 0.079, 0.38, i ? "#a59b80" : "#916b59");
    p.rounded(workX, 0.844, zz, 0.383, 0.011, 0.31, i ? "#9ca5a0" : "#60554d");
    p.box(workX, 0.854, zz, 0.22, 0.008, 0.19, "#c9c5ad", 0, i * 0.12);
    if (!i)
      mount(
        group,
        paperMaterial(smallPrint),
        workX,
        0.86,
        zz,
        0.215,
        0.179,
        -Math.PI / 2,
      );
    for (let j = 0; j < 4; j++)
      p.box(
        workX + 0.144,
        0.849,
        zz - 0.11 + j * 0.061,
        0.034,
        0.005,
        0.007,
        "#75817d",
      );
  }
  for (const side of [-1, 1]) {
    p.beam(
      workX + 0.14,
      0.79,
      -0.2,
      workX + 0.111 + side * 0.021,
      0.796,
      -0.406,
      0.009,
      brass,
      "metal",
    );
  }
  for (let i = 0; i < 3; i++) {
    const xx = -1.0 + i * 0.11;
    p.cyl(
      xx,
      0.933,
      -0.41,
      0.086,
      0.156,
      0.086,
      i === 1 ? "#b59551" : "#574e47",
    );
    p.cyl(xx, 1.013, -0.41, 0.096, 0.025, 0.096, "#7e7966");
  }
  // A drip-shaped strap connects both lugs of the camera and rests on the desk.
  p.beam(-0.62, 1.01, -0.14, -0.7, 0.877, 0.08, 0.019, "#8a6451");
  p.beam(-0.7, 0.877, 0.08, -0.29, 0.877, 0.1, 0.019, "#8a6451");
  p.beam(-0.29, 0.877, 0.1, -0.25, 1.01, -0.14, 0.019, "#8a6451");
  plant(p, -w * 0.39, 1.75, back + 0.15, 0.81);
  for (let i = 0; i < 4; i++) {
    p.box(
      -w * 0.39 - 0.14 + i * 0.079,
      0.84,
      back + 0.267,
      0.036,
      0.021,
      0.019,
      "#d8c9a0",
    );
  }
}

function snapshots(group, p, prints, x, y, z) {
  p.rounded(x, y, z, 0.88, 0.55, 0.125, "#425758", -0.13);
  mount(
    group,
    new T.MeshLambertMaterial({ color: 0x8199a2, emissive: 0x212b36 }),
    x,
    y + 0.003,
    z + 0.068,
    0.804,
    0.476,
    -0.13,
  );
  [prints.position, prints.portrait].forEach((print, i) => {
    const xx = x + (i ? 1 : -1) * 0.186;
    mount(
      group,
      new T.MeshBasicMaterial({ color: 0x343f3b }),
      xx,
      y + 0.012,
      z + 0.079,
      0.325,
      0.407,
      -0.13,
    );
    mount(
      group,
      paperMaterial(print),
      xx,
      y + 0.012,
      z + 0.083,
      0.277,
      0.35,
      -0.13,
    );
    for (let j = 0; j < 4; j++)
      p.box(
        xx - 0.145 + j * 0.09,
        y + 0.204,
        z + 0.068,
        0.032,
        0.013,
        0.014,
        "#dbd1a8",
        -0.13,
      );
  });
}

function fieldStation(group, p, prints, dims, window) {
  const back = -dims.depth / 2 + 0.245;
  p.rounded(-1.41, 0.745, -0.48, 0.93, 0.1, 0.65, "#5e7878");
  for (const dx of [-0.37, 0.37])
    for (const dz of [-0.23, 0.23]) {
      p.box(
        -1.41 + dx,
        0.53,
        -0.48 + dz,
        0.052,
        0.42,
        0.05,
        "#526465",
        0,
        0,
        0,
        "metal",
      );
    }
  p.box(-1.45, 0.867, -0.5, 0.33, 0.18, 0.21, "#738888");
  snapshots(group, p, prints, -1.45, 1.18, -0.47);
  p.beam(-1.45, 0.92, -0.54, -1.45, 0.829, -0.76, 0.021, metal);
  p.beam(-1.45, 0.829, -0.76, -1.91, 0.76, -0.79, 0.021, metal);
  // Weather radio and travel cases are stored directly beneath the route map.
  p.rounded(-0.69, 0.58, back + 0.29, 0.84, 0.44, 0.51, "#7a806c");
  p.box(-0.69, 0.79, back + 0.29, 0.87, 0.079, 0.53, "#8a8b76");
  for (const x of [-0.94, -0.44])
    p.box(x, 0.69, back + 0.555, 0.074, 0.105, 0.05, brass, 0, 0, 0, "metal");
  for (const x of [-0.98, -0.4])
    p.box(x, 0.806, back + 0.28, 0.054, 0.04, 0.5, "#514e44");
  p.rounded(0.49, 0.57, back + 0.31, 0.77, 0.43, 0.51, "#768692");
  p.rounded(0.49, 0.81, back + 0.31, 0.74, 0.076, 0.49, "#a2a993");
  const radioX = dims.width * 0.39;
  p.rounded(radioX, 1.886, back + 0.14, 0.53, 0.26, 0.23, "#a8a58e");
  p.box(radioX, 1.9, back + 0.263, 0.34, 0.105, 0.024, "#43575c");
  p.box(
    radioX - 0.052,
    1.9,
    back + 0.28,
    0.15,
    0.054,
    0.02,
    "#92cebd",
    0,
    0,
    0,
    "light",
  );
  p.cyl(
    radioX + 0.16,
    1.85,
    back + 0.28,
    0.055,
    0.033,
    0.055,
    "#4b5653",
    Math.PI / 2,
  );
  p.beam(
    radioX + 0.17,
    2.01,
    back + 0.13,
    radioX + 0.25,
    2.27,
    back + 0.1,
    0.012,
    "#bcb39a",
    "metal",
  );
  // Worn pull tabs on camera batteries and knurled metal lens rings.
  for (let i = 0; i < 3; i++) {
    const gx = -0.86 + i * 0.28;
    for (let j = 0; j < 3; j++)
      p.cyl(
        gx,
        0.92 + j * 0.04,
        -0.42,
        0.196,
        0.013,
        0.196,
        "#5e6a6b",
        0,
        0,
        0,
        "metal",
      );
    p.cyl(gx, 1.087, -0.42, 0.133, 0.02, 0.133, "#678a93", 0, 0, 0, "metal");
  }
  for (let i = 0; i < 2; i++) {
    p.rounded(-0.89 + i * 0.12, 0.899, 0.015, 0.095, 0.067, 0.134, "#475f64");
    p.box(-0.89 + i * 0.12, 0.935, 0.026, 0.061, 0.01, 0.037, "#d3b87c");
  }
  plant(p, window.x + 0.14, window.y - 0.465, window.z - 0.43, 0.72);
  const tripodX = dims.width * 0.39,
    tripodZ = 0.5;
  for (const [dx, dz] of [
    [-0.21, 0.11],
    [0.22, 0.09],
    [0.025, -0.18],
  ]) {
    p.beam(
      tripodX,
      0.98,
      tripodZ,
      tripodX + dx * 0.62,
      0.64,
      tripodZ + dz * 0.62,
      0.037,
      "#9c8464",
      "metal",
    );
    p.beam(
      tripodX + dx * 0.62,
      0.64,
      tripodZ + dz * 0.62,
      tripodX + dx,
      0.348,
      tripodZ + dz,
      0.021,
      "#8b9191",
      "metal",
    );
    p.ball(tripodX + dx, 0.349, tripodZ + dz, 0.036, 0.033, 0.036, "#39434b");
  }
  p.cyl(tripodX, 1.0, tripodZ, 0.12, 0.062, 0.12, metal, 0, 0, 0, "metal");
  p.beam(
    tripodX,
    1.015,
    tripodZ,
    tripodX + 0.13,
    1.091,
    tripodZ - 0.051,
    0.018,
    brass,
    "metal",
  );
  p.rounded(
    tripodX + 0.136,
    1.093,
    tripodZ - 0.052,
    0.064,
    0.026,
    0.024,
    "#454e56",
    0,
    -0.16,
    0.38,
  );
  p.cyl(
    tripodX,
    1.047,
    tripodZ,
    0.063,
    0.024,
    0.063,
    "#b5ab91",
    0,
    0,
    0,
    "metal",
  );
  // A brass wind bell hangs clear of the sill.
  const bell = new T.Group();
  bell.position.set(window.x + 0.21, 2.025, window.z + 0.47);
  group.add(bell);
  const brassMat = new T.MeshPhongMaterial({ color: 0xc6a66d, shininess: 54 });
  const cord = new T.Mesh(
    new T.CylinderGeometry(0.004, 0.004, 0.18, 5),
    brassMat,
  );
  cord.position.y = -0.091;
  bell.add(cord);
  const dome = new T.Mesh(new T.ConeGeometry(0.061, 0.085, 10), brassMat);
  dome.position.y = -0.205;
  bell.add(dome);
  const tag = new T.Mesh(
    new T.BoxGeometry(0.043, 0.112, 0.006),
    new T.MeshLambertMaterial({ color: 0xa1b8bd }),
  );
  tag.position.y = -0.302;
  bell.add(tag);
  return (t) => {
    bell.rotation.x = 0.065 * Math.sin(t * 0.73) + 0.021 * Math.cos(t * 1.33);
  };
}

export function furnishCabin(group, p, key, prints, dims) {
  const dock = key === "dock",
    w = dims.width,
    d = dims.depth;
  const panel = dock ? "#374958" : "#344b55",
    trim = dock ? "#667071" : "#657783";
  const back = -d / 2 + 0.112;
  // Soft green wainscoting distinguishes timber from the occupied workspace.
  p.box(0, 0.53, back, w - 0.18, 0.36, 0.052, panel);
  for (const side of [-1, 1]) {
    p.box(side * (w / 2 - 0.11), 0.53, 0, 0.057, 0.36, d - 0.17, panel);
    p.box(side * (w / 2 - 0.125), 0.723, 0, 0.079, 0.05, d - 0.16, trim);
  }
  p.box(0, 0.723, back + 0.016, w - 0.14, 0.05, 0.079, trim);
  for (let x = -w / 2 + 0.22; x < w / 2 - 0.16; x += 0.33)
    p.box(x, 0.535, back + 0.04, 0.022, 0.35, 0.015, trim);
  const win = windowBay(group, p, dock, w);
  const rug = mount(
    group,
    new T.MeshLambertMaterial({ map: wovenMat(dock) }),
    -0.18,
    0.337,
    0.48,
    dock ? 2.59 : 2.05,
    1.25,
    -Math.PI / 2,
  );
  rug.receiveShadow = true;
  dressStudio(group, p, dock, w, d);
  // Backboard frame and hardware give both stations a clear silhouette.
  for (const side of [-1, 1]) {
    p.box(
      side * w * 0.251,
      1.4,
      back + 0.093,
      0.045,
      1.2,
      0.073,
      dock ? "#815f48" : "#5c706e",
    );
    p.box(
      0,
      1.4 + side * 0.58,
      back + 0.09,
      w * 0.51,
      0.048,
      0.074,
      dock ? "#815f48" : "#5c706e",
    );
  }
  const updateInterior = dock
    ? darkroom(group, p, prints, dims)
    : fieldStation(group, p, prints, dims, win);
  return { updateInterior, windowMaterial: win.material };
}

export function workboardTexture(theme) {
  const chart = theme !== "chalk";
  return paint(768, 360, (c, w, h) => {
    const base = c.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, chart ? "#454f58" : "#394846");
    base.addColorStop(0.53, chart ? "#303e4c" : "#253532");
    base.addColorStop(1, chart ? "#26313f" : "#162c2d");
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = i % 3 ? "rgba(214,210,191,.058)" : "rgba(15,25,32,.15)";
      c.fillRect((113.17 * i) % w, (93.09 * i) % h, 1 + (i % 5), 0.62);
    }
    c.lineWidth = 2;
    c.strokeStyle = chart ? "#79898a" : "#778e81";
    c.strokeRect(9, 9, w - 18, h - 18);
    if (chart) {
      c.save();
      c.beginPath();
      c.rect(19, 18, 520, 324);
      c.clip();
      c.strokeStyle = "#536270";
      c.lineWidth = 1;
      for (let x = 20; x < w; x += 24) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }
      for (let y = 25; y < h; y += 24) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      for (const [ox, oy, stretch, turn] of [
        [204, 148, 1.55, 0.6],
        [519, 285, 1.34, 1.8],
        [-38, 307, 0.91, 2.1],
      ]) {
        for (let j = 0; j < 22; j++) {
          c.beginPath();
          for (let i = 0; i <= 96; i++) {
            const a = (i * Math.PI) / 48;
            const r =
              (8 + j * 8) *
              (1 +
                0.094 * Math.cos(3 * a + turn) +
                0.075 * Math.sin(6 * a + 0.14 * j));
            const x = ox + Math.cos(a) * r * stretch + 0.72 * j,
              y = oy + Math.sin(a) * r * 0.74;
            if (!i) c.moveTo(x, y);
            else c.lineTo(x, y);
          }
          c.lineWidth = j % 4 ? 1.15 : 2.25;
          c.strokeStyle = j % 4 ? "#79909a" : "#a3abb0";
          c.stroke();
        }
      }
      c.lineWidth = 7;
      c.strokeStyle = "#a48b6f";
      c.beginPath();
      c.moveTo(42, 294);
      c.bezierCurveTo(180, 174, 285, 302, 337, 185);
      c.bezierCurveTo(361, 124, 445, 180, 501, 72);
      c.stroke();
      c.lineWidth = 3.5;
      c.strokeStyle = "#e5bd84";
      c.setLineDash([7, 4]);
      c.stroke();
      c.setLineDash([]);
      for (const [x, y] of [
        [73, 272],
        [336, 187],
        [484, 102],
      ]) {
        c.fillStyle = "#e8c18b";
        c.beginPath();
        c.arc(x, y, 7, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#554a41";
        c.lineWidth = 2;
        c.stroke();
      }
      c.restore();
      c.fillStyle = "#8b8d83";
      c.fillRect(554, 19, 2, 322);
      c.fillStyle = "#dad9c7";
      c.font = '600 28px "Songti SC",serif';
      c.fillText(t("山径机位"), 571, 61, 160);
      c.font = "16px monospace";
      c.fillText("N 46° 01′", 571, 91);
      c.strokeStyle = "#aeb6ae";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(647, 119);
      c.lineTo(633, 165);
      c.lineTo(647, 155);
      c.lineTo(659, 165);
      c.closePath();
      c.stroke();
      for (let i = 0; i < 4; i++) {
        c.fillStyle = i % 2 ? "#8e9a9b" : "#a3aca6";
        c.fillRect(571, 204 + i * 21, 118 - i * 14, 3);
      }
      c.fillStyle = "#b39374";
      c.fillRect(571, 304, 93, 4);
    } else {
      c.fillStyle = "#e4e3c5";
      c.font = '600 32px "Songti SC",serif';
      c.fillText(t("构图课"), 28, 56, 110);
      c.font = "17px monospace";
      c.fillStyle = "#bec6b0";
      c.fillText("COMPOSITION", 154, 53);
      c.strokeStyle = "#819c8f";
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(28, 70);
      c.lineTo(737, 70);
      c.stroke();
      const x = 34,
        y = 91,
        fw = 367,
        fh = 226;
      c.save();
      c.translate(x, y);
      drawSnowView(c, fw, fh, true);
      c.fillStyle = "rgba(45,56,54,.16)";
      c.fillRect(0, 0, fw, fh);
      c.restore();
      c.strokeStyle = "#d9dfc6";
      c.lineWidth = 2;
      c.strokeRect(x, y, fw, fh);
      for (let i = 1; i < 3; i++) {
        c.beginPath();
        c.moveTo(x + (fw * i) / 3, y);
        c.lineTo(x + (fw * i) / 3, y + fh);
        c.moveTo(x, y + (fh * i) / 3);
        c.lineTo(x + fw, y + (fh * i) / 3);
        c.stroke();
      }
      c.strokeStyle = "#e6c584";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x + fw / 3, y + (fh * 2) / 3, 12, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = "#cfdbc8";
      c.font = '22px "Songti SC",serif';
      c.fillText(t("三分线与留白"), 455, 126, 275);
      for (let i = 0; i < 3; i++) {
        const ox = 486 + 85 * i,
          r = 25;
        c.strokeStyle = "#bed1bf";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(ox, 187, r, 0, Math.PI * 2);
        c.stroke();
        for (let j = 0; j < 6; j++) {
          const a = (j * Math.PI) / 3,
            b = a + 0.7;
          c.beginPath();
          c.moveTo(ox + Math.cos(a) * r, 187 + Math.sin(a) * r);
          c.lineTo(
            ox + Math.cos(b) * (8 + 3 * i),
            187 + Math.sin(b) * (8 + 3 * i),
          );
          c.stroke();
        }
      }
      c.fillStyle = "#c2cdb8";
      c.font = "17px monospace";
      c.fillText("f/8      f/4     f/2", 454, 245);
      c.strokeStyle = "#8da596";
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        c.moveTo(454, 276 + i * 16);
        c.lineTo(660 - i * 51, 276 + i * 16);
        c.stroke();
      }
    }
  });
}
