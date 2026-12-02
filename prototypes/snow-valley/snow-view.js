// A small alpine panorama painted onto the back pane of each miniature window.
// Mountain faces have shared edges, like the triangles on the valley model.
export function drawSnowView(ctx, width, height, lakeside = true) {
  let seed = lakeside ? 71465 : 87191;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function face(points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [i, [x, y]] of points.entries()) {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.save();
  ctx.scale(width / 800, height / 440);
  ctx.beginPath();
  ctx.rect(0, 0, 800, 440);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, 310);
  sky.addColorStop(0, "#101c36");
  sky.addColorStop(0.48, "#334968");
  sky.addColorStop(0.82, "#657993");
  sky.addColorStop(1, "#9c9ba4");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 800, 440);
  for (let i = 0; i < 115; i++) {
    const x = random() * 800,
      y = random() * 191;
    const value = random();
    ctx.fillStyle = "rgba(215,230,246," + (0.16 + 0.6 * value) + ")";
    ctx.fillRect(x, y, value > 0.92 ? 1.8 : 0.9, value > 0.92 ? 1.7 : 0.9);
  }
  const moonX = lakeside ? 632 : 210,
    moonY = lakeside ? 68 : 59;
  const halo = ctx.createRadialGradient(moonX, moonY, 1, moonX, moonY, 40);
  halo.addColorStop(0, "rgba(230,224,202,.30)");
  halo.addColorStop(1, "rgba(190,208,231,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 40, moonY - 40, 80, 80);
  ctx.beginPath();
  ctx.arc(moonX, moonY, 5.8, 0, Math.PI * 2);
  ctx.fillStyle = "#e4e1d4";
  ctx.fill();
  function massif(profile, base, light, dark) {
    const crest = [];
    for (let i = 0; i < profile.length - 1; i++) {
      const a = profile[i],
        b = profile[i + 1];
      crest.push(a);
      const sections = Math.max(1, Math.round((b[0] - a[0]) / 24));
      for (let j = 1; j < sections; j++) {
        const t = j / sections;
        crest.push([
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t + random() * 11 - 5,
        ]);
      }
    }
    crest.push(profile[profile.length - 1]);
    const rows = [crest];
    for (let j = 1; j <= 4; j++) {
      rows.push(
        crest.map(([x, y]) => [
          x + random() * 20 - 10 + j * 4,
          y + (base - y) * (j / 4) + random() * 7,
        ]),
      );
    }
    for (let i = 0; i < crest.length - 1; i++) {
      const side =
        (crest[i + 1][1] - crest[i][1]) /
        Math.max(1, crest[i + 1][0] - crest[i][0]);
      for (let j = 0; j < 4; j++) {
        const a = rows[j][i],
          b = rows[j][i + 1],
          c = rows[j + 1][i],
          d = rows[j + 1][i + 1];
        const palette = side < 0.13 ? light : dark;
        const tone = () =>
          palette[
            Math.min(
              palette.length - 1,
              Math.floor(random() * 2) + Math.floor(j * 0.65),
            )
          ];
        face([a, b, c], tone());
        face([b, d, c], tone());
      }
    }
  }
  massif(
    [
      [-50, 167],
      [22, 141],
      [65, 158],
      [134, 103],
      [170, 114],
      [224, 84],
      [259, 115],
      [292, 88],
      [326, 110],
      [378, 65],
      [411, 83],
      [464, 128],
      [504, 98],
      [561, 134],
      [610, 104],
      [661, 131],
      [724, 90],
      [756, 106],
      [848, 60],
    ],
    278,
    ["#899bb2", "#a0aec0", "#8193ad", "#7a8ca6"],
    ["#667f9f", "#7189a7", "#647d99", "#5b748f"],
  );
  const peak = lakeside ? 400 : 500;
  massif(
    [
      [-42, 222],
      [46, 156],
      [84, 178],
      [163, 101],
      [198, 145],
      [225, 151],
      [270, 181],
      [peak - 76, 150],
      [peak - 40, 92],
      [peak - 20, 104],
      [peak, 62],
      [peak + 18, 86],
      [peak + 36, 94],
      [peak + 78, 158],
      [peak + 132, 202],
      [peak + 166, 170],
      [peak + 189, 143],
      [peak + 218, 165],
      [743, 119],
      [818, 165],
    ],
    320,
    ["#c3cddd", "#b2c2d3", "#8dabc2", "#788fa7"],
    ["#596f8c", "#687f9c", "#4e6988", "#56738d"],
  );
  function fir(x, y, height, near) {
    const spread = height * (0.16 + random() * 0.05),
      trunk = near ? "#232e3d" : "#3d5269";
    ctx.fillStyle = trunk;
    ctx.fillRect(x - 0.6, y - height * 0.45, 1.6, height * 0.45);
    for (let tier = 0; tier < 5; tier++) {
      const t = tier / 5,
        broad = spread * (0.27 + t);
      const mid = y - height * (0.94 - 0.73 * t),
        tip = mid - height * 0.21,
        bot = mid + height * 0.17;
      face(
        [
          [x + 0.7, tip],
          [x - broad, bot - 1],
          [x + 1.2, bot - height * 0.045],
          [x + broad * 0.92, bot + 1],
        ],
        trunk,
      );
      face(
        [
          [x + 0.65, tip],
          [x - broad, bot - 1],
          [x - 1, bot - height * 0.1],
          [x + 1, mid + 2],
        ],
        near ? "#8896a9" : "#8196ab",
      );
      face(
        [
          [x + 0.65, tip],
          [x + 1.1, mid + 2],
          [x + broad * 0.91, bot - 1],
        ],
        near ? "#405367" : "#617a93",
      );
    }
  }
  const shoreY = (x) =>
    294 + 13 * Math.sin(x * 0.009 + 1.1) + 11 * Math.sin(x * 0.019);
  const shore = [];
  for (let x = -20; x <= 830; x += 14) shore.push([x, shoreY(x)]);
  face([...shore, [830, 440], [-20, 440]], "#6e879e");
  for (let i = 0; i < 179; i++) {
    const x = random() * 820 - 10;
    fir(x, shoreY(x) + random() * 5, 8 + random() * 32, false);
  }
  if (lakeside) {
    const water = ctx.createLinearGradient(0, 315, 0, 440);
    water.addColorStop(0, "#566e86");
    water.addColorStop(0.32, "#364d64");
    water.addColorStop(1, "#26394f");
    ctx.fillStyle = water;
    ctx.fillRect(0, 317, 800, 123);
    for (let i = 0; i < 355; i++) {
      const x = random() * 800,
        y = 319 + random() * 119;
      ctx.fillStyle = i % 5 ? "rgba(147,171,192,.22)" : "rgba(36,60,80,.62)";
      ctx.fillRect(x, y, 2 + random() * 21, 0.65 + random() * 0.9);
    }
    const houses = [
      [445, 309, 1.08],
      [474, 309, 0.72],
      [514, 308, 0.86],
      [559, 312, 0.6],
    ];
    for (const [x, y, s] of houses) {
      const sx = (n) => x + n * s,
        sy = (n) => y + n * s;
      face(
        [
          [sx(0), sy(-10)],
          [sx(17), sy(-10)],
          [sx(17), sy(0)],
          [sx(0), sy(-1)],
        ],
        "#30394a",
      );
      face(
        [
          [sx(-3), sy(-10)],
          [sx(3), sy(-17)],
          [sx(20), sy(-14)],
          [sx(17), sy(-8)],
        ],
        "#b2bdc9",
      );
      ctx.fillStyle = "#efb67d";
      ctx.fillRect(sx(1), sy(-7), 3 * s, 4 * s);
      ctx.fillRect(sx(10), sy(-7), 3 * s, 3 * s);
      for (let j = 0; j < 11; j++) {
        ctx.fillStyle = "rgba(238,178,125," + (0.32 - j * 0.018) + ")";
        ctx.fillRect(x + random() * 9 - 2, 322 + j * 2.7, 3 + random() * 9, 1);
      }
    }
  } else {
    face(
      [
        [0, 347],
        [119, 303],
        [238, 317],
        [360, 313],
        [470, 287],
        [637, 281],
        [800, 247],
        [800, 440],
        [0, 440],
      ],
      "#94a8b8",
    );
    face(
      [
        [0, 333],
        [130, 291],
        [237, 311],
        [351, 304],
        [437, 283],
        [522, 279],
        [603, 263],
        [734, 260],
        [800, 236],
        [800, 259],
        [634, 283],
        [476, 299],
        [330, 330],
        [155, 313],
        [0, 352],
      ],
      "#b5c0cd",
    );
    for (let i = 0; i < 65; i++) {
      const x = random() * 830 - 15;
      fir(x, 334 - 0.09 * x + 26 * random(), 8 + 20 * random(), false);
    }
  }
  // A pair of nearby banks frames the distant valley, leaving the sightline open.
  face(
    [
      [-20, 349],
      [61, 375],
      [112, 382],
      [164, 402],
      [214, 416],
      [244, 440],
      [-20, 440],
    ],
    "#a3b0c1",
  );
  face(
    [
      [585, 440],
      [659, 413],
      [712, 372],
      [781, 348],
      [822, 323],
      [822, 440],
    ],
    "#899daf",
  );
  for (let i = 0; i < 50; i++) {
    const left = i < 25;
    const x = left ? random() * 177 - 12 : 663 + random() * 146;
    const y = left
      ? 368 + x * 0.42 + random() * 27
      : 432 - (x - 655) * 0.52 + random() * 22;
    fir(x, y, 13 + random() * 52, true);
  }
  ctx.restore();
}
