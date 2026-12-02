import * as T from "three";

// A removable slice of the valley, sharing the map's pine mesh and snow palette.
export function createSnowFooting(site, pine) {
  const group = new T.Group();
  group.position.set(site.x, site.y, site.z);
  const halfX = site.width / 2 + 0.56,
    halfZ = site.depth / 2 + 0.63;
  const contour = [
    [-0.94, -1],
    [-0.36, -1.045],
    [0.36, -1.02],
    [0.87, -0.99],
    [1, -0.75],
    [1.025, -0.13],
    [0.976, 0.49],
    [0.96, 0.79],
    [0.81, 0.96],
    [0.31, 1.025],
    [-0.29, 0.99],
    [-0.77, 0.95],
    [-0.97, 0.81],
    [-1.035, 0.38],
    [-1.01, -0.23],
    [-1, -0.79],
  ];
  const ring = (scale, h, uneven) =>
    contour.map(([x, z], i) => [
      x * halfX * scale,
      h + uneven * Math.sin(i * 1.83),
      z * halfZ * scale,
    ]);
  const upper = ring(0.96, 0.036, 0.035),
    lip = ring(1.015, -0.095, 0.042);
  const rock = ring(1, -0.25, 0.04),
    base = ring(0.94, -0.46, 0.027),
    inset = ring(0.76, 0.076, 0.018);
  const positions = [],
    colors = [];
  function triangle(a, b, c, tint) {
    const rgb = new T.Color(tint);
    for (const p of [a, b, c]) {
      positions.push(...p);
      colors.push(rgb.r, rgb.g, rgb.b);
    }
  }
  const crust = ["#c8d9ea", "#e2ebf1", "#d9e5f1", "#c0d4e6"];
  const shale = ["#475b70", "#52657d", "#465771", "#586a80"];
  for (let i = 0; i < contour.length; i++) {
    const j = (i + 1) % contour.length;
    triangle([0, 0.067, 0], inset[j], inset[i], crust[i % 4]);
    triangle(inset[i], upper[j], upper[i], crust[(i + 2) % 4]);
    triangle(inset[i], inset[j], upper[j], crust[(i + 1) % 4]);
    for (const [top, bottom, pal] of [
      [upper, lip, crust],
      [lip, rock, shale],
      [rock, base, shale],
    ]) {
      triangle(top[i], bottom[j], bottom[i], pal[(i + 1) % 4]);
      triangle(top[i], top[j], bottom[j], pal[i % 4]);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const surface = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  surface.receiveShadow = true;
  group.add(surface);

  const bark = new T.MeshLambertMaterial({ color: 0x534a42 });
  const trees = new T.MeshLambertMaterial({ vertexColors: true });
  const firLocations = [
    [-halfX * 0.94, -halfZ * 0.76, 1.55],
    [-halfX * 0.985, -halfZ * 0.45, 0.96],
    [halfX * 0.91, -halfZ * 0.83, 1.18],
    [-halfX * 0.85, halfZ * 0.77, 0.51],
  ];
  for (const [x, z, height] of firLocations) {
    const needles = new T.Mesh(pine, trees);
    needles.position.set(x, 0.06, z);
    needles.scale.setScalar(height);
    needles.rotation.y = x + z;
    needles.castShadow = true;
    group.add(needles);
    const trunk = new T.Mesh(
      new T.CylinderGeometry(0.048, 0.061, height * 0.29, 7),
      bark,
    );
    trunk.position.set(x, 0.045 + height * 0.14, z);
    group.add(trunk);
  }
  const stone = new T.IcosahedronGeometry(1, 0);
  const stoneMat = new T.MeshLambertMaterial({
    color: 0x9dabb5,
    flatShading: true,
  });
  const snowMat = new T.MeshLambertMaterial({
    color: 0xe1edf8,
    flatShading: true,
  });
  for (const [x, z, s] of [
    [-0.72, 0.92, 0.15],
    [-0.63, 0.98, 0.1],
    [0.74, 0.75, 0.13],
    [0.89, 0.63, 0.21],
    [0.99, -0.39, 0.17],
    [-0.97, 0.21, 0.16],
  ]) {
    const pebble = new T.Mesh(stone, stoneMat);
    pebble.position.set(x * halfX, 0.087, z * halfZ);
    pebble.scale.set(s, s * 0.69, s * 0.87);
    pebble.rotation.y = x * 6;
    group.add(pebble);
    const cap = new T.Mesh(stone, snowMat);
    cap.position.copy(pebble.position);
    cap.position.y += s * 0.43;
    cap.scale.set(s * 0.88, s * 0.42, s * 0.8);
    cap.rotation.y = pebble.rotation.y;
    group.add(cap);
  }
  return group;
}

// Painted at viewport proportions so the horizon and stars keep their shape.
export function paintRoomSky(aspect, mood) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = Math.round(Math.min(1600, Math.max(360, 960 / aspect)));
  const w = canvas.width,
    h = canvas.height,
    ctx = canvas.getContext("2d");
  const dawn = mood === "dawn",
    dusk = mood === "dusk";
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, dawn ? "#364965" : dusk ? "#262c4c" : "#0a172b");
  sky.addColorStop(0.57, dawn ? "#92a2af" : dusk ? "#59647c" : "#293c57");
  sky.addColorStop(1, dawn ? "#627a8b" : dusk ? "#334954" : "#16283c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const rand = (i) => {
    const v = Math.sin(i * 127.1 + 21) * 43758.54;
    return v - Math.floor(v);
  };
  if (!dawn)
    for (let i = 0; i < 155; i++) {
      const x = rand(i * 3) * w,
        y = rand(i * 3 + 1) * h * 0.68;
      ctx.fillStyle =
        "rgba(204,223,238," +
        (1 - y / h) * (0.11 + 0.45 * rand(i * 3 + 2)) +
        ")";
      ctx.beginPath();
      ctx.arc(x, y, 0.25 + 0.72 * rand(i + 34), 0, Math.PI * 2);
      ctx.fill();
    }
  function ridge(points, base, dip, color, faces) {
    const ridgePoints = points.map(([x, y]) => [x * w, (base - y * dip) * h]);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (const [x, y] of ridgePoints) ctx.lineTo(x, y);
    ctx.lineTo(w, h);
    ctx.fill();
    for (let i = 1; i < points.length - 1; i++) {
      if (points[i][1] <= points[i - 1][1] || points[i][1] <= points[i + 1][1])
        continue;
      const [x, y] = ridgePoints[i],
        [nextX, nextY] = ridgePoints[i + 1];
      ctx.fillStyle = faces;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nextX, nextY);
      ctx.lineTo(x + (nextX - x) * 0.16, nextY + h * 0.052);
      ctx.lineTo(x + (nextX - x) * 0.21, y + (nextY - y) * 0.44);
      ctx.fill();
    }
  }
  const distant = [
    [0, 0.41],
    [0.047, 0.55],
    [0.077, 0.47],
    [0.12, 0.79],
    [0.15, 0.68],
    [0.19, 0.95],
    [0.23, 0.66],
    [0.26, 0.72],
    [0.32, 0.44],
    [0.39, 0.54],
    [0.45, 0.32],
    [0.52, 0.57],
    [0.57, 0.41],
    [0.64, 0.61],
    [0.7, 0.39],
    [0.76, 0.66],
    [0.81, 0.73],
    [0.84, 0.64],
    [0.89, 0.96],
    [0.93, 0.68],
    [0.97, 0.78],
    [1, 0.6],
  ];
  ridge(
    distant,
    0.92,
    0.33,
    dawn ? "#596f83" : dusk ? "#39485c" : "#24354b",
    dawn ? "#76899a" : dusk ? "#526177" : "#34465d",
  );
  ridge(
    [
      [0, 0.65],
      [0.09, 0.56],
      [0.16, 0.62],
      [0.23, 0.42],
      [0.31, 0.34],
      [0.38, 0.21],
      [0.47, 0.32],
      [0.53, 0.36],
      [0.62, 0.24],
      [0.7, 0.39],
      [0.77, 0.47],
      [0.86, 0.54],
      [0.9, 0.5],
      [1, 0.72],
    ],
    1,
    0.25,
    dawn ? "#50687b" : dusk ? "#304052" : "#1a2b40",
    "rgba(130,156,170,.055)",
  );
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
