import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { buildModel, coniferGeometry, DOCK, HUT } from "./model.js";
import { createSnowFooting, paintRoomSky } from "./snow-footing.js";
import { roomView } from "./room-views.js";
import { createRoomAtmosphere } from "./room-atmosphere.js";

const vector = (x, y, z) => new T.Vector3(x, y, z);
const ease = (t) => t * t * (3 - 2 * t);
export const moods = {
  night: {
    name: "雪夜暖灯",
    sky: "#20314e",
    floor: "#070f20",
    haze: 0x34496c,
    skyLight: 0x9cb7e8,
    ground: 0x7187a4,
    ambient: 0.71,
    key: 0xaeccff,
    strength: 1.3,
    position: [-15, 22, -5],
    warm: 1.34,
    flakes: 0.75,
  },
  dusk: {
    name: "蓝调暮色",
    sky: "#645779",
    floor: "#17253e",
    haze: 0x9484a0,
    skyLight: 0xd7dcff,
    ground: 0x969bbe,
    ambient: 1.74,
    key: 0xffccb6,
    strength: 2.65,
    position: [-17, 12, -9],
    warm: 0.82,
    flakes: 0.23,
  },
  dawn: {
    name: "冬日晨光",
    sky: "#aac3cf",
    floor: "#456379",
    haze: 0xc9d8df,
    skyLight: 0xe3efff,
    ground: 0xa8b3b7,
    ambient: 1.95,
    key: 0xffe0a9,
    strength: 3.2,
    position: [-13, 17, 7],
    warm: 0.34,
    flakes: 0.08,
  },
};

