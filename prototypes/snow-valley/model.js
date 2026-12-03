import { t, subscribe } from "../../src/i18n/core.ts";
import * as T from "three";
import { furnishCabin, workboardTexture } from "./interiors.js";
import {
  oiledWood,
  dressCutaway,
  gableSign,
  worktable,
  rangefinder,
  bentwoodChair,
  pendantLamp,
  stonewareCup,
  fieldRobot,
} from "./cabin-craft.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const DOCK = { x: -5.7, y: 0.78, z: 4.45, width: 5.25, depth: 3.45 };
export const HUT = { x: 5.05, y: 3.55, z: -0.85, width: 4.25, depth: 3.1 };
const wood = ["#86644c", "#8c684f", "#916b50", "#83624c", "#916e55"];
const timberColors = new Set([
  ...wood,
  "#50392d",
  "#51382f",
  "#745741",
  "#b18964",
  "#836148",
  "#9e7855",
  "#825948",
  "#513b2e",
  "#684b3c",
]);
const snow = ["#ebf3f4", "#dbe8f0", "#e5ecf5", "#c7d9e8"];
const fir = ["#23404a", "#32515a", "#32565c", "#3b6264"];
const rock = ["#687987", "#596a82", "#768591", "#788895"];
const chooser = (arr, value) => arr[Math.abs(value) % arr.length];
let seed;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function cut(value, low, high) {
  const t = T.MathUtils.clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
}
const v = (x, y, z) => new T.Vector3(x, y, z);

export function elevation(x, z) {
  const bank =
    0.55 +
    (4.9 - z) * 0.22 +
    Math.sin(x * 0.45 + z * 0.31) * 0.46 +
    Math.cos(x * 0.29 - z * 0.56) * 0.21;
  const ripple =
    Math.sin(x * 2.28 + z * 1.38) * 0.37 + Math.cos(x * 0.91 - z * 1.48) * 0.44;
  function summit(cx, cz, height, ax, az) {
    const dx = (x - cx) * ax,
      dz = (z - cz) * az;
    const ridges = Math.cos(Math.atan2(dz, dx) * 5.0 + 0.6) * 0.125 + 1;
    return height - Math.hypot(dx, dz) * ridges + ripple;
  }
  let h = Math.max(
    bank,
    summit(-1.6, -6.9, 10.65, 1.51, 1.38),
    summit(-7.4, -5.65, 7.35, 1.18, 1.32),
    summit(5.7, -6.45, 8.0, 1.32, 1.4),
    summit(10.4, -5.2, 5.9, 1.34, 1.2),
  );
  for (const site of [DOCK, HUT]) {
    const distance = Math.hypot(
      (x - site.x) / (site.width * 0.57),
      (z - site.z) / (site.depth * 0.76),
    );
    h = T.MathUtils.lerp(site.y, h, cut(distance, 0.9, 1.58));
  }
  return Math.max(-0.7, T.MathUtils.lerp(h, -0.65, cut(z, 6.75, 8.4)));
}

const unitBox = new T.BoxGeometry(),
  roundBox = new RoundedBoxGeometry(1, 1, 1, 2, 0.16);
const tube = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  cone = new T.ConeGeometry(0.5, 1, 9);
const sphere = new T.SphereGeometry(0.5, 14, 9),
  nugget = new T.IcosahedronGeometry(0.5, 0);
const dummy = new T.Object3D();
const solids = {
  matte: new T.MeshLambertMaterial({ color: 0xffffff }),
  metal: new T.MeshPhongMaterial({
    color: 0xffffff,
    shininess: 58,
    specular: 0x627081,
  }),
  light: new T.MeshBasicMaterial({ color: 0xffffff }),
  rock: new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }),
};

class Parts {
  constructor(parent) {
    this.parent = parent;
    this.batches = new Map();
  }
  shape(
    geo,
    x,
    y,
    z,
    sx,
    sy,
    sz,
    color,
    rx = 0,
    ry = 0,
    rz = 0,
    kind = "matte",
  ) {
    if (kind === "matte" && timberColors.has(color)) kind = "timber";
    const key = geo.uuid + kind;
    if (!this.batches.has(key))
      this.batches.set(key, { geo, kind, pieces: [] });
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    this.batches
      .get(key)
      .pieces.push([dummy.matrix.clone(), new T.Color(color)]);
  }
  box(...args) {
    this.shape(unitBox, ...args);
  }
  rounded(...args) {
    this.shape(roundBox, ...args);
  }
  cyl(...args) {
    this.shape(tube, ...args);
  }
  ball(...args) {
    this.shape(sphere, ...args);
  }
  beam(ax, ay, az, bx, by, bz, thickness, color, kind = "matte") {
    const a = v(ax, ay, az),
      b = v(bx, by, bz);
    const mid = a.clone().lerp(b, 0.5),
      delta = b.clone().sub(a);
    const rotation = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(
        v(0, 1, 0),
        delta.clone().normalize(),
      ),
    );
    this.shape(
      tube,
      mid.x,
      mid.y,
      mid.z,
      thickness,
      delta.length(),
      thickness,
      color,
      rotation.x,
      rotation.y,
      rotation.z,
      kind,
    );
  }
  finish() {
    for (const { geo, kind, pieces } of this.batches.values()) {
      const mesh = new T.InstancedMesh(geo, solids[kind], pieces.length);
      pieces.forEach(([mat, color], i) => {
        mesh.setMatrixAt(i, mat);
        mesh.setColorAt(i, color);
      });
      mesh.castShadow = kind !== "light";
      mesh.receiveShadow = kind !== "light";
      this.parent.add(mesh);
    }
    this.batches.clear();
  }
}

