import * as T from "three";

const brass = "#a48c67";
const panel = new T.PlaneGeometry(1, 1);
let shadow;

function contact(group, x, y, z, w, d, opacity) {
  if (!shadow) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const c = canvas.getContext("2d");
    const grad = c.createRadialGradient(32, 32, 4, 32, 32, 32);
    grad.addColorStop(0, "rgba(5,10,19,.85)");
    grad.addColorStop(0.57, "rgba(6,12,21,.49)");
    grad.addColorStop(1, "rgba(9,16,24,0)");
    c.fillStyle = grad;
    c.fillRect(0, 0, 64, 64);
    shadow = new T.CanvasTexture(canvas);
    shadow.colorSpace = T.SRGBColorSpace;
  }
  const mesh = new T.Mesh(
    panel,
    new T.MeshBasicMaterial({
      map: shadow,
      transparent: true,
      depthWrite: false,
      opacity,
    }),
  );
  mesh.position.set(x, y, z);
  mesh.scale.set(w, d, 1);
  mesh.rotation.x = -Math.PI / 2;
  group.add(mesh);
}

export function hangDrapes(group, p, x, y, z, ww, hh) {
  const fabric = new T.MeshLambertMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: T.DoubleSide,
  });
  p.beam(
    x + 0.145,
    y + hh * 0.56,
    z - ww * 0.59,
    x + 0.145,
    y + hh * 0.56,
    z + ww * 0.59,
    0.026,
    brass,
    "metal",
  );
  for (const side of [-1, 1]) {
    const anchor = z + side * (ww / 2 + 0.055);
    p.ball(
      x + 0.145,
      y + hh * 0.56,
      z + side * ww * 0.6,
      0.045,
      0.048,
      0.045,
      brass,
      0,
      0,
      0,
      "metal",
    );
    const pos = [],
      colors = [],
      indices = [],
      rows = 15,
      cols = 18;
    const ink = new T.Color();
    for (let iy = 0; iy <= rows; iy++) {
      const t = iy / rows;
      const pinch = Math.exp(-Math.pow((t - 0.57) / 0.21, 2));
      const gather = 0.22 - 0.105 * pinch + 0.04 * t;
      for (let ix = 0; ix <= cols; ix++) {
        const u = ix / cols;
        const pleat = Math.sin(u * Math.PI * 6.1 + 0.26 * t);
        pos.push(
          x + 0.129 + 0.026 * pleat + 0.028 * (1 - pinch),
          y +
            hh * 0.5 -
            t * (hh * 0.91) +
            0.012 * t * t * Math.sin(u * Math.PI * 5),
          anchor - side * (u - 0.16) * gather,
        );
        ink.set(ix === 2 || ix === 15 ? "#78818a" : "#536276");
        ink.multiplyScalar(0.81 + 0.24 * (pleat * 0.5 + 0.5));
        colors.push(ink.r, ink.g, ink.b);
        if (iy < rows && ix < cols) {
          const a = iy * (cols + 1) + ix,
            b = a + 1,
            c = a + cols + 1,
            d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const cloth = new T.Mesh(geo, fabric);
    cloth.castShadow = true;
    cloth.receiveShadow = true;
    group.add(cloth);
    p.beam(
      x + 0.163,
      y - 0.012,
      anchor + side * 0.025,
      x + 0.164,
      y - 0.005,
      anchor - side * 0.104,
      0.013,
      "#b19a73",
      "metal",
    );
    p.beam(
      x + 0.16,
      y,
      anchor - side * 0.09,
      x + 0.16,
      y - 0.079,
      anchor - side * 0.061,
      0.009,
      brass,
    );
    for (let i = 0; i < 4; i++) {
      p.cyl(
        x + 0.147,
        y + 0.474,
        anchor - side * (i * 0.054),
        0.021,
        0.05,
        0.021,
        brass,
        0,
        0,
        0,
        "metal",
      );
    }
  }
}

function studioBasket(group, p, w, d) {
  const x = -w * 0.35,
    z = d * 0.31,
    base = 0.343;
  contact(group, x, base + 0.004, z, 0.83, 0.69, 0.81);
  const sides = 16,
    bands = 8;
  function course(a, t, offset = 0) {
    const radius = 0.181 + 0.07 * t + offset;
    return [
      x + Math.cos(a) * radius * 1.14,
      base + 0.42 * t,
      z + Math.sin(a) * radius * 0.86,
    ];
  }
  p.cyl(x, base + 0.055, z, 0.4, 0.09, 0.31, "#6a4e39");
  for (let j = 0; j <= bands; j++) {
    const t = j / bands;
    for (let i = 0; i < sides; i++) {
      const a = (2 * Math.PI * i) / sides,
        b = (2 * Math.PI * (i + 1)) / sides;
      const thick = j === 0 || j === bands ? 0.023 : 0.017;
      p.beam(
        ...course(a, t, (i + j) % 2 ? 0.008 : 0),
        ...course(b, t, (i + j) % 2 ? 0 : 0.008),
        thick,
        ["#a88b65", "#ba9b70", "#97795a"][(j + (i % 2)) % 3],
      );
    }
  }
  for (let i = 0; i < sides; i++) {
    const a = (Math.PI * 2 * i) / sides;
    p.beam(
      ...course(a, 0.07, 0.003),
      ...course(a + 0.035, 0.94, 0.005),
      0.024,
      "#83684c",
    );
  }
  // A few prints stand loosely in the basket, with hollow rolled centres.
  for (const [dx, dz, height, tilt, shade] of [
    [-0.096, -0.062, 0.6, -0.12, "#d6cfb3"],
    [0.015, -0.071, 0.77, 0.11, "#c3b694"],
    [0.1, 0.014, 0.56, -0.18, "#e6ddc7"],
  ]) {
    const line = new T.Vector3(
      Math.sin(tilt),
      Math.cos(tilt),
      0.083,
    ).normalize();
    const bottom = new T.Vector3(x + dx, base + 0.08, z + dz);
    const axis = (length) => bottom.clone().addScaledVector(line, length);
    const a = axis(0),
      b = axis(height);
    p.beam(a.x, a.y, a.z, b.x, b.y, b.z, 0.091, shade);
    const inside = axis(height + 0.002);
    p.cyl(
      inside.x,
      inside.y,
      inside.z,
      0.057,
      0.006,
      0.057,
      "#655c52",
      0.083,
      0,
      -tilt,
    );
    const hollow = axis(height + 0.005);
    p.cyl(
      hollow.x,
      hollow.y,
      hollow.z,
      0.032,
      0.004,
      0.032,
      "#433e39",
      0.083,
      0,
      -tilt,
    );
    for (const offset of [0, -0.022]) {
      const band = axis(height * 0.48 + offset);
      p.cyl(
        band.x,
        band.y,
        band.z,
        0.094,
        0.012,
        0.094,
        "#a48961",
        0.083,
        0,
        -tilt,
      );
    }
  }
  // The scarf bends through the front rim and hangs under its own weight.
  const scarf = new T.BufferGeometry(),
    positions = [],
    colours = [],
    indices = [];
  const tint = new T.Color(),
    across = 6,
    down = 20;
  for (let i = 0; i <= down; i++) {
    const t = i / down;
    let zz, yy;
    if (t < 0.25) {
      const f = t / 0.25;
      zz = 0.055 + f * 0.18;
      yy = 0.438 + 0.018 * Math.sin(f * Math.PI);
    } else {
      const f = (t - 0.25) / 0.75;
      zz = 0.239 + 0.011 * Math.sin(f * 7) - f * 0.015;
      yy = 0.44 - f * 0.29;
    }
    for (let j = 0; j <= across; j++) {
      const u = j / across;
      positions.push(
        x - 0.115 + u * 0.18,
        base + yy + 0.008 * Math.sin(u * Math.PI * 3 + t * 3),
        z + zz + 0.014 * Math.sin(u * Math.PI * 3 + t),
      );
      tint.set(
        i === 13 || i === 17
          ? "#bcc1b2"
          : i === 15 || i === 18
            ? "#498083"
            : "#3c5b66",
      );
      tint.multiplyScalar(0.86 + 0.13 * Math.sin(u * 9));
      colours.push(tint.r, tint.g, tint.b);
      if (i < down && j < across) {
        const a = i * (across + 1) + j,
          b = a + 1,
          c = a + across + 1,
          e = c + 1;
        indices.push(a, b, e, a, e, c);
      }
    }
  }
  scarf.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  scarf.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  scarf.setIndex(indices);
  scarf.computeVertexNormals();
  const fabric = new T.Mesh(
    scarf,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  fabric.castShadow = true;
  fabric.receiveShadow = true;
  group.add(fabric);
}

function expeditionKit(group, p, w, d) {
  const x = -w * 0.32,
    z = d * 0.32,
    turn = -0.17;
  const cosine = Math.cos(turn),
    sine = Math.sin(turn);
  function point(dx, y, dz) {
    return [x + dx * cosine + dz * sine, y, z - dx * sine + dz * cosine];
  }
  function box(dx, y, dz, ww, h, dd, color, metal = false) {
    p.rounded(
      ...point(dx, y, dz),
      ww,
      h,
      dd,
      color,
      0,
      turn,
      0,
      metal ? "metal" : "matte",
    );
  }
  contact(group, x, 0.341, z, 0.99, 0.82, 0.85);
  // A hard-sided trunk for the wet return from the pass.
  box(0, 0.5, 0, 0.81, 0.3, 0.49, "#4e6065");
  box(0, 0.653, 0, 0.83, 0.081, 0.51, "#748081");
  box(0, 0.627, 0, 0.825, 0.025, 0.505, "#384955");
  for (const side of [-1, 1]) {
    box(side * 0.28, 0.552, 0.254, 0.063, 0.1, 0.024, "#ab9775", true);
    box(side * 0.28, 0.553, 0.27, 0.034, 0.049, 0.012, "#6b675c", true);
    box(side * 0.346, 0.493, 0.228, 0.057, 0.25, 0.048, "#64727a", true);
    box(side * 0.34, 0.692, -0.006, 0.044, 0.013, 0.455, "#a3a594", true);
  }
  box(0, 0.55, 0.261, 0.177, 0.026, 0.035, "#827665", true);
  // A buckled waxed-canvas pack rests on the near side of the trunk.
  box(0.085, 0.923, 0.039, 0.45, 0.46, 0.256, "#63705a");
  box(0.09, 1.105, 0.013, 0.464, 0.17, 0.278, "#7d8166");
  box(0.084, 0.98, 0.181, 0.405, 0.19, 0.051, "#72745b");
  for (const side of [-1, 1]) {
    box(0.087 + side * 0.126, 0.988, 0.216, 0.033, 0.232, 0.017, "#705447");
    box(
      0.087 + side * 0.126,
      0.967,
      0.228,
      0.046,
      0.045,
      0.012,
      "#c0a17a",
      true,
    );
    box(0.087 + side * 0.126, 0.968, 0.238, 0.023, 0.022, 0.005, "#685c4c");
    box(0.09 + side * 0.22, 0.88, 0.04, 0.086, 0.155, 0.145, "#77785d");
  }
  box(0.09, 0.812, 0.177, 0.257, 0.109, 0.087, "#565f50");
  // A rust wool blanket is tightly rolled and tied down on top.
  const cy = 1.177,
    cz = 0.05;
  const a = point(-0.193, cy, cz),
    b = point(0.348, cy, cz);
  p.beam(...a, ...b, 0.17, "#90685a");
  for (const pos of [-0.15, -0.046, 0.21, 0.3]) {
    const a = point(pos - 0.011, cy, cz),
      b = point(pos + 0.011, cy, cz);
    p.beam(
      ...a,
      ...b,
      pos === -0.046 || pos === 0.21 ? 0.179 : 0.175,
      pos === -0.046 || pos === 0.21 ? "#554b43" : "#b19b7c",
    );
  }
  // End of the roll is visible from the valley side.
  for (const [dist, diameter, tone] of [
    [0.35, 0.128, "#ad8770"],
    [0.353, 0.09, "#805f54"],
    [0.356, 0.048, "#a88370"],
  ]) {
    const a = point(dist, cy, cz),
      b = point(dist + 0.005, cy, cz);
    p.beam(...a, ...b, diameter, tone);
  }
}

export function dressStudio(group, p, dock, w, d) {
  contact(group, 0, 0.338, -0.16, 2.67, 1.18, 0.77);
  contact(group, -0.44, 0.853, -0.105, 0.65, 0.53, 0.88);
  contact(group, 0.36, 0.853, -0.18, 0.87, 0.53, 0.71);
  if (dock) {
    studioBasket(group, p, w, d);
    for (let i = 0; i < 3; i++) {
      const x = -1 + i * 0.11;
      p.cyl(
        x,
        0.949,
        -0.41,
        0.089,
        0.063,
        0.089,
        ["#9c7849", "#ba9159", "#777e81"][i],
      );
      p.box(x, 0.95, -0.363, 0.055, 0.03, 0.01, "#e0c795", 0, 0, 0.03);
      for (let j = 0; j < 3; j++)
        p.box(
          x - 0.018 + j * 0.014,
          0.95,
          -0.357,
          0.003,
          0.02,
          0.004,
          "#5c544d",
        );
    }
    const ribbon = "#984e3a";
    p.box(0.362, 0.916, -0.369, 0.032, 0.006, 0.067, ribbon, 0, -0.08);
    for (let i = 0; i < 4; i++)
      p.box(
        0.354,
        0.895 + i * 0.004,
        0.085,
        0.611,
        0.001,
        0.012,
        i % 2 ? "#ae9574" : "#c8b698",
      );
  } else {
    expeditionKit(group, p, w, d);
    for (let i = 0; i < 3; i++) {
      const x = -0.86 + i * 0.28;
      contact(group, x, 0.853, -0.42, 0.26, 0.27, 0.58);
      for (let j = 0; j < 16; j++) {
        const a = (j * Math.PI) / 8;
        p.box(
          x + Math.cos(a) * 0.093,
          1.0,
          -0.42 + Math.sin(a) * 0.093,
          0.009,
          0.034,
          0.009,
          j % 4 ? "#414f59" : "#9d9789",
          0,
          -a,
          0,
          "metal",
        );
      }
      p.cyl(x, 1.1, -0.42, 0.11, 0.009, 0.11, "#374759", 0, 0, 0, "metal");
      p.ball(
        x - 0.013,
        1.106,
        -0.425,
        0.043,
        0.005,
        0.021,
        "#a0a6ad",
        0,
        -0.29,
        0,
        "metal",
      );
    }
    const radioX = w * 0.39,
      back = -d / 2 + 0.245;
    for (let i = 0; i < 8; i++)
      p.box(
        radioX - 0.237 + i * 0.012,
        1.883,
        back + 0.26,
        0.005,
        0.104,
        0.012,
        "#4a555b",
      );
    for (let i = 0; i < 5; i++)
      p.box(
        radioX - 0.103 + i * 0.024,
        1.9,
        back + 0.293,
        0.004,
        0.019,
        0.003,
        "#516862",
      );
  }
}
