/*!
 * French Crepes · 3D crêpe stand
 * A small real-time scene built with Three.js, in the classic 3D pipeline order:
 *
 *   1. BLOCKOUT   grey boxes that fix proportions, camera and composition
 *   2. MODEL      the final shapes (counter, awning, griddles, crêpes, props)
 *   3. COLOR      flat brand colours on every part
 *   4. TEXTURE    hand-made canvas textures (wood, stripes, cobbles, crêpe)
 *   5. MATERIALS  physically based materials (roughness, metalness, reflections)
 *   6. SKY        gradient sky dome, sun, clouds, fog and outdoor lighting
 *
 * mount(container, { stage }) shows the scene at any stage; "sky" is the final look.
 * Everything is generated in code: no 3D files or image downloads are needed.
 */
import * as THREE from "three";

export const STAGES = ["blockout", "model", "color", "texture", "materials", "sky"];

/* ------------------------------------------------------------------ */
/* 3. COLOR · brand palette (same values as css/style.css)             */
/* ------------------------------------------------------------------ */
const C = {
  cream: "#fbf5ea",
  paper: "#fffdf8",
  ink: "#2a1d14",
  blue: "#1f3a8a",
  red: "#c8323c",
  gold: "#e8a33d",
  wood: "#a0643a",
  woodDark: "#6e4022",
  metal: "#2b2b30",
  steel: "#b9bcc2",
  cobble: "#c9b79c",
  leaf: "#3f8f4a",
  pot: "#b5532f",
  crepe: "#e9b066",
  choc: "#4a2412",
  strawberry: "#d7263d",
  clay: "#bdbdbd",
  skyTop: "#5b8fd6",
  skyHorizon: "#fde7c4",
};

/* ------------------------------------------------------------------ */
/* 4. TEXTURE · procedural canvas textures                             */
/* ------------------------------------------------------------------ */
function canvasTexture(size, draw, { repeat = [1, 1], srgb = true } = {}) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d");
  draw(g, size);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Small seeded random so the textures look the same on every visit.
function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