function texture(draw, width = 512, height = 256) {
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
  const tex = new T.CanvasTexture(canvas);
  const unsubscribe = subscribe(() => {
    redraw();
    tex.needsUpdate = true;
  });
  tex.addEventListener("dispose", unsubscribe);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

function signTexture(label, theme) {
  if (theme !== "sign") return workboardTexture(theme);
  return texture((ctx, w, h) => {
    ctx.fillStyle = "#344843";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#d8bd83";
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = "#f8e0a9";
    ctx.textAlign = "center";
    ctx.font = '600 57px "Songti SC","PingFang SC",serif';
    ctx.fillText(t(label), w / 2, h * 0.61, w - 32);
  });
}
function plaque(parent, x, y, z, width, height, tex, angle = 0, paper = false) {
  const m = new T.Mesh(
    new T.PlaneGeometry(width, height),
    paper
      ? new T.MeshLambertMaterial({
          map: tex,
          color: 0xe1ddd1,
          emissiveMap: tex,
          emissive: 0x69767d,
          emissiveIntensity: 0.9,
        })
      : new T.MeshBasicMaterial({ map: tex, color: 0xffffff }),
  );
  m.position.set(x, y, z);
  m.rotation.y = angle;
  parent.add(m);
}
function pineTimber() {
  const grain = texture(
    (ctx, w, h) => {
      ctx.fillStyle = "#e9dfd0";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 78; i++) {
        const y = random() * h,
          angle = random() * 6.28;
        ctx.strokeStyle =
          i % 4 ? "rgba(92,59,42,.14)" : "rgba(255,251,228,.32)";
        ctx.lineWidth = 0.35 + random() * 1.2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const q =
            y + Math.sin(angle + x * 0.021) * 1.6 + Math.sin(x * 0.041) * 0.7;
          if (!x) ctx.moveTo(x, q);
          else ctx.lineTo(x, q);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = "rgba(87,56,37,.25)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(
          w * (0.13 + i * 0.21),
          h * (i % 2 ? 0.67 : 0.32),
          4 + i * 1.6,
          1.6,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
    },
    256,
    64,
  );
  return new T.MeshLambertMaterial({ color: 0xffffff, map: grain });
}

function landscape(parent) {
  const nx = 49,
    nz = 37,
    grid = [];
  for (let j = 0; j <= nz; j++) {
    const row = [];
    for (let i = 0; i <= nx; i++) {
      const x =
          -14 + (28 * i) / nx + (i > 0 && i < nx ? (random() - 0.5) * 0.36 : 0),
        z =
          -10.5 +
          (21 * j) / nz +
          (j > 0 && j < nz ? (random() - 0.5) * 0.32 : 0);
      row.push(v(x, elevation(x, z), z));
    }
    grid.push(row);
  }
  const positions = [],
    colors = [],
    normal = new T.Vector3(),
    edge = new T.Vector3();
  function face(a, b, c, palette) {
    normal
      .crossVectors(edge.subVectors(b, a), v(c.x - a.x, c.y - a.y, c.z - a.z))
      .normalize();
    const sunSlope = 1 - normal.y,
      mean = (a.y + b.y + c.y) / 3;
    const ice =
      mean > 2.8 &&
      sunSlope > 0.37 + Math.sin(a.x * 1.7 + a.z * 1.25) * 0.085 &&
      normal.x < 0.48;
    const shade =
      palette ||
      (mean < 0.14
        ? ["#51606a", "#5b6d77"]
        : ice
          ? rock
          : ["#e1e9ee", "#d7e2ec", "#e5ecf0", "#dae4ec"]);
    const tint = new T.Color(
      chooser(shade, Math.floor(random() * shade.length)),
    );
    tint.multiplyScalar(0.94 + random() * 0.09);
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = grid[j][i],
        b = grid[j][i + 1],
        c = grid[j + 1][i],
        d = grid[j + 1][i + 1];
      if ((i + j) % 2) {
        face(a, c, d);
        face(a, d, b);
      } else {
        face(a, c, b);
        face(b, c, d);
      }
    }
  const boundary = [
    ...grid[0],
    ...grid.slice(1).map((r) => r[nx]),
    ...grid[nz].slice(0, nx).reverse(),
    ...grid
      .slice(1, nz)
      .reverse()
      .map((r) => r[0]),
  ];
  for (let i = 0; i < boundary.length; i++) {
    const a = boundary[i],
      b = boundary[(i + 1) % boundary.length];
    const lift = (p) => v(p.x, p.y - 0.21, p.z),
      base = (p) => v(p.x, -1.38, p.z);
    face(a, b, lift(a), [a.y < 0.11 ? "#476475" : "#b5cad6"]);
    face(b, lift(b), lift(a), [b.y < 0.11 ? "#446275" : "#aebfc9"]);
    face(lift(a), lift(b), base(a), ["#414753", "#485563", "#526472"]);
    face(lift(b), base(b), base(a), ["#4e5865", "#424e61"]);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      flatShading: true,
    }),
  );
  ground.receiveShadow = true;
  ground.castShadow = true;
  parent.add(ground);
}

