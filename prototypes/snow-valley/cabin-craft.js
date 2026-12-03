import { t, subscribe } from "../../src/i18n/core.ts";
import * as T from "three";

const brass = "#ae8959";
const ink = "#273337";
const enamel = "#304b49";
const halfPi = Math.PI / 2;

export function oiledWood() {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 80;
  const c = canvas.getContext("2d");
  c.fillStyle = "#faf6ed";
  c.fillRect(0, 0, canvas.width, canvas.height);
  // Fine, broken fibres keep the miniature readable from across the room.
  for (let row = 0; row < 23; row++) {
    const y = ((row * 37) % 83) - 2;
    const shift = Math.sin(row * 12.18) * 20;
    const start = ((row * 117) % 161) - 24;
    c.beginPath();
    c.moveTo(start, y);
    c.bezierCurveTo(
      start + 42,
      y - 1.7,
      start + 52,
      y + 2,
      start + 95 + shift,
      y + 1,
    );
    c.bezierCurveTo(
      start + 122,
      y,
      start + 151,
      y - 1.6,
      start + 182 + shift,
      y,
    );
    c.strokeStyle = row % 4 ? "rgba(76,61,60,.095)" : "rgba(117,96,80,.065)";
    c.lineWidth = row % 4 ? 0.9 : 2.5;
    c.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshLambertMaterial({ map });
}

export function dressCutaway(p, w, d, h, rise, classroom) {
  const back = -d / 2,
    left = -w / 2;
  const panels = classroom
    ? ["#745b49", "#705748", "#765e4d", "#71594a"]
    : ["#56605e", "#555c59", "#5e655f", "#55605e"];
  const trim = classroom ? "#4f403b" : "#394b4d";
  const floor = classroom
    ? ["#645148", "#6c5548", "#675347"]
    : ["#57605b", "#62665f", "#575e5a"];
  // This inner veneer covers the close-view faces only, below the window sills.
  for (let i = 0; i < 11; i++) {
    const y = 0.4 + i * 0.185,
      tint = panels[i % panels.length];
    p.box(0, y, back + 0.088, w, 0.18, 0.019, tint, 0, 0, 0, "oak");
    p.box(left + 0.081, y, 0, 0.018, 0.18, d, tint, 0, 0, 0, "oak");
  }
  for (let i = 0; i < 16; i++) {
    const step = w / 16;
    p.box(
      left + (i + 0.5) * step,
      0.332,
      0.22,
      step - 0.013,
      0.006,
      d + 0.62,
      floor[i % floor.length],
      0,
      0,
      0,
      "oak",
    );
  }
  // The narrow end-grain fascia and mitred sill read as one modelled base.
  p.box(0, 0.177, d / 2 + 0.52, w + 0.15, 0.27, 0.13, trim, 0, 0, 0, "oak");
  p.box(
    0,
    0.255,
    d / 2 + 0.59,
    w + 0.08,
    0.022,
    0.012,
    "#977b56",
    0,
    0,
    0,
    "metal",
  );
  p.box(w / 2 + 0.045, 0.173, 0.2, 0.14, 0.27, d + 0.76, trim, 0, 0, 0, "oak");
  for (let i = 0; i < 8; i++) {
    const bw = (w - 0.09) * (1 - i / 8);
    p.box(
      0,
      h + i * (rise / 8),
      back,
      bw,
      rise / 8,
      0.15,
      panels[(i + 2) % panels.length],
      0,
      0,
      0,
      "oak",
    );
  }
  p.box(0, h - 0.024, back + 0.01, w + 0.13, 0.115, 0.22, trim, 0, 0, 0, "oak");
  p.box(left, h - 0.017, 0, 0.24, 0.13, d + 0.1, trim, 0, 0, 0, "oak");
  p.box(left, h + 0.06, -0.1, 0.23, 0.035, d - 0.13, "#b9cadd");
  for (const z of [d / 2 - 0.045, back + 0.065])
    p.box(left + 0.04, 1.31, z, 0.17, 2.11, 0.16, trim, 0, 0, 0, "oak");
  p.box(w / 2 - 0.04, 1.3, back + 0.056, 0.16, 2.1, 0.18, trim, 0, 0, 0, "oak");
  // Slim snow caps follow the gable that remains when the front roof is lifted.
  for (const side of [-1, 1]) {
    p.beam(
      side * (w / 2 + 0.075),
      h - 0.03,
      back,
      0,
      h + rise + 0.014,
      back,
      0.135,
      trim,
      "oak",
    );
    p.beam(
      side * (w / 2 + 0.066),
      h + 0.035,
      back - 0.022,
      0,
      h + rise + 0.096,
      back - 0.022,
      0.094,
      "#c6d9e6",
    );
  }
}

export function worktable(p, classroom) {
  const top = classroom ? "#967755" : "#7d8070";
  const frame = classroom ? "#54463d" : "#475751";
  // Tapered feet, an apron and side rails leave daylight under the workbench.
  p.rounded(0, 0.788, -0.2, 2.07, 0.122, 0.86, top, 0, 0, 0, "oak");
  p.box(0, 0.725, -0.2, 1.98, 0.035, 0.78, "#493e34", 0, 0, 0, "oak");
  for (const x of [-0.88, 0.88]) {
    for (const z of [-0.51, 0.11]) {
      p.rounded(x, 0.51, z, 0.096, 0.388, 0.098, frame, 0, 0, 0, "oak");
      p.box(x, 0.347, z, 0.098, 0.038, 0.1, "#625a4c", 0, 0, 0, "metal");
    }
    p.box(x, 0.44, -0.2, 0.071, 0.07, 0.64, frame, 0, 0, 0, "oak");
    p.box(x, 0.674, -0.2, 0.083, 0.112, 0.66, frame, 0, 0, 0, "oak");
  }
  p.box(0, 0.43, -0.3, 1.75, 0.061, 0.048, frame, 0, 0, 0, "oak");
  for (const z of [-0.53, 0.14])
    p.box(0, 0.671, z, 1.82, 0.113, 0.06, frame, 0, 0, 0, "oak");
  for (const x of [-0.44, 0.44]) {
    p.rounded(
      x,
      0.669,
      0.181,
      0.798,
      0.111,
      0.041,
      classroom ? "#81664c" : "#657267",
      0,
      0,
      0,
      "oak",
    );
    p.box(x, 0.675, 0.207, 0.154, 0.044, 0.015, "#473f38", 0, 0, 0, "metal");
    for (const dx of [-0.054, 0.054])
      p.cyl(
        x + dx,
        0.675,
        0.221,
        0.02,
        0.029,
        0.02,
        brass,
        halfPi,
        0,
        0,
        "metal",
      );
    p.box(x, 0.675, 0.236, 0.126, 0.015, 0.017, brass, 0, 0, 0, "metal");
  }
}

export function rangefinder(p) {
  const x = -0.44;
  p.rounded(x, 0.976, -0.17, 0.373, 0.223, 0.245, "#344344");
  p.rounded(x, 1.083, -0.17, 0.374, 0.041, 0.249, "#9ea596", 0, 0, 0, "metal");
  p.rounded(x, 0.866, -0.17, 0.371, 0.019, 0.236, "#7f8578", 0, 0, 0, "metal");
  p.rounded(x - 0.136, 0.974, -0.048, 0.061, 0.173, 0.028, "#243135");
  p.box(
    x - 0.108,
    1.054,
    -0.042,
    0.074,
    0.035,
    0.015,
    "#364d54",
    0,
    0,
    0,
    "metal",
  );
  p.box(x - 0.109, 1.063, -0.033, 0.044, 0.007, 0.006, "#9aacaa");
  for (const [dx, radius] of [
    [-0.115, 0.076],
    [0.114, 0.067],
  ]) {
    p.cyl(
      x + dx,
      1.112,
      -0.17,
      radius,
      0.022,
      radius,
      "#828575",
      0,
      0,
      0,
      "metal",
    );
    p.cyl(
      x + dx,
      1.126,
      -0.17,
      radius * 0.63,
      0.008,
      radius * 0.63,
      "#c0baa0",
      0,
      0,
      0,
      "metal",
    );
  }
  p.cyl(x + 0.14, 1.109, -0.091, 0.033, 0.022, 0.033, brass, 0, 0, 0, "metal");
  for (const [z, s, d, color] of [
    [-0.036, 0.218, 0.035, "#9f9379"],
    [0.009, 0.202, 0.069, ink],
    [0.057, 0.192, 0.041, "#58615c"],
    [0.082, 0.193, 0.018, ink],
    [0.1, 0.173, 0.027, "#686e64"],
    [0.12, 0.161, 0.014, "#283c43"],
    [0.13, 0.117, 0.014, "#386575"],
    [0.139, 0.073, 0.008, "#283e54"],
  ])
    p.cyl(x, 0.978, z, s, d, s, color, halfPi, 0, 0, "metal");
  p.ball(
    x - 0.025,
    1.004,
    0.145,
    0.031,
    0.014,
    0.009,
    "#c4d9cc",
    0,
    0,
    0,
    "metal",
  );
  // Diamond-shaped brass markings sit on the rim of the focus ring.
  for (const angle of [0.25, 0.58, 0.92, 1.24]) {
    p.box(
      x + 0.106 * Math.cos(angle),
      0.978 + 0.106 * Math.sin(angle),
      0.018,
      0.008,
      0.012,
      0.024,
      "#d2bf9a",
      0,
      0,
      angle - halfPi,
      "metal",
    );
  }
}

export function bentwoodChair(p, x) {
  const z = 0.8,
    wood = "#685347";
  p.rounded(x, 0.544, z, 0.43, 0.077, 0.42, wood, 0, 0, 0, "oak");
  p.rounded(x, 0.59, z, 0.361, 0.038, 0.343, "#74817a");
  for (const dx of [-0.162, 0.162]) {
    for (const dz of [-0.156, 0.156]) {
      p.beam(
        x + dx * 1.2,
        0.336,
        z + dz * 1.21,
        x + dx,
        0.55,
        z + dz,
        0.051,
        wood,
        "oak",
      );
    }
    p.beam(
      x + dx,
      0.543,
      z + 0.157,
      x + dx * 0.98,
      0.932,
      z + 0.216,
      0.046,
      wood,
      "oak",
    );
  }
  p.rounded(x, 0.866, z + 0.207, 0.387, 0.087, 0.041, wood, -0.13, 0, 0, "oak");
  p.rounded(
    x,
    0.732,
    z + 0.181,
    0.346,
    0.046,
    0.034,
    "#81684f",
    -0.13,
    0,
    0,
    "oak",
  );
  p.beam(
    x - 0.187,
    0.437,
    z + 0.192,
    x + 0.187,
    0.437,
    z + 0.192,
    0.029,
    wood,
    "oak",
  );
}

const pendantShade = new T.LatheGeometry(
  [
    [0.01, 0.111],
    [0.052, 0.11],
    [0.079, 0.075],
    [0.131, 0.046],
    [0.195, 0.017],
    [0.246, -0.031],
    [0.272, -0.08],
    [0.273, -0.102],
    [0.259, -0.111],
    [0.231, -0.089],
    [0.164, -0.054],
    [0.073, 0.034],
    [0.01, 0.048],
  ].map(([x, y]) => new T.Vector2(x, y)),
  22,
);
const ring = new T.TorusGeometry(0.5, 0.067, 6, 22);

export function pendantLamp(p, x, back) {
  const z = -0.19;
  p.box(
    x,
    2.27,
    back + 0.135,
    0.132,
    0.194,
    0.051,
    "#454c46",
    0,
    0,
    0,
    "metal",
  );
  p.beam(x, 2.31, back + 0.16, x, 2.63, back + 0.31, 0.037, brass, "metal");
  p.beam(x, 2.63, back + 0.31, x, 2.63, z, 0.036, brass, "metal");
  p.beam(x, 2.26, back + 0.16, x, 2.63, back + 0.52, 0.019, "#78694e", "metal");
  p.beam(x, 2.63, z, x, 2.28, z, 0.016, "#424c48", "metal");
  p.cyl(x, 2.289, z, 0.082, 0.102, 0.082, brass, 0, 0, 0, "metal");
  p.cyl(x, 2.299, z, 0.105, 0.027, 0.105, "#948061", 0, 0, 0, "metal");
  p.shape(pendantShade, x, 2.181, z, 1, 1, 1, enamel, 0, 0, 0, "metal");
  p.shape(ring, x, 2.082, z, 0.532, 0.532, 0.23, brass, halfPi, 0, 0, "metal");
}

export function stonewareCup(p) {
  const x = 0.66,
    z = -0.46;
  p.cyl(x, 0.915, z, 0.115, 0.106, 0.115, "#b6bbad");
  p.cyl(x, 0.968, z, 0.119, 0.014, 0.119, "#d5d0bb");
  p.cyl(x, 0.977, z, 0.095, 0.005, 0.095, "#453b33");
  p.shape(ring, x + 0.072, 0.928, z, 0.067, 0.065, 0.14, "#a9afa1", 0, 0, 0);
  p.cyl(x, 0.861, z, 0.153, 0.013, 0.153, "#926e4d", 0, 0, 0, "oak");
}

export function fieldRobot(p, head) {
  const teal = "#42716d";
  // A short knitted scarf wraps the neck then folds down over one shoulder.
  p.rounded(0, 0.975, 0, 0.41, 0.09, 0.342, teal, 0, -0.09, -0.05);
  p.rounded(-0.151, 0.862, 0.23, 0.137, 0.27, 0.041, teal, 0, 0.02, -0.18);
  for (const y of [0.768, 0.795])
    p.box(-0.165, y, 0.252, 0.113, 0.014, 0.011, "#aab1a0", 0, 0.02, -0.18);
  for (const x of [-0.236, 0.236]) {
    p.box(x, 0.583, 0.225, 0.048, 0.015, 0.014, "#a79b7d", 0, 0, 0, "metal");
    p.cyl(
      x,
      0.35,
      0.081,
      0.097,
      0.042,
      0.097,
      "#655f51",
      halfPi,
      0,
      0,
      "metal",
    );
  }
  for (const x of [-0.398, 0.398]) {
    head.cyl(
      x,
      0.01,
      -0.017,
      0.17,
      0.11,
      0.17,
      "#a58150",
      0,
      0,
      halfPi,
      "metal",
    );
    head.cyl(
      x * 1.16,
      0.01,
      -0.017,
      0.115,
      0.039,
      0.115,
      "#485c5b",
      0,
      0,
      halfPi,
      "metal",
    );
  }
  for (const x of [-0.316, 0.316])
    for (const y of [-0.107, 0.155]) {
      head.cyl(x, y, 0.31, 0.018, 0.012, 0.018, brass, halfPi, 0, 0, "metal");
    }
  head.box(0, -0.067, 0.31, 0.061, 0.012, 0.018, "#92b4a7");
}

export function gableSign(group, p, classroom, back, height) {
  const w = 1.62,
    h = 0.315,
    x = 0.08,
    y = height + 0.405;
  const face = classroom ? "#294340" : "#2c3d4c";
  p.rounded(
    x,
    y,
    back + 0.1,
    w + 0.055,
    h + 0.055,
    0.12,
    "#4f423c",
    0,
    0,
    0,
    "oak",
  );
  const canvas = document.createElement("canvas");
  canvas.width = 690;
  canvas.height = 134;
  const c = canvas.getContext("2d");
  c.fillStyle = face;
  c.fillRect(0, 0, 690, 134);
  c.lineWidth = 3;
  c.strokeStyle = "#8f8867";
  c.strokeRect(7, 7, 676, 120);
  c.strokeStyle = "#d6c798";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(119, 25);
  c.lineTo(119, 109);
  c.stroke();
  c.save();
  c.translate(66, 67);
  c.strokeStyle = "#e0cd93";
  c.lineWidth = 4;
  c.beginPath();
  c.arc(0, 0, 31, 0, Math.PI * 2);
  c.stroke();
  if (classroom) {
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(0, -30);
      c.lineTo(14, 2);
      c.stroke();
      c.rotate(Math.PI / 3);
    }
  } else {
    c.rotate(0.32);
    c.beginPath();
    c.moveTo(0, -25);
    c.lineTo(8, 4);
    c.lineTo(0, 21);
    c.lineTo(-8, -4);
    c.closePath();
    c.fillStyle = "#d9c89b";
    c.fill();
    c.beginPath();
    c.moveTo(-4, -2);
    c.lineTo(5, 2);
    c.lineTo(0, 16);
    c.closePath();
    c.fillStyle = face;
    c.fill();
  }
  c.restore();
  const backdrop = document.createElement("canvas");
  backdrop.width = canvas.width;
  backdrop.height = canvas.height;
  backdrop.getContext("2d").drawImage(canvas, 0, 0);
  const drawLabel = () => {
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.drawImage(backdrop, 0, 0);
    c.fillStyle = "#e8dbb4";
    c.font = '600 58px "Songti SC","STSong","Noto Serif CJK SC",serif';
    c.textBaseline = "middle";
    c.textAlign = "center";
    c.fillText(
      t(classroom ? "码头摄影教室" : "半山实拍指导站"),
      399,
      70.5,
      520,
    );
  };
  drawLabel();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const unsubscribe = subscribe(() => {
    drawLabel();
    map.needsUpdate = true;
  });
  map.addEventListener("dispose", unsubscribe);
  const material = new T.MeshLambertMaterial({
    map,
    emissiveMap: map,
    emissive: 0x8e846e,
    emissiveIntensity: 0.67,
  });
  const sign = new T.Mesh(new T.PlaneGeometry(w, h), material);
  sign.position.set(x, y, back + 0.163);
  group.add(sign);
  for (const dx of [-0.754, 0.754])
    for (const dy of [-0.108, 0.108]) {
      p.cyl(
        x + dx,
        y + dy,
        back + 0.168,
        0.019,
        0.012,
        0.019,
        brass,
        halfPi,
        0,
        0,
        "metal",
      );
    }
}