const TEX = {
  wood: () =>
    canvasTexture(
      512,
      (g, s) => {
        const r = rng(7);
        g.fillStyle = C.wood;
        g.fillRect(0, 0, s, s);
        const plank = s / 6;
        for (let i = 0; i < 6; i++) {
          g.fillStyle = `hsl(24, ${40 + r() * 12}%, ${36 + r() * 10}%)`;
          g.fillRect(i * plank + 2, 0, plank - 4, s);
          g.strokeStyle = "rgba(60,30,10,.25)";
          for (let k = 0; k < 14; k++) {
            g.lineWidth = 1 + r() * 2;
            g.beginPath();
            const x = i * plank + 6 + r() * (plank - 12);
            g.moveTo(x, 0);
            g.bezierCurveTo(x + r() * 8 - 4, s * 0.3, x + r() * 8 - 4, s * 0.7, x + r() * 6 - 3, s);
            g.stroke();
          }
          g.fillStyle = "rgba(40,20,8,.6)";
          g.fillRect(i * plank, 0, 3, s);
        }
      },
      { repeat: [1.5, 1] },
    ),

  stripes: () =>
    canvasTexture(256, (g, s) => {
      const cols = [C.blue, C.paper, C.red, C.paper];
      const w = s / 8;
      for (let i = 0; i < 8; i++) {
        g.fillStyle = cols[i % 4];
        g.fillRect(i * w, 0, w, s);
      }
      g.fillStyle = "rgba(0,0,0,.05)";
      for (let y = 0; y < s; y += 4) g.fillRect(0, y, s, 1); // canvas weave
    }),

  cobbles: () =>
    canvasTexture(
      512,
      (g, s) => {
        const r = rng(42);
        g.fillStyle = "#7d6a55";
        g.fillRect(0, 0, s, s);
        const n = 16;
        const cell = s / n;
        for (let y = 0; y < n; y++)
          for (let x = 0; x < n; x++) {
            const off = y % 2 ? cell / 2 : 0;
            const cx = x * cell + off + cell / 2;
            const cy = y * cell + cell / 2;
            g.fillStyle = `hsl(${28 + r() * 10}, ${14 + r() * 8}%, ${52 + r() * 10}%)`;
            for (const dx of [0, s]) {
              g.beginPath();
              g.ellipse((cx % s) - dx, cy, cell * 0.47, cell * 0.43, r() * 0.4, 0, Math.PI * 2);
              g.fill();
            }
          }
      },
      { repeat: [26, 26] },
    ),

  crepe: () =>
    canvasTexture(512, (g, s) => {
      const r = rng(3);
      const grd = g.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s / 2);
      grd.addColorStop(0, "#f3cf8c");
      grd.addColorStop(0.75, C.crepe);
      grd.addColorStop(1, "#b8702a");
      g.fillStyle = grd;
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 260; i++) {
        // the typical lacy browning of a crêpe
        g.fillStyle = `rgba(${130 + r() * 40}, ${70 + r() * 20}, 20, ${0.15 + r() * 0.3})`;
        g.beginPath();
        g.arc(r() * s, r() * s, 2 + r() * 12, 0, Math.PI * 2);
        g.fill();
      }
    }),

  sign: () =>
    canvasTexture(
      512,
      (g, s) => {
        g.fillStyle = C.blue;
        g.fillRect(0, 0, s, s);
        g.strokeStyle = C.gold;
        g.lineWidth = 10;
        g.strokeRect(14, s * 0.3 + 6, s - 28, s * 0.4 - 12);
        g.fillStyle = C.paper;
        g.font = `800 ${s * 0.2}px Fraunces, Georgia, serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("CRÊPES", s / 2, s / 2 + 4);
      },
      {},
    ),

  brushed: () =>
    canvasTexture(
      256,
      (g, s) => {
        const r = rng(11);
        g.fillStyle = "#9a9a9a";
        g.fillRect(0, 0, s, s);
        for (let i = 0; i < 400; i++) {
          g.fillStyle = `rgba(255,255,255,${r() * 0.08})`;
          g.fillRect(0, r() * s, s, 1);
        }
      },
      { srgb: false },
    ),

  cloud: () =>
    canvasTexture(128, (g, s) => {
      const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      grd.addColorStop(0, "rgba(255,255,255,.95)");
      grd.addColorStop(0.6, "rgba(255,255,255,.5)");
      grd.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, s, s);
    }),
};

/* ------------------------------------------------------------------ */
/* 5. MATERIALS · one recipe per surface, resolved per stage           */
/* ------------------------------------------------------------------ */
// Each recipe: colour, optional texture, and PBR values for the "materials" stage.
const RECIPES = {
  wood: { color: C.wood, map: "wood", roughness: 0.75, metalness: 0 },
  woodDark: { color: C.woodDark, map: "wood", roughness: 0.6, metalness: 0 },
  paint: { color: C.cream, roughness: 0.9, metalness: 0 },
  marble: { color: C.paper, roughness: 0.25, metalness: 0 },
  awning: { color: C.paper, map: "stripes", roughness: 0.95, metalness: 0, side: THREE.DoubleSide },
  valanceBlue: { color: C.blue, roughness: 0.95, metalness: 0, side: THREE.DoubleSide },
  valanceRed: { color: C.red, roughness: 0.95, metalness: 0, side: THREE.DoubleSide },
  sign: { color: C.blue, map: "sign", roughness: 0.5, metalness: 0 },
  iron: { color: C.metal, roughness: 0.35, metalness: 0.9, rough: "brushed" },
  steel: { color: C.steel, roughness: 0.25, metalness: 1, rough: "brushed" },
  crepe: { color: C.crepe, map: "crepe", roughness: 0.65, metalness: 0 },
  choc: { color: C.choc, roughness: 0.2, metalness: 0 },
  fruit: { color: C.strawberry, roughness: 0.3, metalness: 0 },
  plate: { color: "#ffffff", roughness: 0.15, metalness: 0 },
  ground: { color: C.cobble, map: "cobbles", roughness: 0.95, metalness: 0 },
  leaf: { color: C.leaf, roughness: 0.8, metalness: 0, flat: true },
  pot: { color: C.pot, roughness: 0.85, metalness: 0 },
  red: { color: C.red, roughness: 0.45, metalness: 0.1 },
};

function makeMaterials(stage, envMap) {
  const si = STAGES.indexOf(stage);
  const cache = {};
  const tex = {};
  const getTex = (k) => (tex[k] ||= TEX[k]());
  for (const [name, r] of Object.entries(RECIPES)) {
    const common = { side: r.side ?? THREE.FrontSide, flatShading: !!r.flat };
    if (si <= 1) {
      // MODEL stage: neutral clay to judge shapes only
      cache[name] = new THREE.MeshLambertMaterial({ color: C.clay, ...common });
    } else if (si === 2) {
      // COLOR stage: flat colours, no textures
      cache[name] = new THREE.MeshLambertMaterial({ color: r.color, ...common });
    } else if (si === 3) {
      // TEXTURE stage: colour + texture, still matte
      cache[name] = new THREE.MeshLambertMaterial({
        color: r.map ? "#ffffff" : r.color,
        map: r.map ? getTex(r.map) : null,
        ...common,
      });
    } else {
      // MATERIALS + SKY: physically based, with reflections from the environment
      cache[name] = new THREE.MeshStandardMaterial({
        color: r.map ? "#ffffff" : r.color,
        map: r.map ? getTex(r.map) : null,
        roughness: r.roughness,
        metalness: r.metalness,
        roughnessMap: r.rough ? getTex(r.rough) : null,
        envMap,
        envMapIntensity: 0.9,
        ...common,
      });
    }
  }
  return cache;
}

/* ------------------------------------------------------------------ */
/* 1. BLOCKOUT · proportions only                                      */
/* ------------------------------------------------------------------ */
function buildBlockout() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: "#9a9a9a" });
  const edge = new THREE.LineBasicMaterial({ color: "#555" });
  const box = (w, h, d, x, y, z, ry = 0) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edge));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  box(12, 0.1, 12, 0, -0.05, 0); // ground
  box(3, 1.15, 1.4, 0, 0.575, 0); // counter
  box(3, 1.6, 0.1, 0, 1.95, -0.65); // back wall
  box(3.4, 0.1, 1.9, 0, 2.85, 0.1); // awning
  box(1.6, 0.45, 0.1, 0, 3.25, 0.95); // sign
  box(0.8, 0.1, 0.8, -0.7, 1.2, 0); // griddle L
  box(0.8, 0.1, 0.8, 0.7, 1.2, 0); // griddle R
  box(0.5, 0.75, 0.5, -1.0, 0.375, 1.5); // stool
  box(0.5, 0.75, 0.5, 0.9, 0.375, 1.6); // stool
  box(0.6, 1.0, 0.6, 2.3, 0.5, 0.4); // plant
  box(0.7, 1.0, 0.3, -2.3, 0.5, 1.0, 0.4); // menu board
  return g;
}

/* ------------------------------------------------------------------ */
/* 2. MODEL · final geometry                                           */
/* ------------------------------------------------------------------ */
function buildModel(M) {
  const g = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0, rot = [0, 0, 0], shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(...rot);
    m.castShadow = m.receiveShadow = shadow;
    g.add(m);
    return m;
  };

  // Ground: round cobbled square
  const ground = add(new THREE.CircleGeometry(40, 64), M.ground, 0, 0, 0, [-Math.PI / 2, 0, 0]);
  ground.castShadow = false;

  // Kiosk body
  add(new THREE.BoxGeometry(3, 1.1, 1.4), M.wood, 0, 0.55, 0);
  add(new THREE.BoxGeometry(3.2, 0.08, 1.6), M.marble, 0, 1.14, 0.02); // counter top
  add(new THREE.BoxGeometry(3.06, 0.12, 1.46), M.woodDark, 0, 0.06, 0); // plinth
  add(new THREE.BoxGeometry(3, 1.6, 0.1), M.paint, 0, 1.95, -0.65); // back wall
  // Shelf with jars on the back wall
  add(new THREE.BoxGeometry(2.4, 0.05, 0.22), M.woodDark, 0, 2.05, -0.52);
  [-0.9, -0.5, -0.1, 0.3, 0.7].forEach((x, i) =>
    add(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 16), i % 2 ? M.red : M.choc, x, 2.19, -0.52),
  );

  // Posts
  for (const [x, z] of [
    [-1.45, 0.7],
    [1.45, 0.7],
    [-1.45, -0.65],
    [1.45, -0.65],
  ])
    add(new THREE.CylinderGeometry(0.045, 0.045, 1.7, 12), M.woodDark, x, 2.0, z);

  // Awning: sloped striped roof + scalloped valance
  const roof = new THREE.Group();
  roof.position.set(0, 2.88, 0.05);
  roof.rotation.x = 0.22;
  g.add(roof);
  const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.05, 2.0), M.awning);
  roofMesh.castShadow = true;
  roof.add(roofMesh);
  const flaps = 10;
  for (let i = 0; i < flaps; i++) {
    const flap = new THREE.Mesh(
      new THREE.CircleGeometry(0.175, 20, Math.PI, Math.PI),
      i % 2 ? M.valanceRed : M.valanceBlue,
    );
    flap.position.set(-1.575 + i * 0.35, -0.02, 1.0);
    flap.castShadow = true;
    roof.add(flap);
  }

  // Sign on the roof
  add(new THREE.BoxGeometry(1.6, 0.45, 0.06), M.sign, 0, 3.35, 0.7, [0.1, 0, 0]);

  // Griddles: cast iron plates on steel feet, each with a crêpe cooking
  for (const x of [-0.7, 0.7]) {
    add(new THREE.CylinderGeometry(0.2, 0.24, 0.08, 24), M.steel, x, 1.22, -0.05);
    add(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 48), M.iron, x, 1.285, -0.05);
    add(new THREE.CylinderGeometry(0.35, 0.35, 0.008, 48), M.crepe, x, 1.315, -0.05);
  }

  // Folded crêpe on a plate, with chocolate and strawberries
  add(new THREE.CylinderGeometry(0.26, 0.2, 0.03, 40), M.plate, 0, 1.195, 0.5);
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.absarc(0, 0, 0.3, 0, Math.PI / 2, false);
  shape.lineTo(0, 0);
  const folded = add(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 24,
    }),
    M.crepe,
    -0.1,
    1.225,
    0.6,
    [-Math.PI / 2, 0, Math.PI / 4],
  );
  folded.scale.set(0.9, 0.9, 1);
  const drizzle = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.05, 1.27, 0.62),
    new THREE.Vector3(0.02, 1.27, 0.5),
    new THREE.Vector3(0.06, 1.27, 0.42),
    new THREE.Vector3(0.12, 1.27, 0.36),
  ]);
  add(new THREE.TubeGeometry(drizzle, 24, 0.012, 8), M.choc);
  [
    [0.0, 0.55],
    [0.08, 0.46],
  ].forEach(([x, z]) => add(new THREE.SphereGeometry(0.035, 16, 12), M.fruit, x, 1.28, z));

  // Stools
  for (const [x, z] of [
    [-1.0, 1.5],
    [0.9, 1.6],
  ]) {
    add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 28), M.red, x, 0.75, z);
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 10), M.steel, x, 0.36, z);
    add(new THREE.CylinderGeometry(0.18, 0.2, 0.03, 24), M.steel, x, 0.015, z);
  }

  // Potted olive tree
  add(new THREE.CylinderGeometry(0.28, 0.22, 0.45, 20), M.pot, 2.3, 0.225, 0.4);
  add(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 8), M.woodDark, 2.3, 0.7, 0.4);
  add(new THREE.IcosahedronGeometry(0.38, 1), M.leaf, 2.3, 1.1, 0.4);
  add(new THREE.IcosahedronGeometry(0.26, 1), M.leaf, 2.15, 1.3, 0.5);

  // A-frame menu board
  const board = new THREE.Group();
  board.position.set(-2.3, 0, 1.0);
  board.rotation.y = 0.4;
  g.add(board);
  for (const s of [1, -1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.04), M.woodDark);
    p.position.set(0, 0.48, s * 0.12);
    p.rotation.x = s * 0.2;
    p.castShadow = true;
    board.add(p);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.8), M.sign);
    face.position.set(0, 0.5, s * 0.155);
    face.rotation.set(s * 0.2, s > 0 ? 0 : Math.PI, 0);
    board.add(face);
  }

  return g;
}

/* ------------------------------------------------------------------ */
/* 6. SKY · gradient dome, sun, clouds, fog                            */
/* ------------------------------------------------------------------ */
function buildSky() {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(60, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(C.skyTop) },
        horizon: { value: new THREE.Color(C.skyHorizon) },
        sunDir: { value: new THREE.Vector3(0.5, 0.35, -0.8).normalize() },
      },
      vertexShader: `varying vec3 vDir;
        void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; varying vec3 vDir;
        void main(){
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(horizon, top, smoothstep(-0.01, 0.2, h));
          float sun = max(dot(normalize(vDir), sunDir), 0.0);
          col += vec3(1.0, 0.85, 0.6) * (pow(sun, 400.0) * 1.5 + pow(sun, 8.0) * 0.25);
          if (vDir.y < 0.0) col = horizon;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  g.add(dome);

  const cloudTex = TEX.cloud();
  const r = rng(99);
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, opacity: 0.85 }),
    );
    const a = r() * Math.PI * 2;
    s.position.set(Math.cos(a) * (25 + r() * 15), 10 + r() * 10, Math.sin(a) * (25 + r() * 15));
    s.scale.set(10 + r() * 8, 4 + r() * 3, 1);
    s.userData.speed = 0.01 + r() * 0.02;
    g.add(s);
  }
  return g;
}