export function coniferGeometry() {
  const positions = [],
    colors = [];
  function face(a, b, c, hex) {
    const tint = new T.Color(hex);
    for (const point of [a, b, c]) {
      positions.push(...point);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  // Each branch has an exposed needle tip and a separate small ridge of snow.
  for (let tier = 0; tier < 7; tier++) {
    const count = 10 - Math.floor(tier / 2),
      base = 0.12 + tier * 0.115,
      reach = 0.305 * (1 - tier * 0.122);
    for (let i = 0; i < count; i++) {
      const angle =
        (i * Math.PI * 2) / count + tier * 2.17 + (random() - 0.5) * 0.28;
      const dx = Math.cos(angle),
        dz = Math.sin(angle),
        length = reach * (0.8 + random() * 0.32),
        spread = length * 0.32;
      function point(r, h, w = 0) {
        return [r * dx - w * dz, h, r * dz + w * dx];
      }
      const crown = point(0.014, base + 0.19),
        left = point(length * 0.55, base + 0.06, spread),
        right = point(length * 0.56, base + 0.051, -spread);
      const tip = point(length, base - 0.026 + random() * 0.056),
        fold = point(length * 0.59, base + 0.118);
      const dark = chooser(fir, i + tier);
      face(crown, left, fold, dark);
      face(crown, fold, right, dark);
      face(left, tip, fold, dark);
      face(fold, tip, right, dark);
      face(left, right, tip, "#29484e");
      face(crown, right, left, "#36565c");
      if ((i + tier) % 7 !== 0) {
        const near = point(0.027, base + 0.198),
          sl = point(length * 0.53, base + 0.071, spread * 0.77),
          sr = point(length * 0.51, base + 0.073, -spread * 0.73);
        const mid = point(length * 0.54, base + 0.124),
          end = point(length * (0.71 + random() * 0.11), base + 0.04);
        const tint = chooser(snow, i + 2 * tier);
        face(near, sl, mid, tint);
        face(near, mid, sr, tint);
        face(sl, end, mid, tint);
        face(mid, end, sr, tint);
      }
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7,
      b = ((i + 1) * Math.PI * 2) / 7;
    face(
      [Math.cos(a) * 0.043, 0.87, Math.sin(a) * 0.043],
      [0, 1.08, 0],
      [Math.cos(b) * 0.043, 0.87, Math.sin(b) * 0.043],
      chooser(snow, i),
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function cabin(parent, cfg, key, prints) {
  const group = new T.Group();
  group.position.set(cfg.x, cfg.y, cfg.z);
  parent.add(group);
  const parts = new Parts(group),
    W = cfg.width,
    D = cfg.depth,
    H = 2.32,
    zFront = D * 0.5,
    doorX = W * 0.2,
    doorW = 0.92;
  const covered = new T.Group(),
    open = new T.Group();
  open.visible = false;
  group.add(covered, open);
  const enclosedParts = new Parts(covered),
    lining = new Parts(open);
  parts.box(0, 0.13, 0, W + 0.22, 0.25, D + 0.2, "#584d48");
  for (let i = 0; i < 16; i++)
    parts.box(
      -W / 2 + ((i + 0.5) * W) / 16,
      0.28,
      0.22,
      W / 16 - 0.017,
      0.1,
      D + 0.62,
      chooser(wood, i),
    );
  for (let i = 0; i < 11; i++) {
    const y = 0.4 + i * 0.185,
      t = chooser(wood, i + 2);
    parts.box(0, y, -zFront, W, 0.183, 0.17, t);
    parts.box(-W / 2, y, 0, 0.16, 0.183, D, t);
    enclosedParts.box(W / 2, y, 0, 0.16, 0.183, D, t);
  }
  const facade = new T.Group();
  group.add(facade);
  const front = new Parts(facade);
  const windowLeft = -W * 0.45,
    windowRight = doorX - doorW * 0.55 - 0.17;
  const wx = (windowLeft + windowRight) / 2,
    ww = windowRight - windowLeft;
  const z = zFront + 0.035;
  front.box(wx, 0.55, z, ww + 0.18, 0.45, 0.17, wood[1]);
  front.box(wx, 2.0, z, ww + 0.17, 0.35, 0.17, wood[3]);
  const farLeft = doorX + doorW / 2,
    right = W / 2;
  for (let i = 0; i < 10; i++)
    front.box(
      (farLeft + right) / 2,
      0.44 + i * 0.18,
      z,
      right - farLeft,
      0.174,
      0.16,
      chooser(wood, i),
    );
  for (const x of [
    -W / 2,
    windowLeft,
    windowRight,
    doorX - doorW / 2,
    doorX + doorW / 2,
    W / 2,
  ])
    front.box(x, 1.3, z + 0.03, 0.12, 2.06, 0.2, "#50392d");
  for (const y of [0.76, 1.24, 1.84])
    front.box(wx, y, z + 0.035, ww, 0.055, 0.12, "#5a4033");
  for (const f of [0.29, 0.64])
    front.box(
      windowLeft + ww * f,
      1.29,
      z + 0.04,
      0.054,
      1.08,
      0.14,
      "#4e382d",
    );
  const glazing = new T.Mesh(
    new T.PlaneGeometry(ww, 1.04),
    new T.MeshBasicMaterial({
      color: 0xffc77d,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  glazing.position.set(wx, 1.3, z + 0.025);
  facade.add(glazing);
  front.box(doorX, 2.02, z + 0.04, 1.18, 0.17, 0.24, "#51382f");
  front.box(doorX, 0.31, z + 0.13, 1.08, 0.1, 0.38, "#aea49a");
  front.finish();
  const hinge = new T.Group();
  hinge.position.set(doorX - doorW / 2, 0.32, z + 0.02);
  group.add(hinge);
  const door = new Parts(hinge);
  door.box(doorW * 0.5, 0.78, 0, doorW, 1.55, 0.105, "#a06439");
  door.box(
    doorW * 0.5,
    1.03,
    0.065,
    0.54,
    0.57,
    0.04,
    "#ffd686",
    0,
    0,
    0,
    "light",
  );
  door.box(doorW * 0.5, 1.03, 0.1, 0.035, 0.57, 0.06, "#6d4530");
  door.box(doorW * 0.5, 1.03, 0.1, 0.54, 0.035, 0.06, "#6d4530");
  door.box(
    doorW * 0.82,
    0.64,
    0.12,
    0.11,
    0.047,
    0.08,
    "#edc484",
    0,
    0,
    0,
    "metal",
  );
  door.finish();
  const roof = new T.Group();
  group.add(roof);
  const rp = new Parts(roof);
  const rise = 1.4,
    half = W / 2 + 0.37,
    tilt = Math.atan2(rise, half),
    length = Math.hypot(half, rise);
  for (const side of [-1, 1]) {
    const xc = (side * half) / 2,
      angle = -side * tilt;
    rp.box(
      xc,
      H + rise / 2,
      0,
      length + 0.06,
      0.2,
      D + 0.8,
      "#453a39",
      0,
      0,
      angle,
    );
    rp.box(
      xc,
      H + rise / 2 + 0.13,
      0,
      length + 0.1,
      0.13,
      D + 0.85,
      "#e3eaf0",
      0,
      0,
      angle,
    );
    for (let i = 0; i < 7; i++) {
      const zz = (-0.5 + (i + 0.6) / 7) * (D + 0.73);
      rp.rounded(
        xc + side * 0.055,
        H + rise / 2 + 0.194,
        zz,
        length * 0.91,
        0.036,
        0.14,
        "#e4edf1",
        0,
        0,
        angle,
      );
      rp.rounded(
        side * (half - 0.08),
        H + 0.2,
        zz,
        0.32,
        0.16,
        0.41,
        "#e2eaef",
        0,
        0,
        angle,
      );
    }
    rp.beam(
      0,
      H + rise + 0.03,
      zFront + 0.43,
      side * half,
      H + 0.02,
      zFront + 0.43,
      0.13,
      "#745741",
    );
    rp.beam(
      0,
      H + rise - 0.04,
      -zFront - 0.43,
      side * half,
      H - 0.04,
      -zFront - 0.43,
      0.13,
      "#685043",
    );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const width = (W - 0.12) * (1 - i / 8);
      rp.box(
        0,
        H + i * (rise / 8),
        side * zFront,
        width,
        rise / 8,
        0.13,
        chooser(wood, i + 1),
      );
    }
  }
  rp.box(0, H + 0.01, zFront + 0.11, W + 0.22, 0.17, 0.18, "#513b2e");
  const gableLabel = key === "dock" ? "摄影教室" : "实拍指导站";
  plaque(
    roof,
    0,
    H + 0.41,
    zFront + 0.087,
    1.45,
    0.56,
    signTexture(gableLabel, "sign"),
  );
  rp.box(-W * 0.27, H + rise * 0.9, -D * 0.23, 0.48, 1.25, 0.52, "#6f6b70");
  rp.box(
    -W * 0.27,
    H + rise * 0.9 + 0.64,
    -D * 0.23,
    0.58,
    0.1,
    0.63,
    "#dbe3e8",
  );
  rp.finish();
  for (let i = 0; i < 4; i++) {
    const zz = -zFront + 0.18 + i * D * 0.27;
    const rafters = i === 0 ? parts : enclosedParts;
    rafters.beam(-W / 2, H, zz, 0, H + rise - 0.09, zz, 0.11, "#745741");
    rafters.beam(0, H + rise - 0.09, zz, W / 2, H, zz, 0.11, "#745741");
  }
  dressCutaway(lining, W, D, H, rise, key === "dock");
  gableSign(open, lining, key === "dock", -zFront, H);
  lining.finish();
  const ledgeZ = -zFront + 0.2;
  plaque(
    group,
    0,
    1.4,
    ledgeZ + 0.011,
    W * 0.5,
    1.14,
    signTexture(
      key === "dock" ? "构图课" : "山径机位",
      key === "dock" ? "chalk" : "map",
    ),
    0,
    true,
  );
  parts.box(0, 0.82, ledgeZ + 0.13, W * 0.52, 0.046, 0.18, "#ce9c69");
  worktable(parts, key === "dock");
  rangefinder(parts);
  for (const x of key === "dock" ? [-W * 0.39] : [-W * 0.39, W * 0.39]) {
    for (const y of [0.68, 1.18, 1.71])
      parts.box(x, y, ledgeZ + 0.15, 0.65, 0.055, 0.34, "#c69a68");
    for (let i = 0; i < 14; i++) {
      const y = i < 7 ? 0.81 : 1.31;
      parts.box(
        x - 0.25 + (i % 7) * 0.083,
        y,
        ledgeZ + 0.2,
        0.052,
        0.21 + (i % 3) * 0.037,
        0.18,
        chooser(["#b9c6a5", "#d6b27f", "#ab5d4b", "#517b83", "#d9c9aa"], i),
      );
    }
  }
  if (key === "dock") for (const x of [-0.74, 0.72]) bentwoodChair(parts, x);
  for (const x of [-W * 0.17, W * 0.17]) {
    parts.box(x, 2.057, -zFront + 0.13, 0.043, 0.09, 0.17, "#665847");
    parts.box(x, 2.055, -zFront + 0.225, 0.3, 0.065, 0.105, "#545b53");
    parts.box(x, 2.022, -zFront + 0.235, 0.25, 0.009, 0.076, "#d2b98b");
  }
  const lampX = wx * 0.85;
  pendantLamp(parts, lampX, -zFront);
  const lampFace = new T.MeshBasicMaterial({ color: 0xffe1a1 });
  const diffuser = new T.Mesh(
    new T.CylinderGeometry(0.237, 0.229, 0.018, 22),
    lampFace,
  );
  diffuser.position.set(lampX, 2.092, -0.19);
  group.add(diffuser);
  let guideHead;
  if (key === "dock") {
    stonewareCup(parts);
    parts.box(0.61, 0.885, -0.11, 0.016, 0.02, 0.27, "#625043", 0, -0.23, 0);
  } else {
    const mini = robot(group, v(0.69, 0.85, -0.12), true);
    guideHead = mini;
    mini.parent.scale.setScalar(0.61);
    for (let i = 0; i < 3; i++) {
      const gx = -0.86 + i * 0.28;
      parts.cyl(gx, 0.96, -0.42, 0.18, 0.23, 0.18, "#28353d", 0, 0, 0, "metal");
      parts.cyl(
        gx,
        1.06,
        -0.42,
        0.185,
        0.035,
        0.185,
        "#7a8b89",
        0,
        0,
        0,
        "metal",
      );
    }
    parts.box(0.45, 0.43, -0.78, 0.76, 0.64, 0.49, "#687263");
    parts.box(0.45, 0.74, -0.78, 0.79, 0.075, 0.52, "#849081");
  }
  const furnishing = furnishCabin(group, parts, key, prints, cfg);
  const light = new T.PointLight(0xffba74, 20, 6, 1.3);
  light.position.set(lampX, 1.6, 0.05);
  group.add(light);
  const warmBack = new T.Mesh(
    new T.PlaneGeometry(W * 0.8, 1.5),
    new T.MeshBasicMaterial({
      color: 0xffba63,
      transparent: true,
      opacity: 0.095,
      depthWrite: false,
    }),
  );
  warmBack.position.set(0, 1.31, -zFront + 0.12);
  covered.add(warmBack);
  enclosedParts.box(
    doorX + 0.68,
    1.71,
    zFront + 0.28,
    0.22,
    0.31,
    0.19,
    "#ffe2a2",
    0,
    0,
    0,
    "light",
  );
  enclosedParts.box(
    doorX + 0.68,
    1.89,
    zFront + 0.28,
    0.31,
    0.055,
    0.26,
    "#514b40",
  );
  for (let i = 0; i < 3; i++)
    parts.box(
      doorX,
      0.24 - i * 0.083,
      zFront + 0.4 + i * 0.26,
      1.34,
      0.13,
      0.32,
      chooser(wood, i),
    );
  parts.finish();
  enclosedParts.finish();
  return {
    group,
    hinge,
    roof,
    facade,
    light,
    lampFace,
    guideHead,
    guideArm: guideHead?.parent.getObjectByName("guide-arm"),
    ...furnishing,
    setInteriorView(active) {
      roof.visible = facade.visible = hinge.visible = covered.visible = !active;
      open.visible = active;
    },
    door: v(cfg.x + doorX, cfg.y + 1.4, cfg.z + zFront),
    window: v(cfg.x + wx, cfg.y + 1.4, cfg.z + zFront),
    label: v(cfg.x, cfg.y + H + rise + 0.17, cfg.z),
  };
}

function robot(parent, position, indoors = false) {
  const group = new T.Group();
  group.position.copy(position);
  group.rotation.y = -0.24;
  parent.add(group);
  const p = new Parts(group);
  for (const x of [-0.25, 0.25]) {
    p.rounded(x, 0.11, 0.045, 0.35, 0.18, 0.5, "#3d5258", 0, 0, 0, "metal");
    p.cyl(x, 0.35, 0, 0.19, 0.42, 0.19, "#c0a26d", 0, 0, 0, "metal");
  }
  p.rounded(0, 0.67, 0, 0.66, 0.55, 0.46, "#d9c6a0", 0, 0, 0, "metal");
  p.rounded(0, 0.72, 0.23, 0.38, 0.24, 0.045, "#315461");
  p.box(0.08, 0.73, 0.26, 0.07, 0.038, 0.027, "#98e9d7", 0, 0, 0, "light");
  p.beam(-0.31, 0.77, 0, -0.5, 0.46, 0.1, 0.13, "#bea47a");
  p.ball(-0.5, 0.45, 0.1, 0.19, 0.2, 0.19, "#e2c999");
  if (indoors) {
    const joint = new T.Group();
    joint.name = "guide-arm";
    joint.position.set(0.31, 0.79, 0);
    group.add(joint);
    const arm = new Parts(joint);
    arm.beam(0, 0, 0, 0.21, 0.19, 0.07, 0.14, "#c5ab80");
    arm.ball(0.23, 0.24, 0.07, 0.21, 0.24, 0.2, "#e1cb9e");
    arm.finish();
  } else {
    p.beam(0.31, 0.79, 0, 0.52, 0.98, 0.07, 0.14, "#c5ab80");
    p.ball(0.54, 1.03, 0.07, 0.21, 0.24, 0.2, "#e1cb9e");
  }
  const head = new T.Group();
  head.position.y = 1.16;
  group.add(head);
  const h = new Parts(head);
  h.rounded(0, 0, 0, 0.92, 0.52, 0.56, "#e3d1a6", 0, 0, 0, "metal");
  h.rounded(0, 0.019, 0.268, 0.71, 0.34, 0.074, "#20333b", 0, 0, 0, "metal");
  for (const x of [-0.185, 0.185]) {
    h.cyl(
      x,
      0.02,
      0.32,
      0.235,
      0.062,
      0.235,
      "#759291",
      Math.PI / 2,
      0,
      0,
      "metal",
    );
    h.cyl(
      x,
      0.02,
      0.356,
      0.165,
      0.029,
      0.165,
      "#92f1e3",
      Math.PI / 2,
      0,
      0,
      "light",
    );
    h.ball(
      x + 0.025,
      0.053,
      0.38,
      0.046,
      0.046,
      0.027,
      "#e7ffed",
      0,
      0,
      0,
      "light",
    );
  }
  h.beam(0.28, 0.21, -0.12, 0.32, 0.48, -0.13, 0.035, "#a68965");
  h.ball(0.32, 0.49, -0.13, 0.092, 0.092, 0.092, "#ffcc77", 0, 0, 0, "light");
  if (indoors) fieldRobot(p, h);
  p.finish();
  h.finish();
  return head;
}

function details(parent) {
  const p = new Parts(parent),
    treeGeo = coniferGeometry();
  const groveMaterial = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const trees = [];
  const addTree = (x, z, h) => {
    const y = elevation(x, z);
    p.cyl(x, y + h * 0.16, z, h * 0.075, h * 0.35, h * 0.075, "#665344");
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, random() * 6.28, 0);
    dummy.scale.set(h, h, h);
    dummy.updateMatrix();
    trees.push(dummy.matrix.clone());
  };
  const pathPoints = [
    [-4.5, 6.5],
    [-2.3, 5.5],
    [-0.25, 4.2],
    [1.8, 3.0],
    [1.1, 2.35],
    [2.0, 1.48],
    [4.0, 1.43],
    [5.9, 1.38],
  ];
  const trail = new T.CatmullRomCurve3(pathPoints.map(([x, z]) => v(x, 0, z))),
    path = [];
  for (let i = 0; i <= 100; i++) {
    const q = trail.getPoint(i / 100);
    path.push(q);
  }
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i],
      b = path[i + 1],
      dx = b.x - a.x,
      dz = b.z - a.z,
      len = Math.hypot(dx, dz);
    p.box(
      (a.x + b.x) / 2,
      elevation(a.x, a.z) + 0.035,
      (a.z + b.z) / 2,
      0.75,
      0.065,
      len * 1.7,
      "#b6a899",
      0,
      Math.atan2(dx, dz),
      0,
    );
    if (i % 7 === 0) {
      p.box(
        a.x,
        elevation(a.x, a.z) + 0.09,
        a.z,
        0.8,
        0.09,
        0.12,
        "#9b8675",
        0,
        Math.atan2(dx, dz),
        0,
      );
    }
  }
  function blocksCabin(x, z) {
    return [DOCK, HUT].some(
      (s) =>
        Math.abs(x - s.x) < s.width * 0.5 + 1.0 &&
        z > s.z - s.depth * 0.5 - 1.3 &&
        z < s.z + s.depth * 0.5 + 2.1,
    );
  }
  for (let i = 0; i < 195; i++) {
    const x = random() * 26 - 13,
      z = random() * 18 - 9.6,
      y = elevation(x, z);
    if (
      y < 0.66 ||
      y > 6.8 ||
      z > 5.5 ||
      blocksCabin(x, z) ||
      (x > 6.4 && x < 10.5 && z > -0.18 && z < 5.8) ||
      path.some((q, j) => j % 5 === 0 && Math.hypot(x - q.x, z - q.z) < 1.1)
    )
      continue;
    if (x > -2.5 && x < 8.1 && z > -0.3 && random() < 0.8) continue;
    addTree(x, z, 1.05 + random() * 2.1);
  }
  for (const [x, z, h] of [
    [-10.8, 5.7, 2.3],
    [-11.7, 3.8, 2.9],
    [-12.4, 2, 2.5],
    [11.45, 2.65, 1.9],
    [11.5, 0.3, 3.2],
    [9.1, -2.6, 2.8],
  ])
    addTree(x, z, h);
  const treeMesh = new T.InstancedMesh(treeGeo, groveMaterial, trees.length);
  trees.forEach((m, i) => treeMesh.setMatrixAt(i, m));
  treeMesh.castShadow = true;
  treeMesh.receiveShadow = true;
  parent.add(treeMesh);
  for (let i = 0; i < 57; i++) {
    const x = random() * 27 - 13.5,
      z = random() * 19 - 9.5,
      h = elevation(x, z),
      s = 0.24 + random() * 0.7;
    if (
      h < -0.3 ||
      blocksCabin(x, z) ||
      path.some((q, j) => j % 7 === 0 && Math.hypot(x - q.x, z - q.z) < 0.75)
    )
      continue;
    p.shape(
      nugget,
      x,
      h + 0.05,
      z,
      s,
      s * 0.72,
      s * 0.9,
      chooser(rock, i),
      0,
      i * 0.33,
      0.12,
      "rock",
    );
    p.shape(
      nugget,
      x,
      h + s * 0.16,
      z,
      s * 0.84,
      s * 0.48,
      s * 0.8,
      "#d7e7ec",
      0,
      i * 0.33,
      0.12,
    );
  }
  // Front pier, boat, mooring ropes and two lamps.
  for (let i = 0; i < 23; i++)
    p.box(-4.42, 0.61, 6.4 + i * 0.135, 1.76, 0.15, 0.126, chooser(wood, i));
  for (let i = 0; i < 25; i++)
    p.box(
      -6.65 + i * 0.144,
      0.6,
      9.32,
      0.132,
      0.15,
      0.89,
      chooser(wood, i + 2),
    );
  for (const [x, z] of [
    [-5.23, 7.55],
    [-3.6, 7.55],
    [-5.23, 8.65],
    [-3.6, 8.65],
    [-6.6, 9.65],
    [-3.33, 9.65],
  ]) {
    p.cyl(x, 0.39, z, 0.155, 1.52, 0.155, "#826852");
    p.cyl(x, 1.175, z, 0.175, 0.055, 0.175, "#e5e9df");
  }
  p.beam(-5.23, 1.09, 7.55, -5.23, 0.94, 8.12, 0.043, "#b5a98d");
  p.beam(-5.23, 0.94, 8.12, -5.23, 1.09, 8.65, 0.043, "#b5a98d");
  const bx = -7.7,
    bz = 8.85;
  p.ball(bx, 0.2, bz, 0.94, 0.54, 2.36, "#925b3b", 0, -0.27, 0);
  p.ball(bx, 0.34, bz, 0.7, 0.28, 1.94, "#4d403a", 0, -0.27, 0);
  p.box(bx, 0.45, bz, 0.72, 0.08, 0.22, "#bf946a", 0, -0.27, 0);
  p.beam(
    bx - 0.37,
    0.44,
    bz - 0.68,
    bx + 0.39,
    0.44,
    bz + 0.76,
    0.06,
    "#cda97c",
  );
  const lamps = [
    [-5.22, 9.31],
    [-3.66, 6.4],
    [-1.47, 4.8],
    [1.63, 3.18],
    [1.81, 1.51],
    [4.76, 1.39],
    [7.75, 1.25],
  ];
  const glows = [];
  for (const [x, z] of lamps) {
    const h = z > 8 ? 0.64 : elevation(x, z);
    p.cyl(x, h + 0.54, z, 0.075, 1.08, 0.075, "#3c4848", 0, 0, 0, "metal");
    p.rounded(x, h + 1.1, z, 0.2, 0.25, 0.2, "#ffd38a", 0, 0, 0, "light");
    p.box(x, h + 1.27, z, 0.29, 0.06, 0.29, "#465152");
    glows.push(v(x, h + 1.09, z));
  }
  for (const [x, z, s] of [
    [-10.2, 1.7, 0.9],
    [-9.05, -0.23, 0.7],
    [-11.4, -1.4, 0.72],
  ]) {
    const y = elevation(x, z);
    p.box(x, y + 0.54 * s, z, 1.6 * s, 1.1 * s, 1.38 * s, "#946448");
    for (const side of [-1, 1]) {
      p.box(
        x + side * 0.45 * s,
        y + 1.33 * s,
        z,
        1.07 * s,
        0.18 * s,
        1.78 * s,
        "#dce8ed",
        0,
        0,
        -side * 0.49,
      );
    }
    p.box(
      x,
      y + 0.6 * s,
      z + 0.698 * s,
      0.59 * s,
      0.43 * s,
      0.03,
      "#ffd294",
      0,
      0,
      0,
      "light",
    );
    p.box(x, y + 0.6 * s, z + 0.722 * s, 0.037, 0.43 * s, 0.034, "#654e3b");
  }
  const deckY = HUT.y + 0.24;
  for (let i = 0; i < 24; i++)
    p.box(
      4.62 + i * 0.15,
      deckY - 0.05,
      1.06,
      0.143,
      0.12,
      1.56,
      chooser(wood, i),
    );
  for (const [x, z] of [
    [4.66, 1.76],
    [6.58, 1.79],
    [8.03, 1.76],
    [8.03, 0.36],
  ]) {
    const ground = elevation(x, z);
    const postHeight = Math.max(0.19, deckY - ground + 0.57);
    p.cyl(
      x,
      deckY + 0.56 - postHeight / 2,
      z,
      0.103,
      postHeight,
      0.103,
      "#715948",
    );
    p.cyl(x, deckY + 0.58, z, 0.13, 0.045, 0.13, "#d9e6ed");
  }
  p.beam(6.58, deckY + 0.4, 1.79, 8.03, deckY + 0.4, 1.76, 0.056, "#ad9978");
  p.beam(8.03, deckY + 0.4, 1.76, 8.03, deckY + 0.4, 0.36, 0.056, "#ad9978");
  const rx = 7.45,
    rz = 0.68,
    ry = deckY + 0.018;
  const robotHead = robot(parent, v(rx, ry, rz));
  const tx = 6.87,
    tz = 1.34,
    ty = deckY + 0.017;
  for (const [dx, dz] of [
    [-0.27, 0.2],
    [0.27, 0.2],
    [0, -0.28],
  ])
    p.beam(
      tx + dx,
      ty + 0.035,
      tz + dz,
      tx,
      ty + 0.85,
      tz,
      0.047,
      "#5a6669",
      "metal",
    );
  p.box(tx, ty + 0.99, tz, 0.35, 0.25, 0.22, "#3b4144");
  p.cyl(
    tx,
    ty + 0.98,
    tz + 0.14,
    0.18,
    0.15,
    0.18,
    "#647a80",
    Math.PI / 2,
    0,
    0,
    "metal",
  );
  p.box(0, -0.62, 10.485, 27.98, 1.45, 0.025, "#2b4b60", 0, 0, 0, "metal");
  for (const x of [-13.99, 13.99])
    p.box(x, -0.62, 9.58, 0.025, 1.45, 1.8, "#2b4b60", 0, 0, 0, "metal");
  p.box(0, -1.53, 0, 28.15, 0.3, 21.18, "#34404c");
  p.box(0, -1.71, 0, 28.22, 0.065, 21.25, "#aa8a65", 0, 0, 0, "metal");
  p.box(0, -1.84, 0, 28.2, 0.22, 21.22, "#293540");
  p.finish();
  return { glows, robotHead, robotPoint: v(rx, ry + 1.35, rz) };
}

export function buildModel(assets, invalidate) {
  seed = 79014;
  solids.timber = pineTimber();
  solids.oak = oiledWood();
  const loader = new T.TextureLoader();
  const prints = Object.fromEntries(
    ["portrait", "pose", "position"].map((key) => {
      const tex = loader.load(assets[key], invalidate);
      tex.colorSpace = T.SRGBColorSpace;
      return [key, tex];
    }),
  );
  const world = new T.Group();
  landscape(world);
  const cabinDock = cabin(world, DOCK, "dock", prints),
    cabinHut = cabin(world, HUT, "hut", prints),
    extra = details(world);
  const tex = texture(
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,246,213,.94)");
      g.addColorStop(0.13, "rgba(255,219,137,.48)");
      g.addColorStop(0.45, "rgba(255,175,75,.12)");
      g.addColorStop(1, "rgba(255,160,80,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    64,
    64,
  );
  const glowMaterial = new T.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  for (const loc of [
    ...extra.glows,
    cabinDock.door.clone().add(v(0.67, 0.32, 0.28)),
    cabinHut.door.clone().add(v(0.67, 0.32, 0.28)),
  ]) {
    const sprite = new T.Sprite(glowMaterial);
    sprite.position.copy(loc);
    sprite.scale.setScalar(1.27);
    world.add(sprite);
  }
  const poolMaterial = new T.MeshBasicMaterial({
    map: tex,
    transparent: true,
    color: 0xffb772,
    opacity: 0.57,
    blending: T.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  for (const point of [...extra.glows, cabinDock.door, cabinHut.door]) {
    const isDoor = point === cabinDock.door || point === cabinHut.door;
    const x = point.x,
      z = point.z + (isDoor ? 0.44 : 0),
      base = z > 8 ? 0.68 : elevation(x, z) + 0.105;
    const patch = new T.Mesh(new T.PlaneGeometry(1, 1), poolMaterial);
    const normal = new T.Vector3(
      -(elevation(x + 0.1, z) - elevation(x - 0.1, z)) * 5,
      1,
      -(elevation(x, z + 0.1) - elevation(x, z - 0.1)) * 5,
    ).normalize();
    if (z > 8 || isDoor) normal.set(0, 1, 0);
    patch.quaternion.setFromUnitVectors(v(0, 0, 1), normal);
    patch.position.set(x, base, z);
    patch.scale.set(isDoor ? 2.35 : 1.21, isDoor ? 2.85 : 1.55, 1);
    world.add(patch);
  }
  return {
    world,
    dock: cabinDock,
    hut: cabinHut,
    ...extra,
    glowMaterial,
    poolMaterial,
  };
}