export function createScene(
  root,
  { locate, enter, onReady, onLost, onObject, onHover, onMarkers, assets },
) {
  const canvas = root.querySelector(".valley-canvas"),
    stage = root.querySelector(".scene-wrap");
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.55));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.07, 180);
  const model = buildModel(assets, () => {
    dirty = true;
    schedule();
  });
  scene.add(model.world);
  const updateDockSteam = createRoomAtmosphere(model.dock.group);
  const footings = {};
  let sharedPine,
    skyTexture,
    skySignature = "";
  const hemi = new T.HemisphereLight(),
    key = new T.DirectionalLight();
  scene.add(hemi, key);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -19,
    right: 19,
    top: 18,
    bottom: -18,
    near: 0.5,
    far: 75,
  });
  key.shadow.bias = -0.00055;
  key.shadow.normalBias = 0.035;
  const lightRim = new T.DirectionalLight(0x9baee5, 0.34);
  lightRim.position.set(8, 6, 10);
  scene.add(lightRim);

  const baseShader = Reflector.ReflectorShader;
  const mirrorShader = {
    name: "AlpineLake",
    uniforms: { ...baseShader.uniforms, clock: { value: 0 } },
    vertexShader: baseShader.vertexShader
      .replace("varying vec4 vUv;", "varying vec4 vUv; varying vec2 lake;")
      .replace(
        "vUv = textureMatrix",
        "lake = position.xy; vUv = textureMatrix",
      ),
    fragmentShader: baseShader.fragmentShader
      .replace(
        "varying vec4 vUv;",
        "varying vec4 vUv; varying vec2 lake; uniform float clock;",
      )
      .replace(
        "vec4 base = texture2DProj( tDiffuse, vUv );",
        `
      vec2 uv = vUv.xy / vUv.w;
      float wave = sin(lake.y * 13.0 + lake.x * 1.2 + clock * 1.9) * .49 + sin(lake.y * 23.0 - lake.x * 1.7 - clock) * .31;
      vec4 base = texture2D(tDiffuse, uv + vec2(wave * .0023, wave * .009));
    `,
      )
      .replace(
        "vec4( blendOverlay( base.rgb, color ), 1.0 )",
        "vec4(mix(vec3(.019,.066,.094), base.rgb * vec3(.78,.88,.95), .66) + .006 * wave, 1.0)",
      ),
  };
  const water = new Reflector(new T.PlaneGeometry(27.98, 20.98), {
    textureWidth: 384,
    textureHeight: 384,
    clipBias: 0.006,
    shader: mirrorShader,
    multisample: 0,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.11;
  scene.add(water);
  const snowCount = 460,
    flakes = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    flakes[i * 3] = Math.sin(i * 98.17 + 4.9) * 15;
    flakes[i * 3 + 1] = (i * 47.239) % 16;
    flakes[i * 3 + 2] = Math.cos(i * 162.63 + 0.3) * 11;
  }
  const snowGeometry = new T.BufferGeometry();
  snowGeometry.setAttribute("position", new T.BufferAttribute(flakes, 3));
  const snowUniform = {
    time: { value: 0 },
    opacity: { value: 0.72 },
    resolution: { value: 520 },
  };
  const snowMaterial = new T.ShaderMaterial({
    uniforms: snowUniform,
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float time; uniform float resolution; varying float alpha;
    void main(){vec3 p=position; p.y=mod(position.y-time*(.58+fract(position.x)*.36),16.0);p.x+=.32*sin(time*.6+p.z+p.y*.33);
    vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((.05+fract(position.z)*.035)*resolution/max(1.,-mv.z),1.,3.7);alpha=.26+fract(position.z)*.55;}`,
    fragmentShader: `uniform float opacity; varying float alpha;
    void main(){float d=length(gl_PointCoord-vec2(.5))*2.;gl_FragColor=vec4(.84,.92,1.,alpha*opacity*(1.-smoothstep(.18,1.,d)));}`,
  });
  const falling = new T.Points(snowGeometry, snowMaterial);
  falling.frustumCulled = false;
  scene.add(falling);

  const hitMaterial = new T.MeshBasicMaterial({ visible: false });
  const targets = [];
  for (const [name, s] of [
    ["dock", DOCK],
    ["hut", HUT],
  ]) {
    const m = new T.Mesh(
      new T.BoxGeometry(s.width + 0.4, 3.45, s.depth + 0.4),
      hitMaterial,
    );
    m.position.set(s.x, s.y + 1.75, s.z);
    m.userData.place = name;
    targets.push(m);
    scene.add(m);
  }
  const botHit = new T.Mesh(new T.SphereGeometry(0.76, 8, 6), hitMaterial);
  botHit.position.copy(model.robotPoint).y -= 0.32;
  botHit.userData.place = "robot";
  targets.push(botHit);
  scene.add(botHit);
  const indoorHits = { dock: [], hut: [] };
  function interactive(key, feature, x, y, z, w, h, d) {
    const room = key === "dock" ? DOCK : HUT;
    const hit = new T.Mesh(new T.BoxGeometry(w, h, d), hitMaterial);
    hit.position.set(room.x + x, room.y + y, room.z + z);
    hit.userData.feature = feature;
    scene.add(hit);
    indoorHits[key].push(hit);
  }
  interactive(
    "dock",
    "learn",
    0,
    1.4,
    -DOCK.depth / 2 + 0.21,
    DOCK.width * 0.5,
    1.14,
    0.06,
  );
  interactive("dock", "simulator", -0.44, 0.99, -0.16, 0.5, 0.45, 0.45);
  interactive(
    "hut",
    "portrait",
    0,
    1.4,
    -HUT.depth / 2 + 0.21,
    HUT.width * 0.49,
    1.14,
    0.06,
  );
  interactive("hut", "guide", 0.69, 1.38, -0.12, 0.65, 0.95, 0.52);
  interactive("hut", "gear", -0.6, 0.99, -0.37, 0.95, 0.42, 0.36);
  interactive("dock", "journal", 0.35, 0.903, -0.13, 0.74, 0.13, 0.46);
  interactive(
    "dock",
    "styles",
    1.85,
    1.48,
    -DOCK.depth / 2 + 0.29,
    0.94,
    0.72,
    0.13,
  );
  interactive("hut", "photos", -1.45, 1.18, -0.47, 0.86, 0.52, 0.15);
  const lampState = { dock: true, hut: true };
  let lightMood = "night";
  for (const place of ["dock", "hut"]) {
    const position = model[place].light.position;
    interactive(place, "lamp", position.x, 2.15, -0.19, 0.58, 0.29, 0.58);
  }
  const windowFill = new T.PointLight(0xc1deed, 0, 5.2, 1.6);
  const workLight = new T.SpotLight(0xffc781, 0, 6, 0.95, 0.85, 1.4);
  workLight.castShadow = true;
  workLight.shadow.mapSize.set(512, 512);
  workLight.shadow.bias = -0.001;
  workLight.shadow.normalBias = 0.012;
  scene.add(windowFill, workLight, workLight.target, key.target);
  let preset = "wide",
    yawOffset = 0,
    pitchOffset = 0;
  let cameraTween = null,
    boardReturn = null,
    greetingStart = -10;
  const ray = new T.Raycaster(),
    mouse = new T.Vector2(),
    temp = new T.Vector3();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const state = { yaw: 0.34, pitch: 0.46, dist: 38, focus: vector(0, 2.0, 0) };
  let width = 1,
    height = 1,
    mode = "map",
    room = "",
    saved = null,
    transition = null,
    time = 0,
    last = 0,
    frame = 0;
  let active = true,
    inViewport = true,
    dirty = true,
    loss = false;
  const original = () =>
    Math.max(
      41.85,
      (width < 500 ? 14.65 : 17.25) /
        (Math.tan(Math.PI / 10) * (width / height)),
    );
  function applyOrbit() {
    const h = Math.cos(state.pitch) * state.dist;
    camera.position.set(
      state.focus.x + Math.sin(state.yaw) * h,
      state.focus.y + Math.sin(state.pitch) * state.dist,
      state.focus.z + Math.cos(state.yaw) * h,
    );
    camera.lookAt(state.focus);
    camera.updateMatrixWorld();
    dirty = true;
  }
  function changeFov(fov) {
    if (Math.abs(camera.fov - fov) > 0.001) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }
  function project(p) {
    temp.copy(p).project(camera);
    return {
      x: (temp.x + 1) * 0.5,
      y: (1 - temp.y) * 0.5,
      visible: temp.z > -1 && temp.z < 1,
    };
  }
  function refreshTags() {
    if (mode === "room") {
      const points = {};
      for (const hit of indoorHits[room])
        points[hit.userData.feature] = project(hit.position);
      onMarkers?.(points);
      return;
    }
    locate({
      dock: project(model.dock.label),
      hut: project(model.hut.label),
      robot: project(model.robotPoint),
    });
  }
  function refreshSky() {
    const signature = lightMood + "-" + width + "-" + height;
    if (signature !== skySignature) {
      skyTexture?.dispose();
      skyTexture = paintRoomSky(width / height, lightMood);
      skySignature = signature;
    }
    scene.background = skyTexture;
  }
  function revealRoom() {
    const cabin = model[room];
    if (cabin.group.parent === scene) return;
    if (!footings[room]) {
      sharedPine ??= coniferGeometry();
      footings[room] = createSnowFooting(
        room === "dock" ? DOCK : HUT,
        sharedPine,
      );
      scene.add(footings[room]);
    }
    cabin.setInteriorView(true);
    scene.add(cabin.group);
    footings[room].visible = true;
    model.world.visible = false;
    falling.visible = false;
    water.visible = false;
    refreshSky();
    renderer.shadowMap.needsUpdate = true;
  }
  function remember() {
    if (!saved)
      saved = {
        yaw: state.yaw,
        pitch: state.pitch,
        dist: state.dist,
        focus: state.focus.clone(),
        fit: original(),
      };
  }
  function updateLights() {
    const m = moods[lightMood];
    for (const place of ["dock", "hut"]) {
      const cabin = model[place];
      const lit = lampState[place];
      const inside = mode === "room" && room === place;
      cabin.light.color.set(inside ? 0xffcc91 : 0xffba74);
      cabin.light.intensity = lit
        ? (inside
            ? place === "dock"
              ? 1.3
              : 1.55
            : place === "dock"
              ? 12.4
              : 10.8) * m.warm
        : 0;
      cabin.lampFace?.color.set(lit ? 0xffe3a1 : 0x655e50);
      cabin.windowMaterial.color.set(
        lightMood === "night"
          ? 0xb4c9eb
          : lightMood === "dusk"
            ? 0xefdaea
            : 0xfff1d9,
      );
    }
    if (mode === "room") {
      const site = room === "dock" ? DOCK : HUT;
      const pos = model[room].light.position;
      refreshSky();
      key.position.set(site.x - 3.5, site.y + 6.2, site.z - 4.6);
      key.target.position.set(site.x, site.y, site.z);
      Object.assign(key.shadow.camera, {
        left: -5,
        right: 5,
        top: 5,
        bottom: -5,
        far: 25,
      });
      key.shadow.camera.updateProjectionMatrix();
      key.color.set(lightMood === "dawn" ? 0xffe3c1 : 0x9abbf8);
      key.intensity = lightMood === "night" ? 1.16 : 1.74;
      hemi.color.set(lightMood === "dawn" ? 0xe3e8f5 : 0xa6bde1);
      hemi.groundColor.set(0x536580);
      hemi.intensity = lightMood === "night" ? 1.05 : 1.42;
      workLight.position.set(site.x + pos.x, site.y + 2.04, site.z - 0.19);
      workLight.target.position.set(
        site.x + 0.04,
        site.y + 0.72,
        site.z - 0.25,
      );
      workLight.intensity = lampState[room] ? 10.5 : 0;
      windowFill.position.set(
        site.x - site.width * 0.5 + 0.25,
        site.y + 1.5,
        site.z - 0.05,
      );
      windowFill.intensity =
        lightMood === "dawn" ? 3.9 : lightMood === "dusk" ? 3 : 2.3;
    } else {
      windowFill.intensity = 0;
      workLight.intensity = 0;
      hemi.color.set(m.skyLight);
      hemi.groundColor.set(m.ground);
      hemi.intensity = m.ambient;
      key.color.set(m.key);
      key.intensity = m.strength;
      key.position.fromArray(m.position);
      key.target.position.set(0, 0, 0);
      Object.assign(key.shadow.camera, {
        left: -19,
        right: 19,
        top: 18,
        bottom: -18,
        far: 75,
      });
      key.shadow.camera.updateProjectionMatrix();
    }
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
  }
  function toggleLamp() {
    if (mode !== "room") return false;
    lampState[room] = !lampState[room];
    updateLights();
    schedule();
    return lampState[room];
  }
  function flyTo(eye, direction, fov, animate = true, onFinish) {
    const from = camera.position.clone(),
      rotation = camera.quaternion.clone(),
      fromFov = camera.fov;
    const start = performance.now();
    function tick(now) {
      const t =
          animate && !reduced.matches ? Math.min(1, (now - start) / 430) : 1,
        u = ease(t);
      camera.position.lerpVectors(from, eye, u);
      camera.quaternion.slerpQuaternions(rotation, direction, u);
      changeFov(T.MathUtils.lerp(fromFov, fov, u));
      camera.updateMatrixWorld();
      dirty = true;
      if (t === 1) {
        cameraTween = null;
        onFinish?.();
      }
    }
    cameraTween = tick;
    tick(start);
    schedule();
  }
  function setPose(pose, animate, onFinish) {
    const goal = camera.clone();
    goal.position.copy(pose.eye);
    goal.lookAt(pose.target);
    flyTo(pose.eye, goal.quaternion, pose.fov, animate, onFinish);
  }
  function lookAtPreset(name, animate = true) {
    if (mode !== "room" || boardReturn) return;
    onHover("");
    preset = name;
    yawOffset = 0;
    pitchOffset = 0;
    setPose(
      roomView(room === "dock" ? DOCK : HUT, name, width / height),
      animate,
    );
  }
  function approachBoard(onArrive) {
    if (room !== "dock" || mode !== "room" || boardReturn) return;
    boardReturn = {
      eye: camera.position.clone(),
      facing: camera.quaternion.clone(),
      fov: camera.fov,
      aspect: width / height,
    };
    const board = indoorHits.dock.find(
      (hit) => hit.userData.feature === "learn",
    ).position;
    const eye = board
      .clone()
      .add(vector(0.04, 0.1, Math.max(2.1, 3.2 / (width / height))));
    setPose({ eye, target: board, fov: 41 }, true, onArrive);
  }
  function returnFromBoard() {
    if (!boardReturn) return;
    const previous = boardReturn;
    boardReturn = null;
    if (Math.abs(previous.aspect - width / height) > 0.02) {
      lookAtPreset(preset);
      return;
    }
    flyTo(previous.eye, previous.facing, previous.fov);
  }
  function greetGuide() {
    if (mode === "room" && room === "hut") greetingStart = time;
  }
  function clearRoom() {
    if (room) {
      const cabin = model[room];
      cabin.setInteriorView(false);
      if (cabin.group.parent !== model.world) model.world.add(cabin.group);
      if (footings[room]) footings[room].visible = false;
    }
    model.world.visible = true;
    scene.background = null;
    onMarkers?.({});
    windowFill.intensity = 0;
    falling.visible = true;
    water.visible = true;
    cameraTween = null;
    boardReturn = null;
    onHover("");
  }
  function closeDoor() {
    clearRoom();
    for (const s of [model.dock, model.hut]) s.hinge.rotation.y = 0;
    renderer.shadowMap.needsUpdate = true;
  }
  function reset() {
    transition = null;
    saved = null;
    closeDoor();
    room = "";
    mode = "map";
    updateLights();
    state.yaw = 0.34;
    state.pitch = 0.46;
    state.dist = original();
    state.focus.set(0, 2, 0);
    changeFov(36);
    applyOrbit();
    refreshTags();
    schedule();
  }
  function back() {
    transition = null;
    closeDoor();
    room = "";
    mode = "map";
    updateLights();
    changeFov(36);
    if (saved) {
      state.yaw = saved.yaw;
      state.pitch = saved.pitch;
      state.dist = (saved.dist * original()) / saved.fit;
      state.focus.copy(saved.focus);
      saved = null;
      applyOrbit();
      refreshTags();
    } else reset();
    schedule();
  }
  function arrive(key, instant = false) {
    if (transition || mode === "room") return;
    remember();
    const site = key === "dock" ? DOCK : HUT,
      cabin = key === "dock" ? model.dock : model.hut;
    const from = camera.position.clone(),
      look = camera
        .getWorldDirection(new T.Vector3())
        .multiplyScalar(from.distanceTo(state.focus))
        .add(from),
      fromFov = camera.fov;
    const door = cabin.door,
      porch = door.clone().add(vector(0.7, 0.63, 4.15));
    const {
      eye: end,
      target: endFocus,
      fov: insideFov,
    } = roomView(site, "wide", width / height);
    preset = "wide";
    yawOffset = 0;
    pitchOffset = 0;
    room = key;
    mode = "entering";
    const at = performance.now(),
      duration = instant || reduced.matches ? 0 : 1040;
    function step(now) {
      const t = duration ? Math.min(1, (now - at) / duration) : 1;
      cabin.hinge.rotation.y =
        -1.65 * ease(T.MathUtils.clamp((t - 0.19) / 0.57, 0, 1));
      if (t >= 0.65) revealRoom();
      if (t < 0.56) {
        const u = ease(t / 0.56);
        camera.position.lerpVectors(from, porch, u);
        camera.lookAt(temp.lerpVectors(look, door, u));
        changeFov(T.MathUtils.lerp(fromFov, 45, u));
      } else {
        const u = ease((t - 0.56) / 0.44);
        camera.position.lerpVectors(porch, end, u);
        camera.lookAt(temp.lerpVectors(door, endFocus, u));
        changeFov(T.MathUtils.lerp(45, insideFov, u));
      }
      camera.updateMatrixWorld();
      dirty = true;
      if (t >= 1) {
        transition = null;
        mode = "room";
        falling.visible = false;
        water.visible = false;
        renderer.shadowMap.needsUpdate = true;
        updateLights();
        onReady(key);
      }
    }
    transition = step;
    step(at);
    schedule();
  }
  function photo() {
    if (mode === "room") {
      closeDoor();
      room = "";
    } else remember();
    transition = null;
    mode = "photo";
    updateLights();
    changeFov(40);
    state.focus.set(-3.93, 1.02, 3.72);
    state.yaw = 0.2;
    state.pitch = 0.27;
    state.dist = Math.max(11.5, 10 / (width / height));
    applyOrbit();
    schedule();
  }
  function setMood(k) {
    const p = moods[k];
    hemi.color.set(p.skyLight);
    hemi.groundColor.set(p.ground);
    hemi.intensity = p.ambient;
    key.color.set(p.key);
    key.intensity = p.strength;
    key.position.fromArray(p.position);
    scene.fog = new T.FogExp2(p.haze, 0.0068);
    renderer.setClearColor(p.sky, 0);
    snowUniform.opacity.value = p.flakes;
    model.glowMaterial.opacity = p.warm;
    model.poolMaterial.opacity = p.warm * 0.46;
    lightMood = k;
    updateLights();
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
    schedule();
  }
  function move(dx, dy) {
    if (mode === "room") {
      if (boardReturn) return;
      cameraTween = null;
      const site = room === "dock" ? DOCK : HUT,
        pose = roomView(site, preset, width / height);
      yawOffset = T.MathUtils.clamp(yawOffset + dx * 0.004, -0.49, 0.49);
      pitchOffset = T.MathUtils.clamp(pitchOffset + dy * 0.003, -0.27, 0.26);
      camera.position.copy(pose.eye);
      camera.lookAt(pose.target);
      camera.rotateY(yawOffset);
      camera.rotateX(pitchOffset);
      camera.updateMatrixWorld();
      dirty = true;
      schedule();
      return;
    }
    if (mode === "photo") {
      const scale =
        (state.dist * 2 * Math.tan((camera.fov * Math.PI) / 360)) / height;
      const right = vector(1, 0, 0).applyQuaternion(camera.quaternion),
        up = vector(0, 1, 0).applyQuaternion(camera.quaternion);
      state.focus
        .addScaledVector(right, -dx * scale)
        .addScaledVector(up, dy * scale);
      state.focus.clamp(vector(-19, -6, -11), vector(17, 14, 17));
    } else if (mode === "map") {
      state.yaw -= dx * 0.0085;
      state.pitch = T.MathUtils.clamp(state.pitch + dy * 0.0048, 0.19, 1.02);
    } else return;
    applyOrbit();
    refreshTags();
    schedule();
  }
  function zoom(factor) {
    if (mode !== "map" && mode !== "photo") return;
    state.dist = T.MathUtils.clamp(
      state.dist * factor,
      mode === "photo" ? 5.6 : 9,
      original() * 1.38,
    );
    applyOrbit();
    refreshTags();
    schedule();
  }
  function sample() {
    renderer.render(scene, camera);
    const picture = document.createElement("canvas");
    const ratio = Math.min(1, 1040 / canvas.width);
    picture.width = Math.round(canvas.width * ratio);
    picture.height = Math.round(canvas.height * ratio);
    const ctx = picture.getContext("2d"),
      w = picture.width,
      h = picture.height;
    const backdrop = ctx.createRadialGradient(
      w / 2,
      h * 0.54,
      0,
      w / 2,
      h * 0.54,
      Math.max(w, h) * 0.72,
    );
    backdrop.addColorStop(0, root.style.getPropertyValue("--sky") || "#18294a");
    backdrop.addColorStop(
      1,
      root.style.getPropertyValue("--floor") || "#071222",
    );
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(canvas, 0, 0, w, h);
    return {
      image: picture.toDataURL("image/jpeg", 0.86),
      point: project(model.dock.window),
    };
  }
  function resize() {
    const bounds = stage.getBoundingClientRect(),
      before = original(),
      newW = Math.max(1, Math.round(bounds.width)),
      newH = Math.max(1, Math.round(bounds.height));
    width = newW;
    height = newH;
    renderer.setSize(width, height, false);
    snowUniform.resolution.value = height * renderer.getPixelRatio();
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (mode === "map") {
      state.dist = T.MathUtils.clamp(
        (state.dist * original()) / before,
        9,
        original() * 1.38,
      );
      applyOrbit();
    }
    if (mode === "room") lookAtPreset(preset, false);
    if (mode === "room") refreshSky();
    dirty = true;
    refreshTags();
    schedule();
  }
  const pointers = new Map();
  let moved = false,
    start = null,
    pinch = 0;
  function pointerDistance() {
    const pair = [...pointers.values()];
    return Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y);
  }
  function pick(e) {
    const b = canvas.getBoundingClientRect();
    mouse.set(
      ((e.clientX - b.left) / width) * 2 - 1,
      1 - ((e.clientY - b.top) / height) * 2,
    );
    ray.setFromCamera(mouse, camera);
    return ray.intersectObjects(
      mode === "map" ? targets : indoorHits[room],
      false,
    )[0]?.object;
  }
  canvas.addEventListener("pointerleave", () => onHover(""));
  canvas.addEventListener("pointerdown", (e) => {
    if (!["map", "photo", "room"].includes(mode)) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      moved = false;
      start = { x: e.clientX, y: e.clientY };
    } else if (pointers.size === 2) {
      pinch = pointerDistance();
      moved = true;
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) {
      if (mode === "room" && e.pointerType === "mouse")
        onHover(pick(e)?.userData.feature || "", e.clientX, e.clientY);
      return;
    }
    onHover("");
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const next = pointerDistance();
      if (next > 2 && pinch > 2) zoom(pinch / next);
      pinch = next;
      return;
    }
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4)
      moved = true;
    if (moved) move(e.clientX - prev.x, e.clientY - prev.y);
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!pointers.has(e.pointerId)) return;
    if (!moved && (mode === "map" || mode === "room")) {
      const hit = pick(e);
      if (hit) {
        if (mode === "map") enter(hit.userData.place);
        else onObject(hit.userData.feature);
      }
    }
    pointers.delete(e.pointerId);
    if (!pointers.size) start = null;
  });
  canvas.addEventListener("pointercancel", (e) => {
    pointers.delete(e.pointerId);
    moved = true;
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (mode === "map" || mode === "photo") {
        e.preventDefault();
        zoom(Math.exp(T.MathUtils.clamp(e.deltaY, -130, 130) * 0.0017));
      }
    },
    { passive: false },
  );

  function render(now) {
    frame = 0;
    if (!active || loss || !inViewport || document.hidden) return;
    if (last && now - last < 31 && !dirty) {
      schedule();
      return;
    }
    const dt = last ? Math.min(0.09, (now - last) / 1000) : 0;
    last = now;
    if (!reduced.matches) {
      time += dt;
      water.material.uniforms.clock.value = time;
      snowUniform.time.value = time;
      model.robotHead.rotation.y = Math.sin(time * 0.87) * 0.2;
      if (mode === "room") {
        if (room === "dock") updateDockSteam(time);
        else {
          model.hut.updateInterior?.(time);
          const elapsed = time - greetingStart;
          const wave = elapsed < 1.4 ? Math.sin((Math.PI * elapsed) / 1.4) : 0;
          model.hut.guideHead.rotation.y =
            0.12 * Math.sin(time * 1.05) + 0.4 * wave;
          model.hut.guideHead.rotation.z = -0.09 * wave;
          model.hut.guideArm.rotation.z =
            wave * (0.62 + 0.24 * Math.sin(elapsed * 14));
        }
      }
    }
    if (transition) transition(now);
    if (cameraTween) cameraTween(now);
    if (dirty || !reduced.matches) {
      if (dirty && mode === "room") refreshTags();
      renderer.render(scene, camera);
      dirty = false;
    }
    if (transition || cameraTween || !reduced.matches) schedule();
  }
  function schedule() {
    if (!frame && active && !loss && inViewport && !document.hidden)
      frame = requestAnimationFrame(render);
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  const visibleObserver = new IntersectionObserver((entries) => {
    inViewport = entries[0].isIntersecting;
    if (inViewport) {
      last = 0;
      dirty = true;
      schedule();
    }
  });
  visibleObserver.observe(stage);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      last = 0;
      dirty = true;
      schedule();
    }
  });
  reduced.addEventListener("change", () => {
    dirty = true;
    schedule();
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    loss = true;
    transition = null;
    onLost();
  });
  resize();
  reset();
  setMood("night");
  renderer.render(scene, camera);
  refreshTags();
  schedule();
  return {
    arrive,
    approachBoard,
    returnFromBoard,
    greetGuide,
    lookAtPreset,
    toggleLamp,
    isLampOn: () => lampState[room],
    back,
    reset,
    photo,
    setMood,
    move,
    zoom,
    sample,
    pause(value) {
      active = !value;
      if (active) {
        dirty = true;
        last = 0;
        schedule();
      }
    },
  };
}