/* ------------------------------------------------------------------ */
/* Steam over the griddles (sprites rising and fading)                 */
/* ------------------------------------------------------------------ */
function buildSteam() {
  const g = new THREE.Group();
  const tex = TEX.cloud();
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }),
    );
    s.userData = { x: i % 2 ? 0.7 : -0.7, t: i / 16 };
    g.add(s);
  }
  g.userData.update = (dt) => {
    for (const s of g.children) {
      s.userData.t = (s.userData.t + dt * 0.25) % 1;
      const t = s.userData.t;
      s.position.set(s.userData.x + Math.sin(t * 6 + s.userData.x) * 0.08, 1.35 + t * 1.1, -0.05);
      const k = 0.15 + t * 0.45;
      s.scale.set(k, k, 1);
      s.material.opacity = Math.sin(t * Math.PI) * 0.35;
    }
  };
  return g;
}

/* ------------------------------------------------------------------ */
/* Scene assembly                                                      */
/* ------------------------------------------------------------------ */
export function supportsWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) {
    return false;
  }
}

export function mount(container, opts = {}) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.matchMedia("(max-width: 700px)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov ?? 34, 1, 0.1, 200);
  const target = new THREE.Vector3(0, 1.45, 0);
  const radius = opts.distance ?? 9.5;

  // Environment for reflections, rendered once from the sky itself
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(buildSky());
  const envMap = pmrem.fromScene(envScene, 0.02).texture;

  // Lights (adjusted per stage)
  const hemi = new THREE.HemisphereLight("#ffffff", "#8a7a66", 1.2);
  const sun = new THREE.DirectionalLight("#fff3df", 2.2);
  sun.position.set(5, 8, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 25 });
  sun.shadow.bias = -0.0005;
  sun.shadow.radius = 4;
  scene.add(hemi, sun);

  let content = null;
  let sky = null;
  const steam = buildSteam();

  function setStage(stage) {
    if (!STAGES.includes(stage)) stage = "sky";
    if (content) {
      scene.remove(content);
      content.traverse((o) => {
        o.geometry?.dispose();
      });
    }
    if (sky) scene.remove(sky);
    scene.remove(steam);
    const si = STAGES.indexOf(stage);
    content = si === 0 ? buildBlockout() : buildModel(makeMaterials(stage, si >= 4 ? envMap : null));
    scene.add(content);
    if (si >= 3) scene.add(steam);
    if (si === 5) {
      sky = buildSky();
      scene.add(sky);
      scene.fog = new THREE.Fog(C.skyHorizon, 10, 30);
      hemi.color.set("#cfe3ff");
      hemi.groundColor.set("#b08d63");
      hemi.intensity = 1.1;
      sun.intensity = 2.6;
      renderer.setClearColor(0x000000, 0);
    } else {
      sky = null;
      scene.fog = null;
      hemi.color.set("#ffffff");
      hemi.groundColor.set("#8a7a66");
      hemi.intensity = si >= 4 ? 0.9 : 1.4;
      sun.intensity = si >= 4 ? 2.4 : 1.6;
      renderer.setClearColor(si === 0 ? "#dcdcdc" : "#ece6dc", 1);
    }
    current = stage;
    renderOnce();
  }

  // Resize to the container
  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderOnce();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // Gentle orbit + pointer parallax
  let angle = opts.startAngle ?? 0.55;
  let px = 0;
  let py = 0;
  window.addEventListener(
    "pointermove",
    (e) => {
      px = (e.clientX / window.innerWidth - 0.5) * 2;
      py = (e.clientY / window.innerHeight - 0.5) * 2;
    },
    { passive: true },
  );

  function place(dt) {
    if (!reduced) angle += dt * (opts.speed ?? 0.12);
    const a = Math.sin(angle) * 0.55 + px * 0.15;
    camera.position.set(Math.sin(a) * radius, 3.6 + py * 0.4, Math.cos(a) * radius);
    camera.lookAt(target);
  }

  function renderOnce() {
    place(0);
    renderer.render(scene, camera);
  }

  // Render loop, paused when the scene is off screen or the tab is hidden
  let visible = true;
  let current = "sky";
  let last = performance.now();
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(container);
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible || document.hidden || reduced) return;
    place(dt);
    steam.userData.update(dt);
    if (sky) for (const c of sky.children) if (c.isSprite) c.position.x += c.userData.speed * dt * 20;
    renderer.render(scene, camera);
  });

  resize();
  setStage(opts.stage ?? "sky");
  container.classList.add("is-3d");

  return {
    setStage,
    get stage() {
      return current;
    },
    destroy() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      renderer.dispose();
      container.removeChild(renderer.domElement);
    },
  };
}
