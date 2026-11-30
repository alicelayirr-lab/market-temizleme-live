/* Market Temizleme — 3D süpermarket (Three.js, yerel) */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const CHAOS_DIAMONDS = 10;
const CHAOS_USD = 5;
const MAX_ROBOTS = 8;
const MAX_MESSES = 28;
const MAX_PARTICLES = 180;
const STORE_W = 26;
const STORE_D = 36;

const NAMES = [
  "Elif", "Mehmet", "Ayşe", "Burak", "Zeynep", "Emre", "Fatma", "Can",
  "Deniz", "Merve", "Yusuf", "Ece", "Barış", "Selin", "Kaan", "Nazlı",
  "Cem", "Derya", "Oğuz", "Pınar", "Ahmet", "Leyla", "Hakan", "Sude",
];
const DEMO_COMMENTS = [
  "süpür şunu", "temizle", "helal olsun", "sil orayı", "topla hemen",
  "devam edin", "süpür", "ben temizlerim", "aslanlar gibi", "çok iyi",
  "dök", "kaos", "kirlet", "dağıt biraz", "market battı ya", "sil",
  "süper temizlik", "dök bakayım", "topla", "temizle şunu",
];
const CHAOS_WORDS = ["dök", "dağıt", "kirlet", "kaos"];
const CLEAN_WORDS = ["süpür", "sil", "topla", "temizle"];

const canvas = document.getElementById("game");

const ui = {
  cleanPct: document.getElementById("cleanPct"),
  cleanFill: document.getElementById("cleanFill"),
  levelBadge: document.getElementById("levelBadge"),
  statusPill: document.getElementById("statusPill"),
  statusText: document.getElementById("statusText"),
  cleanBoard: document.getElementById("cleanBoard"),
  chaosBoard: document.getElementById("chaosBoard"),
  feedList: document.getElementById("feedList"),
  banner: document.getElementById("eventBanner"),
  overlay: document.getElementById("settingsOverlay"),
  gearBtn: document.getElementById("gearBtn"),
  closeSettings: document.getElementById("closeSettings"),
  tabs: document.querySelectorAll(".tab"),
  panelTiktok: document.getElementById("panel-tiktok"),
  panelYoutube: document.getElementById("panel-youtube"),
  tiktokUser: document.getElementById("tiktokUser"),
  youtubeUrl: document.getElementById("youtubeUrl"),
  youtubeKey: document.getElementById("youtubeKey"),
  connectBtn: document.getElementById("connectBtn"),
  disconnectBtn: document.getElementById("disconnectBtn"),
  connStatus: document.getElementById("connStatus"),
  soundToggle: document.getElementById("soundToggle"),
  demoToggle: document.getElementById("demoToggle"),
};

const state = {
  t: 0,
  level: 1,
  cleanliness: 28,
  maxDirt: 1,
  messes: [],
  robots: [],
  particles: [],
  fallers: [],
  scores: new Map(),
  feed: [],
  shake: 0,
  vacuum: null,
  bannerTimer: 0,
  celebrating: 0,
  connected: false,
  platform: null,
  statusMessage: "Hazır",
  demo: false,
  demoAcc: { like: 0, chat: 0, small: 0, big: 0 },
  demoNext: { like: 0.6, chat: 1.4, small: 6, big: 14 },
  platformTab: "tiktok",
  hudDirty: true,
  blockers: [],
};

const world = {
  renderer: null,
  scene: null,
  camera: null,
  clock: null,
  store: null,
  fx: null,
  dummy: new THREE.Object3D(),
  camBase: new THREE.Vector3(0, 5.55, 13.2),
  camTarget: new THREE.Vector3(0, 0.45, -7.0),
};

const sfx = {
  ctx: null,
  enabled: true,
  ensure() {
    if (!this.enabled) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  },
  tone(freq, dur, type, gain, at = 0) {
    const ac = this.ensure();
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    const t0 = ac.currentTime + at;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ac.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  },
  noise(dur, freq, gain, q = 4) {
    const ac = this.ensure();
    if (!ac) return;
    const n = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = n;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = q;
    const g = ac.createGain();
    const t0 = ac.currentTime;
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp).connect(g).connect(ac.destination);
    src.start(t0);
    src.stop(t0 + dur);
  },
  pop() { this.tone(520, 0.08, "triangle", 0.08); this.tone(820, 0.06, "sine", 0.04, 0.03); },
  sparkle() {
    this.tone(880, 0.09, "sine", 0.06);
    this.tone(1320, 0.1, "sine", 0.05, 0.05);
    this.tone(1760, 0.12, "sine", 0.04, 0.1);
  },
  vacuum() { this.noise(0.45, 900, 0.12, 2.2); this.tone(180, 0.3, "sawtooth", 0.03); },
  splash() { this.noise(0.28, 400, 0.16, 1.4); this.tone(140, 0.22, "sine", 0.08); },
  fanfare() {
    this.tone(523, 0.16, "triangle", 0.07);
    this.tone(659, 0.16, "triangle", 0.07, 0.1);
    this.tone(784, 0.28, "triangle", 0.08, 0.2);
  },
  click() { this.tone(640, 0.05, "square", 0.03); },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function hashHue(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) % 360;
}

function mat(opts) {
  return new THREE.MeshStandardMaterial(opts);
}

function addBlock(minX, maxX, minZ, maxZ) {
  state.blockers.push({ minX, maxX, minZ, maxZ });
}

function walkable(x, z) {
  if (x < -12.2 || x > 12.2 || z < -20.2 || z > 10.5) return false;
  for (const b of state.blockers) {
    if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return false;
  }
  return true;
}

function randomFloorPoint(tries = 30) {
  for (let i = 0; i < tries; i++) {
    const x = rand(-11.5, 11.5);
    const z = rand(-19.2, 8.5);
    if (walkable(x, z)) return { x, z };
  }
  return { x: 0, z: 5 };
}
function canvasTex(draw, size = 512, colorSpace = THREE.SRGBColorSpace) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = colorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function makeFloorTextures() {
  const tiles = 4;
  const color = canvasTex((ctx, size) => {
    ctx.fillStyle = "#6a645c";
    ctx.fillRect(0, 0, size, size);
    const tile = size / tiles;
    const grout = 7;
    for (let gy = 0; gy < tiles; gy++) {
      for (let gx = 0; gx < tiles; gx++) {
        const x = gx * tile + grout;
        const y = gy * tile + grout;
        const w = tile - grout * 2;
        const h = tile - grout * 2;
        const v = 168 + ((gx * 5 + gy * 9) % 18) - 9;
        ctx.fillStyle = `rgb(${v + 10},${v + 3},${v - 12})`;
        ctx.fillRect(x, y, w, h);
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.strokeStyle = "rgba(170,164,152,0.55)";
        ctx.lineWidth = 1.4;
        for (let k = 0; k < 5; k++) {
          ctx.beginPath();
          const sx = x + (k * 47 + gx * 13) % w;
          ctx.moveTo(sx, y);
          ctx.bezierCurveTo(sx + 30, y + h * 0.3, sx - 40, y + h * 0.7, sx + 10, y + h);
          ctx.stroke();
        }
        for (let i = 0; i < 40; i++) {
          ctx.fillStyle = `rgba(255,255,255,${0.04 + (i % 3) * 0.03})`;
          ctx.fillRect(x + ((i * 37 + gx * 11) % w), y + ((i * 19 + gy * 13) % h), 2, 2);
        }
        ctx.restore();
        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      }
    }
  }, 1024);
  const rough = canvasTex((ctx, size) => {
    ctx.fillStyle = "#3a3a3a";
    ctx.fillRect(0, 0, size, size);
    const tile = size / tiles;
    const grout = 7;
    ctx.fillStyle = "#e8e8e8";
    for (let i = 0; i <= tiles; i++) {
      ctx.fillRect(0, i * tile - grout / 2, size, grout);
      ctx.fillRect(i * tile - grout / 2, 0, grout, size);
    }
  }, 1024, THREE.NoColorSpace);
  const bump = canvasTex((ctx, size) => {
    ctx.fillStyle = "#f2f2f2";
    ctx.fillRect(0, 0, size, size);
    const tile = size / tiles;
    const grout = 7;
    ctx.fillStyle = "#7a7a7a";
    for (let i = 0; i <= tiles; i++) {
      ctx.fillRect(0, i * tile - grout / 2, size, grout);
      ctx.fillRect(i * tile - grout / 2, 0, grout, size);
    }
  }, 1024, THREE.NoColorSpace);
  const tileWorld = 0.85;
  const repX = STORE_W / (tileWorld * tiles);
  const repZ = STORE_D / (tileWorld * tiles);
  for (const t of [color, rough, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repZ);
  }
  return { color, rough, bump };
}

function makeSignTexture(text, bg = "#c62828", fg = "#ffd54f", w = 512, h = 160) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.fillStyle = fg;
  ctx.font = `800 ${Math.floor(h * 0.42)}px Fredoka, Nunito, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeBoxLabel(color, stripe) {
  return canvasTex((ctx, size) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = stripe || "rgba(255,255,255,0.35)";
    ctx.fillRect(0, size * 0.35, size, size * 0.22);
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    ctx.fillRect(size * 0.2, size * 0.62, size * 0.6, size * 0.1);
  }, 128);
}

function initThree() {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.setClearColor(0xb9b3a8, 1);
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb9b3a8);
  scene.fog = new THREE.Fog(0xb9b3a8, 26, 52);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.06).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    80
  );
  camera.position.copy(world.camBase);
  camera.lookAt(world.camTarget);

  world.renderer = renderer;
  world.scene = scene;
  world.camera = camera;
  world.clock = new THREE.Clock();
  world.fx = new THREE.Group();
  world.fx.name = "fx";
  scene.add(world.fx);

  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", () => setTimeout(onResize, 200));
}

function onResize() {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  world.camera.aspect = w / h;
  world.camera.updateProjectionMatrix();
  world.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  world.renderer.setSize(w, h, false);
}

function buildStore() {
  const scene = world.scene;
  const store = new THREE.Group();
  store.name = "store";
  world.store = store;
  scene.add(store);
  lights(scene);
  floor(store);
  walls(store);
  ceiling(store);
  aisles(store);
  coolers(store);
  checkout(store);
  cartsAndDecor(store);
  hangingSigns(store);
}

function lights(scene) {
  scene.add(new THREE.AmbientLight(0xfff6ea, 0.32));
  scene.add(new THREE.HemisphereLight(0xd8e8ff, 0x8a7a62, 0.7));

  const sun = new THREE.DirectionalLight(0xfff3d8, 1.85);
  sun.position.set(8, 18, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 48;
  sun.shadow.camera.left = -20;
  sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 20;
  sun.shadow.camera.bottom = -20;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);
  sun.target.position.set(0, 0, -6);

  const spots = [
    [-7, 7.7, -14], [7, 7.7, -14],
    [-7, 7.7, -6], [7, 7.7, -6],
    [-4, 7.7, 2], [4, 7.7, 2],
  ];
  for (const [x, y, z] of spots) {
    const p = new THREE.PointLight(0xf4f7ff, 18, 16, 2);
    p.position.set(x, y, z);
    scene.add(p);
  }
}

function floor(store) {
  const { color, rough, bump } = makeFloorTextures();
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(STORE_W, STORE_D),
    mat({
      map: color,
      roughnessMap: rough,
      bumpMap: bump,
      bumpScale: 0.045,
      roughness: 0.2,
      metalness: 0.12,
      envMapIntensity: 1.1,
      color: 0xffffff,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0, -4);
  mesh.receiveShadow = true;
  store.add(mesh);
}

function walls(store) {
  const wallMat = mat({ color: 0xefe8dc, roughness: 0.82, metalness: 0.02 });
  const trimMat = mat({ color: 0x2e7d4f, roughness: 0.5 });
  const h = 8.2;
  const back = new THREE.Mesh(new THREE.BoxGeometry(STORE_W + 0.4, h, 0.3), wallMat);
  back.position.set(0, h / 2, -22);
  back.receiveShadow = true;
  store.add(back);
  const base = new THREE.Mesh(new THREE.BoxGeometry(STORE_W + 0.4, 0.18, 0.32), trimMat);
  base.position.set(0, 0.09, -21.85);
  store.add(base);
  for (const x of [-13.15, 13.15]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, STORE_D + 0.4), wallMat);
    w.position.set(x, h / 2, -4);
    w.receiveShadow = true;
    store.add(w);
  }
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 1.15),
    new THREE.MeshBasicMaterial({ map: makeSignTexture("GÜNLÜK MARKET", "#c62828", "#ffd54f", 768, 160) })
  );
  sign.position.set(0, 6.9, -21.82);
  store.add(sign);

  const glass = mat({
    color: 0x9ad0ff,
    emissive: 0x7eb8ea,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.85,
  });
  for (const z of [-16, -8, 0]) {
    for (const x of [-13.0, 13.0]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 2.1), glass);
      win.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
      win.position.set(x > 0 ? 12.98 : -12.98, 4.5, z);
      store.add(win);
    }
  }
}

function ceiling(store) {
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(STORE_W + 0.6, STORE_D + 0.6),
    mat({ color: 0xe8e6e1, roughness: 0.9, metalness: 0, side: THREE.DoubleSide })
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, 8.25, -4);
  store.add(ceil);

  const housing = mat({ color: 0xd7d5d0, roughness: 0.45, metalness: 0.25 });
  const tube = mat({ color: 0xffffff, emissive: 0xf5f7ff, emissiveIntensity: 2.4, roughness: 0.2 });
  const zs = [-16.5, -10, -3.5, 3, 8.5];
  const xs = [-8.2, -2.7, 2.7, 8.2];
  for (const z of zs) {
    for (const x of xs) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.28), housing);
      box.position.set(x, 8.08, z);
      store.add(box);
      const light = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 0.16), tube);
      light.position.set(x, 8.02, z);
      store.add(light);
    }
  }
}
function makeBottleGeo() {
  const body = new THREE.CylinderGeometry(0.05, 0.055, 0.26, 8);
  body.translate(0, 0.13, 0);
  const neck = new THREE.CylinderGeometry(0.025, 0.04, 0.07, 8);
  neck.translate(0, 0.29, 0);
  const cap = new THREE.CylinderGeometry(0.028, 0.028, 0.035, 8);
  cap.translate(0, 0.345, 0);
  return mergeGeometries([body, neck, cap], false);
}

function aisles(store) {
  const layout = [
    { x: -8.15, kind: "drinks", name: "İÇECEKLER" },
    { x: -3.35, kind: "snacks", name: "ATIŞTIRMALIK" },
    { x: 3.35, kind: "bakery", name: "FIRIN & SÜT" },
    { x: 8.15, kind: "produce", name: "MEYVE & SEBZE" },
  ];
  const z0 = -10.4;
  const len = 15.2;
  const width = 1.12;
  const height = 2.15;

  const metal = mat({ color: 0x9aa3ab, roughness: 0.35, metalness: 0.72 });
  const darkMetal = mat({ color: 0x4b5560, roughness: 0.32, metalness: 0.8 });
  const shelfBoard = mat({ color: 0xded5c6, roughness: 0.55, metalness: 0.08 });
  const kick = mat({ color: 0x33363b, roughness: 0.5, metalness: 0.4 });

  const bottleGeo = makeBottleGeo();
  const bottleColors = [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0x8e24aa, 0x00acc1, 0xfafafa, 0xff7043];
  const bottleMesh = new THREE.InstancedMesh(bottleGeo, mat({ roughness: 0.18, metalness: 0.35, envMapIntensity: 1.0 }), 900);
  bottleMesh.castShadow = true;
  let bi = 0;

  const boxMeshes = [
    makeBoxLabel("#fb8c00", "#ffe082"),
    makeBoxLabel("#e53935", "#ffcdd2"),
    makeBoxLabel("#7cb342", "#dcedc8"),
    makeBoxLabel("#5d4037", "#d7ccc8"),
    makeBoxLabel("#fdd835", "#fff9c4"),
    makeBoxLabel("#3949ab", "#c5cae9"),
  ].map((map) => {
    const im = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.13, 0.18, 0.08),
      mat({ map, roughness: 0.55, metalness: 0.05 }),
      280
    );
    im.castShadow = true;
    store.add(im);
    im.userData.count = 0;
    return im;
  });

  const fruitMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.045, 8, 6),
    mat({ roughness: 0.45, metalness: 0.05 }),
    500
  );
  fruitMesh.castShadow = true;
  const fruitColors = [0xe53935, 0xfb8c00, 0x7cb342, 0xfdd835, 0x8e24aa, 0xcddc39];
  fruitMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(500 * 3), 3);
  let fi = 0;
  const crateMat = mat({ color: 0xb07a3a, roughness: 0.7, metalness: 0.05 });

  const dummy = world.dummy;
  const color = new THREE.Color();

  for (const aisle of layout) {
    const g = new THREE.Group();
    g.position.set(aisle.x, 0, z0);

    for (const sx of [-width / 2, width / 2]) {
      for (const sz of [-len / 2 + 0.1, 0, len / 2 - 0.1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, height, 0.06), darkMetal);
        post.position.set(sx, height / 2, sz);
        post.castShadow = true;
        g.add(post);
      }
    }
    const kickP = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, len), kick);
    kickP.position.set(0, 0.08, 0);
    kickP.castShadow = true;
    kickP.receiveShadow = true;
    g.add(kickP);

    const rows = 4;
    for (let r = 0; r < rows; r++) {
      const y = 0.38 + r * 0.46;
      const board = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.04, len), shelfBoard);
      board.position.set(0, y, 0);
      board.castShadow = true;
      board.receiveShadow = true;
      g.add(board);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, len), metal);
      spine.position.set(0, y + 0.2, 0);
      g.add(spine);

      const step = 0.22;
      const n = Math.floor((len - 0.3) / step);
      for (let i = 0; i < n; i++) {
        const z = -len / 2 + 0.25 + i * step;
        for (const side of [-1, 1]) {
          const x = side * (width / 2 - 0.16);
          if (aisle.kind === "drinks" || (aisle.kind === "bakery" && r % 2 === 0)) {
            if (bi >= 900) continue;
            dummy.position.set(aisle.x + x, y + 0.02, z0 + z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            bottleMesh.setMatrixAt(bi, dummy.matrix);
            color.setHex(bottleColors[(i + r + (side > 0 ? 2 : 0)) % bottleColors.length]);
            bottleMesh.setColorAt(bi, color);
            bi++;
          } else if (aisle.kind === "snacks" || aisle.kind === "bakery") {
            const im = boxMeshes[(i + r) % boxMeshes.length];
            const idx = im.userData.count++;
            if (idx >= 280) continue;
            dummy.position.set(aisle.x + x, y + 0.1, z0 + z);
            dummy.rotation.set(0, (side > 0 ? 0 : Math.PI) + 0.04 * ((i % 3) - 1), 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            im.setMatrixAt(idx, dummy.matrix);
          } else if (i % 3 === 0 && side > 0 && r < 3) {
            const crate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.55), crateMat);
            crate.position.set(x, y + 0.08, z);
            crate.castShadow = true;
            g.add(crate);
            for (let k = 0; k < 8; k++) {
              if (fi >= 500) break;
              dummy.position.set(
                aisle.x + x + ((k % 4) - 1.5) * 0.08,
                y + 0.16,
                z0 + z + (Math.floor(k / 4) - 0.5) * 0.14
              );
              dummy.rotation.set(0, 0, 0);
              dummy.scale.setScalar(0.9 + (k % 3) * 0.12);
              dummy.updateMatrix();
              fruitMesh.setMatrixAt(fi, dummy.matrix);
              color.setHex(fruitColors[(k + r + i) % fruitColors.length]);
              fruitMesh.setColorAt(fi, color);
              fi++;
            }
          } else if (aisle.kind === "produce") {
            if (fi >= 500) continue;
            dummy.position.set(aisle.x + x, y + 0.05, z0 + z);
            dummy.scale.setScalar(1.1);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            fruitMesh.setMatrixAt(fi, dummy.matrix);
            color.setHex(fruitColors[(i + r) % fruitColors.length]);
            fruitMesh.setColorAt(fi, color);
            fi++;
          }
        }
      }
    }
    store.add(g);
    addBlock(aisle.x - width / 2 - 0.12, aisle.x + width / 2 + 0.12, z0 - len / 2 - 0.1, z0 + len / 2 + 0.1);
  }

  bottleMesh.count = bi;
  if (bottleMesh.instanceColor) bottleMesh.instanceColor.needsUpdate = true;
  bottleMesh.instanceMatrix.needsUpdate = true;
  store.add(bottleMesh);

  fruitMesh.count = fi;
  fruitMesh.instanceMatrix.needsUpdate = true;
  if (fruitMesh.instanceColor) fruitMesh.instanceColor.needsUpdate = true;
  store.add(fruitMesh);

  for (const im of boxMeshes) {
    im.count = im.userData.count;
    im.instanceMatrix.needsUpdate = true;
  }
}

function coolers(store) {
  const frame = mat({ color: 0x2a3038, roughness: 0.35, metalness: 0.7 });
  const glass = mat({
    color: 0xa8d8ff,
    roughness: 0.06,
    metalness: 0.25,
    transparent: true,
    opacity: 0.22,
    envMapIntensity: 1.3,
  });
  const glow = mat({ color: 0xb3ecff, emissive: 0x7ad7ff, emissiveIntensity: 1.1, roughness: 1 });
  const stripe = mat({ color: 0x1565c0, roughness: 0.4, metalness: 0.3 });

  const bottleGeo = makeBottleGeo();
  const inner = new THREE.InstancedMesh(bottleGeo, mat({ roughness: 0.2, metalness: 0.3 }), 120);
  let ii = 0;
  const dummy = world.dummy;
  const col = new THREE.Color();
  const cols = [0xe53935, 0x1e88e5, 0xffffff, 0x43a047, 0xff7043];

  for (let i = 0; i < 8; i++) {
    const x = -10.2 + i * 2.9;
    const z = -21.15;
    const unit = new THREE.Group();
    unit.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 0.85), frame);
    body.position.y = 1.2;
    body.castShadow = true;
    unit.add(body);
    const light = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.05), glow);
    light.position.set(0, 1.2, 0.2);
    unit.add(light);
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.15, 0.05), glass);
    door.position.set(0, 1.2, 0.44);
    unit.add(door);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 0.88), stripe);
    bar.position.y = 2.35;
    unit.add(bar);
    const pl = new THREE.PointLight(0x9be7ff, 4, 5, 2);
    pl.position.set(0, 1.6, 0.1);
    unit.add(pl);
    store.add(unit);

    for (let row = 0; row < 3; row++) {
      for (let c = 0; c < 5; c++) {
        if (ii >= 120) break;
        dummy.position.set(x - 0.7 + c * 0.35, 0.45 + row * 0.6, z + 0.05);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.1, 1.1, 1.1);
        dummy.updateMatrix();
        inner.setMatrixAt(ii, dummy.matrix);
        col.setHex(cols[(c + row + i) % cols.length]);
        inner.setColorAt(ii, col);
        ii++;
      }
    }
  }
  inner.count = ii;
  inner.instanceMatrix.needsUpdate = true;
  if (inner.instanceColor) inner.instanceColor.needsUpdate = true;
  store.add(inner);
  addBlock(-12.5, 12.5, -22.0, -20.4);
}

function checkout(store) {
  const wood = mat({ color: 0xa56b35, roughness: 0.55, metalness: 0.05 });
  const dark = mat({ color: 0x2a3036, roughness: 0.4, metalness: 0.35 });
  const belt = canvasTex((ctx, size) => {
    ctx.fillStyle = "#37474f";
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(255, 213, 79, 0.55)";
    ctx.lineWidth = 10;
    for (let i = -size; i < size * 2; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 36, size);
      ctx.stroke();
    }
  }, 256);
  belt.wrapS = belt.wrapT = THREE.RepeatWrapping;
  belt.repeat.set(4, 1);
  world.beltTex = belt;

  const counter = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.85, 1.35), wood);
  counter.position.set(0, 0.42, 2.55);
  counter.castShadow = true;
  counter.receiveShadow = true;
  store.add(counter);

  const conv = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.08, 0.7),
    mat({ map: belt, roughness: 0.55, metalness: 0.2 })
  );
  conv.position.set(-0.7, 0.88, 2.55);
  store.add(conv);

  const reg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.6), dark);
  reg.position.set(3.2, 1.12, 2.55);
  reg.castShadow = true;
  store.add(reg);
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.32, 0.04),
    mat({ color: 0x69f0ae, emissive: 0x2ee88a, emissiveIntensity: 0.8, roughness: 0.3 })
  );
  screen.position.set(3.2, 1.45, 2.22);
  store.add(screen);

  const bagMat = mat({ color: 0xefebe9, roughness: 0.8 });
  for (const x of [2.2, 2.45]) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.16), bagMat);
    bag.position.set(x, 0.99, 2.15);
    store.add(bag);
  }

  const matTex = makeSignTexture("HOŞ GELDİNİZ", "#8b1e1e", "#ffd54f", 768, 256);
  const doormat = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.04, 1.7),
    mat({ map: matTex, roughness: 0.85, metalness: 0 })
  );
  doormat.position.set(0, 0.025, 7.4);
  doormat.receiveShadow = true;
  store.add(doormat);

  addBlock(-4.3, 4.3, 1.85, 3.3);
}

function makeCart() {
  const g = new THREE.Group();
  const metal = mat({ color: 0x607080, roughness: 0.35, metalness: 0.75 });
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.45), metal);
  basket.position.y = 0.45;
  g.add(basket);
  const hole = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.28, 0.36),
    mat({ color: 0x1a1a1a, roughness: 0.8, metalness: 0, transparent: true, opacity: 0.15 })
  );
  hole.position.y = 0.5;
  g.add(hole);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.35, 0.5), metal);
  handle.position.set(-0.42, 0.7, 0);
  g.add(handle);
  const wheelMat = mat({ color: 0x222222, roughness: 0.7, metalness: 0.2 });
  for (const [x, z] of [[-0.22, 0.18], [-0.22, -0.18], [0.22, 0.18], [0.22, -0.18]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 8), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.07, z);
    g.add(w);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function cartsAndDecor(store) {
  const positions = [
    [-9.2, 7.2, 0.3],
    [-8.3, 7.35, -0.2],
    [9.4, 7.1, 0.6],
  ];
  for (const [x, z, rot] of positions) {
    const c = makeCart();
    c.position.set(x, 0, z);
    c.rotation.y = rot;
    store.add(c);
    addBlock(x - 0.45, x + 0.45, z - 0.35, z + 0.35);
  }

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.24, 0.28, 10),
    mat({ color: 0x6d4c41, roughness: 0.7 })
  );
  pot.position.set(11.4, 0.14, 8.2);
  pot.castShadow = true;
  store.add(pot);
  const leaf = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 10, 8),
    mat({ color: 0x2e7d32, roughness: 0.8 })
  );
  leaf.position.set(11.4, 0.62, 8.2);
  leaf.castShadow = true;
  store.add(leaf);

  const table = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.7, 1.1),
    mat({ color: 0x8d6e4a, roughness: 0.65 })
  );
  table.position.set(10.3, 0.35, 4.2);
  table.castShadow = true;
  table.receiveShadow = true;
  store.add(table);
  addBlock(9.3, 11.3, 3.5, 4.9);
}

function hangingSigns(store) {
  const specs = [
    { text: "İÇECEKLER", x: -8.15, bg: "#1565c0" },
    { text: "ATIŞTIRMALIK", x: -3.35, bg: "#ef6c00" },
    { text: "FIRIN & SÜT", x: 3.35, bg: "#6d4c41" },
    { text: "MEYVE & SEBZE", x: 8.15, bg: "#2e7d32" },
  ];
  const poleMat = mat({ color: 0x90a4ae, roughness: 0.4, metalness: 0.6 });
  for (const s of specs) {
    const tex = makeSignTexture(s.text, s.bg, "#fff8e8", 640, 160);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.5, 0.08),
      mat({ map: tex, roughness: 0.45, metalness: 0.1 })
    );
    board.position.set(s.x, 4.4, -3.2);
    store.add(board);
    for (const dx of [-1.1, 1.1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.7, 6), poleMat);
      pole.position.set(s.x + dx, 6.35, -3.2);
      store.add(pole);
    }
  }
}
function makeNameSprite(name) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");
  const label = name.length > 14 ? `${name.slice(0, 13)}…` : name;
  ctx.font = "800 28px Nunito, Arial, sans-serif";
  const tw = Math.min(236, ctx.measureText(label).width + 28);
  const x = (256 - tw) / 2;
  ctx.fillStyle = "rgba(16,12,8,0.84)";
  ctx.beginPath();
  const r = 20;
  ctx.moveTo(x + r, 12);
  ctx.arcTo(x + tw, 12, x + tw, 52, r);
  ctx.arcTo(x + tw, 52, x, 52, r);
  ctx.arcTo(x, 52, x, 12, r);
  ctx.arcTo(x, 12, x + tw, 12, r);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff8e8";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  spr.scale.set(1.35, 0.34, 1);
  spr.position.y = 1.25;
  spr.center.set(0.5, 0.0);
  spr.renderOrder = 10;
  return spr;
}

function buildRobot(name, hue) {
  const g = new THREE.Group();
  const bodyCol = new THREE.Color().setHSL(hue / 360, 0.7, 0.52);
  const dark = new THREE.Color().setHSL(hue / 360, 0.7, 0.32);
  const bodyMat = mat({ color: bodyCol, roughness: 0.28, metalness: 0.45, envMapIntensity: 0.9 });
  const darkMat = mat({ color: dark, roughness: 0.3, metalness: 0.5 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.32, 16), bodyMat);
  body.position.y = 0.32;
  body.castShadow = true;
  g.add(body);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), bodyMat);
  dome.position.y = 0.48;
  dome.castShadow = true;
  g.add(dome);

  const eyeMat = mat({ color: 0xffffff, emissive: 0x7ef0ff, emissiveIntensity: 1.3, roughness: 0.2 });
  for (const dx of [-0.07, 0.07]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), eyeMat);
    eye.position.set(dx, 0.46, 0.16);
    g.add(eye);
  }

  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), darkMat);
  ant.position.y = 0.72;
  g.add(ant);
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 10, 8),
    mat({ color: 0xffd54f, emissive: 0xffc107, emissiveIntensity: 1.6 })
  );
  led.position.y = 0.82;
  g.add(led);

  const wheelMat = mat({ color: 0x1b1f24, roughness: 0.5, metalness: 0.3 });
  const wheels = [];
  for (const dx of [-0.16, 0.16]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 12), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(dx, 0.08, 0);
    w.castShadow = true;
    g.add(w);
    wheels.push(w);
  }

  const brush = new THREE.Group();
  const brushMat = mat({ color: 0x90caf9, roughness: 0.45, metalness: 0.2 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14), brushMat);
  disc.rotation.x = Math.PI / 2;
  brush.add(disc);
  for (let i = 0; i < 6; i++) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.16), brushMat);
    br.rotation.y = (i / 6) * Math.PI;
    brush.add(br);
  }
  brush.position.set(0.26, 0.07, 0.12);
  g.add(brush);

  const mop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.04, 14),
    mat({ color: 0xb3e5fc, roughness: 0.4, metalness: 0.1, transparent: true, opacity: 0.85 })
  );
  mop.position.set(0, 0.04, -0.22);
  g.add(mop);

  const plate = makeNameSprite(name.startsWith("@") ? name : `@${name}`);
  g.add(plate);
  g.userData = { wheels, brush, mop, plate, led };
  return g;
}

function makeMessMesh(type, juiceColor) {
  const g = new THREE.Group();
  if (type === "milk" || type === "juice") {
    const col = type === "milk" ? 0xf4f7fb : juiceColor;
    const puddle = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 24),
      mat({
        color: col,
        roughness: 0.06,
        metalness: 0.2,
        envMapIntensity: 1.4,
        transparent: true,
        opacity: 0.88,
      })
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.y = 0.02;
    g.add(puddle);
    const blob = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 8),
      mat({ color: col, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.7 })
    );
    blob.scale.set(1.6, 0.22, 1.15);
    blob.position.set(0.08, 0.03, 0.04);
    g.add(blob);
  } else if (type === "trash") {
    const cols = [0xef5350, 0xffca28, 0x66bb6a, 0x42a5f5];
    for (let i = 0; i < 3; i++) {
      const w = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.03, 0.11),
        mat({ color: cols[i], roughness: 0.6, metalness: 0.05 })
      );
      w.position.set((i - 1) * 0.08, 0.03, (i - 1) * 0.05);
      w.rotation.set(0.1, i * 0.7, 0.2);
      w.castShadow = true;
      g.add(w);
    }
  } else if (type === "prints") {
    const printMat = mat({ color: 0x5a3214, roughness: 1, metalness: 0, transparent: true, opacity: 0.45 });
    const dir = rand(0, Math.PI * 2);
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(new THREE.CircleGeometry(0.09, 10), printMat);
      p.rotation.x = -Math.PI / 2;
      const d = 0.22 * i;
      p.position.set(Math.cos(dir) * d + (i % 2 ? 0.07 : -0.07), 0.015, Math.sin(dir) * d);
      g.add(p);
    }
  } else if (type === "box") {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.22, 0.24),
      mat({ map: makeBoxLabel("#c9a066", "#8d6e4a"), roughness: 0.7 })
    );
    box.position.y = 0.12;
    box.rotation.y = rand(-0.5, 0.5);
    box.rotation.z = 0.15;
    box.castShadow = true;
    g.add(box);
  } else if (type === "cans") {
    for (const [dx, col] of [[-0.1, 0xe53935], [0.1, 0x1e88e5]]) {
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10),
        mat({ color: col, roughness: 0.25, metalness: 0.65 })
      );
      can.position.set(dx, 0.05, 0);
      can.rotation.z = 1.15;
      can.castShadow = true;
      g.add(can);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const d = new THREE.Mesh(
        new THREE.SphereGeometry(0.12 + i * 0.03, 8, 6),
        mat({ color: 0xb0a090, transparent: true, opacity: 0.18, roughness: 1, depthWrite: false })
      );
      d.position.set(Math.sin(i) * 0.1, 0.1, Math.cos(i) * 0.1);
      g.add(d);
    }
  }
  return g;
}

function spawnParticles(x, y, z, type, n = 8, color) {
  for (let i = 0; i < n; i++) {
    if (state.particles.length >= MAX_PARTICLES) {
      const old = state.particles.shift();
      world.fx.remove(old.mesh);
    }
    const col = new THREE.Color(color || pick(["#fff", "#b2ff59", "#ffe082", "#80d8ff", "#ff80ab", "#ffd54f"]));
    let mesh;
    if (type === "confetti") {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.01), new THREE.MeshBasicMaterial({ color: col }));
    } else if (type === "bubble" || type === "foam") {
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(rand(0.03, 0.06), 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, roughness: 0.15, metalness: 0.1 })
      );
    } else {
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(rand(0.02, 0.045), 6, 5),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 })
      );
    }
    mesh.position.set(x, y, z);
    const ang = rand(0, Math.PI * 2);
    const sp = type === "confetti" ? rand(1.4, 4.2) : rand(0.5, 2.2);
    const p = {
      type,
      mesh,
      vx: Math.cos(ang) * sp * (type === "bubble" ? 0.3 : 1),
      vy: (type === "bubble" || type === "sparkle" ? rand(0.8, 2.2) : rand(0.4, 2.4)),
      vz: Math.sin(ang) * sp * (type === "bubble" ? 0.3 : 1),
      life: type === "confetti" ? rand(1.1, 1.8) : rand(0.35, 0.9),
      spin: rand(-8, 8),
    };
    state.particles.push(p);
    world.fx.add(mesh);
  }
}

function spawnMess(type, pos, hp) {
  if (state.messes.length >= MAX_MESSES) {
    let idx = 0;
    for (let i = 1; i < state.messes.length; i++) if (state.messes[i].hp < state.messes[idx].hp) idx = i;
    removeMess(state.messes[idx]);
  }
  const p = pos || randomFloorPoint();
  const typ = type || pick(["milk", "juice", "trash", "prints", "box", "cans", "dust"]);
  const base = typ === "dust" ? 8 : typ === "trash" ? 10 : typ === "prints" ? 12 : typ === "box" ? 16 : 14;
  const juice = typ === "juice" ? pick([0xfb8c00, 0xe53935, 0x8e24aa, 0x43a047]) : null;
  const mesh = makeMessMesh(typ, juice);
  mesh.position.set(p.x, 0, p.z);
  mesh.rotation.y = rand(0, Math.PI * 2);
  world.fx.add(mesh);
  const mess = { type: typ, x: p.x, z: p.z, hp: hp ?? base, max: hp ?? base, mesh, juice };
  state.messes.push(mess);
  return mess;
}

function removeMess(mess) {
  if (!mess) return;
  if (mess.mesh) world.fx.remove(mess.mesh);
  state.messes = state.messes.filter((m) => m !== mess);
}

function totalDirt() {
  return state.messes.reduce((s, m) => s + Math.max(0, m.hp), 0);
}
function recomputeClean() {
  const dirt = totalDirt();
  const pct = clamp(100 * (1 - dirt / Math.max(1, state.maxDirt)), 0, 100);
  if (Math.abs(pct - state.cleanliness) > 0.2) state.hudDirty = true;
  state.cleanliness = pct;
}

function startWave(level, startPct = 26) {
  for (const m of [...state.messes]) removeMess(m);
  state.level = level;
  const count = 10 + Math.min(10, level * 2);
  for (let i = 0; i < count; i++) spawnMess();
  const dirt = totalDirt();
  const remain = clamp(1 - startPct / 100, 0.35, 0.9);
  state.maxDirt = dirt / remain;
  recomputeClean();
  state.hudDirty = true;
}

function cleanMess(mess, amount, cleaner) {
  if (!mess || mess.hp <= 0) return;
  mess.hp -= amount;
  spawnParticles(mess.x, 0.2, mess.z, "sparkle", 4, "#fff59d");
  spawnParticles(mess.x, 0.15, mess.z, "bubble", 2, "#e0f7ff");
  if (cleaner) addScore(cleaner, "clean", Math.max(1, Math.round(amount)));
  const k = clamp(mess.hp / mess.max, 0.2, 1);
  if (mess.mesh) mess.mesh.scale.setScalar(0.55 + 0.45 * k);
  if (mess.hp <= 0) {
    spawnParticles(mess.x, 0.2, mess.z, "sparkle", 10, "#fff");
    spawnParticles(mess.x, 0.15, mess.z, "foam", 4);
    removeMess(mess);
  }
  recomputeClean();
}

function cleanNearest(x, z, amount, cleaner, radius = 3.5) {
  let best = null, bestD = radius * radius;
  for (const m of state.messes) {
    const d = (m.x - x) ** 2 + (m.z - z) ** 2;
    if (d < bestD) { bestD = d; best = m; }
  }
  if (best) cleanMess(best, amount, cleaner);
  else spawnParticles(x, 0.2, z, "sparkle", 5);
  recomputeClean();
  return best;
}

function cleanAllInRadius(x, z, r, amount, cleaner) {
  for (const m of [...state.messes]) {
    if (Math.hypot(m.x - x, m.z - z) <= r) cleanMess(m, amount, cleaner);
  }
}

function spawnRobot(name, boosted = false) {
  let bot = state.robots.find((r) => r.name === name);
  if (bot) {
    bot.life = 28;
    bot.boost = Math.max(bot.boost, boosted ? 4.5 : 0);
    return bot;
  }
  if (state.robots.length >= MAX_ROBOTS) {
    const old = state.robots.shift();
    world.fx.remove(old.group);
  }
  const p = randomFloorPoint();
  const hue = hashHue(name);
  const group = buildRobot(name, hue);
  group.position.set(p.x, 0, p.z);
  world.fx.add(group);
  bot = { name, x: p.x, z: p.z, target: null, life: 26, boost: boosted ? 5 : 0, hue, group, pop: 0.001 };
  state.robots.push(bot);
  spawnParticles(p.x, 0.3, p.z, "sparkle", 6);
  return bot;
}

function showBanner(text, kind = "vacuum") {
  ui.banner.className = `event-banner ${kind} show`;
  ui.banner.textContent = text;
  state.bannerTimer = 2.2;
}

function celebrate() {
  if (state.celebrating > 0) return;
  state.celebrating = 2.2;
  for (let i = 0; i < 60; i++) {
    spawnParticles(rand(-8, 8), rand(1.5, 4), rand(-12, 6), "confetti", 1, pick([
      "#ff5252", "#ffd740", "#69f0ae", "#40c4ff", "#e040fb", "#fff",
    ]));
  }
  showBanner("MARKET TERTEMİZ!  Seviye +1", "levelup");
  sfx.fanfare();
  pushFeed("✨ Market tertemiz!");
}

function addScore(name, kind, pts) {
  if (!name) return;
  let rec = state.scores.get(name);
  if (!rec) {
    rec = { name, clean: 0, chaos: 0 };
    state.scores.set(name, rec);
  }
  rec[kind] += pts;
  state.hudDirty = true;
}
function pushFeed(text) {
  state.feed.unshift(text);
  if (state.feed.length > 4) state.feed.pop();
  state.hudDirty = true;
}
function onLike(username, likeCount = 1) {
  const n = Math.max(1, Number(likeCount) || 1);
  const p = randomFloorPoint();
  const amount = 3 + Math.min(12, n * 0.6);
  cleanNearest(p.x, p.z, amount, username, 4.5);
  spawnParticles(p.x, 0.25, p.z, "sparkle", 5, "#fff59d");
  if (n >= 8) cleanAllInRadius(0, -2, 2.5, 2, username);
  addScore(username, "clean", Math.max(1, Math.round(n * 0.8)));
  pushFeed(`❤️ ${username} +${n}`);
  sfx.pop();
  maybeLevelUp();
}

function onChat(username, comment = "") {
  const text = String(comment).toLocaleLowerCase("tr");
  const isChaos = CHAOS_WORDS.some((w) => text.includes(w));
  const isClean = CLEAN_WORDS.some((w) => text.includes(w));
  if (isChaos) {
    const m = spawnMess(pick(["milk", "juice", "trash", "prints"]), randomFloorPoint());
    spawnParticles(m.x, 0.2, m.z, "sparkle", 8, "#90caf9");
    addScore(username, "chaos", 10);
    pushFeed(`💥 ${username}: ${comment}`);
    sfx.splash();
    recomputeClean();
    return;
  }
  spawnRobot(username, isClean);
  if (isClean) {
    addScore(username, "clean", 5);
    pushFeed(`🧹 ${username} hızlandı`);
  } else {
    pushFeed(`💬 ${username}: ${comment}`);
  }
  sfx.click();
  maybeLevelUp();
}

function onGift(username, giftName, diamondCount, amountUsd = 0) {
  const diamonds = Number(diamondCount) || 1;
  const usd = Number(amountUsd) || 0;
  if (diamonds >= CHAOS_DIAMONDS || usd >= CHAOS_USD) chaosEvent(username, giftName);
  else vacuumEvent(username, giftName);
}

function vacuumEvent(username, giftName) {
  clearVacuum();
  const group = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.7, 3.6, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x4fc3ff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  beam.position.y = 1.8;
  group.add(beam);
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 3.8, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  core.position.y = 1.9;
  group.add(core);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.06, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0x80d8ff,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  group.add(ring);
  group.position.set(-13, 0, -6);
  world.fx.add(group);
  state.vacuum = { group, x: -13, speed: 7.2, user: username, ring, beam };
  showBanner(`⚡ SÜPER VAKUM!  @${username}`, "vacuum");
  pushFeed(`⚡ ${username} — ${giftName || "Süper Vakum"}`);
  addScore(username, "clean", 28);
  sfx.vacuum();
}

function clearVacuum() {
  if (state.vacuum?.group) world.fx.remove(state.vacuum.group);
  state.vacuum = null;
}

function chaosEvent(username, giftName) {
  state.shake = 0.6;
  showBanner(`💥 KAOS! SÜT DÖKÜLDÜ!  @${username}`, "chaos");
  pushFeed(`💥 ${username} — ${giftName || "Kaos"}`);
  addScore(username, "chaos", 40);
  sfx.splash();
  for (let i = 0; i < 3; i++) spawnMess("milk");
  spawnMess("juice");
  spawnMess("prints");
  spawnMess("trash");
  for (let k = 0; k < 10; k++) {
    const typ = pick(["box", "can"]);
    const mesh = typ === "box"
      ? new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.12), mat({ color: pick([0xe53935, 0xfb8c00, 0x3949ab]), roughness: 0.5 }))
      : new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10), mat({ color: pick([0xe53935, 0x1e88e5]), roughness: 0.25, metalness: 0.6 }));
    mesh.position.set(rand(-10, 10), rand(1.2, 2.1), rand(-16, -4));
    mesh.castShadow = true;
    world.fx.add(mesh);
    state.fallers.push({
      mesh, typ,
      vx: rand(-1.5, 1.5),
      vy: rand(1, 3),
      vz: rand(-1, 2),
      spin: new THREE.Vector3(rand(-6, 6), rand(-6, 6), rand(-6, 6)),
    });
  }
  recomputeClean();
}

function maybeLevelUp() {
  recomputeClean();
  if (state.cleanliness >= 99.4 && state.celebrating <= 0) {
    state.cleanliness = 100;
    state.hudDirty = true;
    celebrate();
  }
}

function update(dt) {
  state.t += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
  if (state.bannerTimer > 0) {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) {
      ui.banner.classList.remove("show");
      ui.banner.classList.add("hide");
    }
  }
  if (state.celebrating > 0) {
    state.celebrating -= dt;
    if (state.celebrating <= 0) startWave(state.level + 1, 30);
  }
  if (world.beltTex) world.beltTex.offset.x += dt * 0.35;

  for (const p of state.particles) {
    p.life -= dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.mesh.rotation.z += p.spin * dt;
    if (p.type === "bubble" || p.type === "sparkle") p.vy += 1.2 * dt;
    else if (p.type === "confetti") p.vy -= 5.5 * dt;
    else p.vy -= 2 * dt;
    if (p.mesh.material && p.mesh.material.opacity != null) {
      p.mesh.material.opacity = clamp(p.life * 1.4, 0, 1);
    }
  }
  const keep = [];
  for (const p of state.particles) {
    if (p.life > 0) keep.push(p);
    else world.fx.remove(p.mesh);
  }
  state.particles = keep;

  for (const f of state.fallers) {
    f.vy -= 9.5 * dt;
    f.mesh.position.x += f.vx * dt;
    f.mesh.position.y += f.vy * dt;
    f.mesh.position.z += f.vz * dt;
    f.mesh.rotation.x += f.spin.x * dt;
    f.mesh.rotation.y += f.spin.y * dt;
    f.mesh.rotation.z += f.spin.z * dt;
    if (f.mesh.position.y <= 0.08) {
      f.mesh.position.y = 0.08;
      spawnMess(f.typ === "box" ? "box" : "cans", { x: f.mesh.position.x, z: f.mesh.position.z });
      spawnParticles(f.mesh.position.x, 0.2, f.mesh.position.z, "sparkle", 5);
      world.fx.remove(f.mesh);
      f.dead = true;
      recomputeClean();
    }
  }
  state.fallers = state.fallers.filter((f) => !f.dead);

  if (state.vacuum) {
    const v = state.vacuum;
    v.x += v.speed * dt;
    v.group.position.x = v.x;
    v.group.position.z = -6 + Math.sin(state.t * 1.3) * 0.3;
    if (v.ring) v.ring.rotation.z += dt * 8;
    if (v.beam) v.beam.rotation.y += dt * 4;
    spawnParticles(v.x, 0.3, v.group.position.z, "sparkle", 2, "#80d8ff");
    spawnParticles(v.x, 0.8, v.group.position.z, "foam", 1, "#e0f7ff");
    for (const m of [...state.messes]) {
      if (Math.abs(m.x - v.x) < 1.1 && Math.abs(m.z - v.group.position.z) < 12) {
        cleanMess(m, 10, v.user);
      }
    }
    if (v.x > 13.5) {
      clearVacuum();
      maybeLevelUp();
    }
  }

  for (const r of state.robots) {
    r.life -= dt;
    if (r.boost > 0) r.boost -= dt;
    if (r.pop < 1) r.pop = Math.min(1, r.pop + dt * 6);
    r.group.scale.setScalar(r.pop);

    if (!r.target || r.target.hp <= 0 || !state.messes.includes(r.target)) {
      let best = null, bestD = Infinity;
      for (const m of state.messes) {
        const d = (m.x - r.x) ** 2 + (m.z - r.z) ** 2;
        if (d < bestD) { bestD = d; best = m; }
      }
      r.target = best;
    }
    const speed = r.boost > 0 ? 2.6 : 1.55;
    let moving = 0;
    if (r.target) {
      const dx = r.target.x - r.x;
      const dz = r.target.z - r.z;
      const dist = Math.hypot(dx, dz) || 1;
      if (dist < 0.55) {
        cleanMess(r.target, (r.boost > 0 ? 18 : 10) * dt, r.name);
        if (Math.random() < 0.25) spawnParticles(r.x, 0.12, r.z, "foam", 1);
      } else {
        const nx = r.x + (dx / dist) * speed * dt;
        const nz = r.z + (dz / dist) * speed * dt;
        if (walkable(nx, nz)) { r.x = nx; r.z = nz; }
        else if (walkable(nx, r.z)) r.x = nx;
        else if (walkable(r.x, nz)) r.z = nz;
        else r.target = null;
        r.group.rotation.y = Math.atan2(dx, dz);
        moving = speed;
      }
    }
    r.x = clamp(r.x, -12.2, 12.2);
    r.z = clamp(r.z, -20, 10);
    r.group.position.set(r.x, 0, r.z);
    const ud = r.group.userData;
    if (ud.brush) ud.brush.rotation.y += dt * (10 + (r.boost > 0 ? 8 : 0));
    if (ud.mop) ud.mop.rotation.y += dt * 6;
    if (ud.wheels) for (const w of ud.wheels) w.rotation.x += moving * dt * 6;
    if (ud.led) ud.led.material.emissiveIntensity = r.boost > 0 ? 2.2 : 1.2 + Math.sin(state.t * 6) * 0.3;
  }
  const alive = [];
  for (const r of state.robots) {
    if (r.life > 0) alive.push(r);
    else world.fx.remove(r.group);
  }
  state.robots = alive;

  if (state.demo) updateDemo(dt);
  updateCamera();
}

function updateDemo(dt) {
  const d = state.demoAcc;
  d.like += dt; d.chat += dt; d.small += dt; d.big += dt;
  if (d.like >= state.demoNext.like) {
    d.like = 0;
    state.demoNext.like = rand(0.45, 1.8);
    onLike(pick(NAMES), irand(3, 14));
  }
  if (d.chat >= state.demoNext.chat) {
    d.chat = 0;
    state.demoNext.chat = rand(1.6, 4.2);
    onChat(pick(NAMES), pick(DEMO_COMMENTS));
  }
  if (d.small >= state.demoNext.small) {
    d.small = 0;
    state.demoNext.small = rand(9, 16);
    onGift(pick(NAMES), "Gül", 5, 0);
  }
  if (d.big >= state.demoNext.big) {
    d.big = 0;
    state.demoNext.big = rand(22, 36);
    onGift(pick(NAMES), "Aslan", 20, 0);
  }
}

function updateCamera() {
  const t = state.t;
  const breath = 0.32;
  const ox = Math.sin(t * 0.23) * breath;
  const oy = Math.sin(t * 0.17) * 0.16;
  const oz = Math.cos(t * 0.2) * 0.28;
  let sx = 0, sy = 0, sz = 0;
  if (state.shake > 0) {
    const m = state.shake * 0.35;
    sx = (Math.random() - 0.5) * m;
    sy = (Math.random() - 0.5) * m;
    sz = (Math.random() - 0.5) * m;
  }
  world.camera.position.set(
    world.camBase.x + ox + sx,
    world.camBase.y + oy + sy,
    world.camBase.z + oz + sz
  );
  world.camera.lookAt(world.camTarget.x + ox * 0.3, world.camTarget.y, world.camTarget.z);
}

function render() {
  world.renderer.render(world.scene, world.camera);
  if (state.hudDirty) syncHud();
}

function loop() {
  const dt = Math.min(0.05, world.clock.getDelta());
  update(dt);
  render();
  requestAnimationFrame(loop);
}
function syncHud() {
  state.hudDirty = false;
  const pct = Math.round(state.cleanliness);
  ui.cleanPct.textContent = `${pct}%`;
  ui.cleanFill.style.width = `${pct}%`;
  ui.levelBadge.textContent = `Seviye ${state.level}`;
  const recs = [...state.scores.values()];
  const topClean = recs.filter((r) => r.clean > 0).sort((a, b) => b.clean - a.clean).slice(0, 3);
  const topChaos = recs.filter((r) => r.chaos > 0).sort((a, b) => b.chaos - a.chaos).slice(0, 3);
  ui.cleanBoard.innerHTML = topClean.length
    ? topClean.map((r, i) => `<li><span>${i + 1}. ${esc(r.name)}</span><span class="pts">${Math.round(r.clean)}</span></li>`).join("")
    : `<li><span>—</span></li>`;
  ui.chaosBoard.classList.add("chaos");
  ui.chaosBoard.innerHTML = topChaos.length
    ? topChaos.map((r, i) => `<li><span>${i + 1}. ${esc(r.name)}</span><span class="pts">${Math.round(r.chaos)}</span></li>`).join("")
    : `<li><span>—</span></li>`;
  ui.feedList.innerHTML = state.feed.map((t) => `<li>${esc(t)}</li>`).join("");
}
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function setStatus(opts = {}) {
  const connected = Boolean(opts.connected);
  state.connected = connected;
  if (opts.platform !== undefined) state.platform = opts.platform;
  if (opts.message) state.statusMessage = opts.message;
  const msg = opts.message || "";
  const connecting = /bağlanılıyor|aranıyor/i.test(msg);
  const failed = /başarısız|hata|bulunamadı|gerekli|geçerli|kesildi|sona erdi/i.test(msg) && !connected;
  ui.statusPill.classList.remove("connected", "connecting", "error");
  let label = "Demo";
  if (connected && state.platform === "tiktok") label = "TikTok";
  else if (connected && state.platform === "youtube") label = "YouTube";
  else if (connecting) label = state.platform === "youtube" ? "YouTube" : "TikTok";
  else if (state.demo) label = "Demo";
  else label = "Hazır";
  if (connected) ui.statusPill.classList.add("connected");
  else if (connecting) ui.statusPill.classList.add("connecting");
  else if (failed) ui.statusPill.classList.add("error");
  ui.statusText.textContent = label;
  if (ui.connStatus) ui.connStatus.textContent = msg || (connected ? "Bağlandı" : "Bağlı değil");
}

const socket = window.io ? window.io({ transports: ["websocket", "polling"] }) : null;

function bindSocket() {
  if (!socket) {
    ui.connStatus.textContent = "Sunucu soketi yok — yalnızca demo kullanılabilir";
    return;
  }
  socket.on("connect", () => { if (!state.connected) setStatus({ message: "Sunucu hazır" }); });
  socket.on("disconnect", () => {
    if (state.connected) setStatus({ connected: false, message: "Sunucu bağlantısı kesildi" });
  });
  socket.on("status", (s) => setStatus(s || {}));
  socket.on("like", (e) => onLike(e.username || "izleyici", e.likeCount || 1));
  socket.on("chat", (e) => onChat(e.username || "izleyici", e.comment || ""));
  socket.on("gift", (e) => onGift(e.username || "izleyici", e.giftName || "Hediye", e.diamondCount || 1, e.amountUsd || 0));
}

function setTab(name) {
  state.platformTab = name;
  ui.tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  ui.panelTiktok.hidden = name !== "tiktok";
  ui.panelYoutube.hidden = name !== "youtube";
  try { localStorage.setItem("mt.tab", name); } catch {}
}
function openSettings() { ui.overlay.hidden = false; sfx.click(); }
function closeSettings() { ui.overlay.hidden = true; }
function saveFields() {
  try {
    localStorage.setItem("mt.tiktokUser", ui.tiktokUser.value);
    localStorage.setItem("mt.youtubeUrl", ui.youtubeUrl.value);
    localStorage.setItem("mt.youtubeKey", ui.youtubeKey.value);
    localStorage.setItem("mt.sound", sfx.enabled ? "1" : "0");
    localStorage.setItem("mt.demo", state.demo ? "1" : "0");
  } catch {}
}
function loadFields() {
  try {
    ui.tiktokUser.value = localStorage.getItem("mt.tiktokUser") || "";
    ui.youtubeUrl.value = localStorage.getItem("mt.youtubeUrl") || "";
    ui.youtubeKey.value = localStorage.getItem("mt.youtubeKey") || "";
    setTab(localStorage.getItem("mt.tab") || "tiktok");
    const sound = localStorage.getItem("mt.sound");
    if (sound != null) { sfx.enabled = sound !== "0"; ui.soundToggle.checked = sfx.enabled; }
    const demo = localStorage.getItem("mt.demo");
    if (demo === "1") {
      state.demo = true;
      ui.demoToggle.checked = true;
      setStatus({ message: "Demo açık" });
    }
  } catch {}
}
function connectLive() {
  if (!socket) { ui.connStatus.textContent = "Sunucuya bağlanılamadı"; return; }
  if (state.platformTab === "tiktok") {
    const username = ui.tiktokUser.value.trim();
    if (!username) { ui.connStatus.textContent = "TikTok kullanıcı adı girin"; return; }
    setStatus({ platform: "tiktok", connected: false, message: "Bağlanılıyor…" });
    socket.emit("start", { platform: "tiktok", username });
  } else {
    const url = ui.youtubeUrl.value.trim();
    const apiKey = ui.youtubeKey.value.trim();
    if (!url) { ui.connStatus.textContent = "YouTube yayın linki veya video ID girin"; return; }
    setStatus({ platform: "youtube", connected: false, message: "Bağlanılıyor…" });
    socket.emit("start", { platform: "youtube", url, apiKey });
  }
  saveFields();
}
function disconnectLive() {
  if (socket) socket.emit("stop");
  setStatus({ platform: null, connected: false, message: "Bağlantı kapatıldı" });
}
function bindUi() {
  ui.gearBtn.addEventListener("click", openSettings);
  ui.closeSettings.addEventListener("click", closeSettings);
  ui.overlay.addEventListener("click", (e) => { if (e.target === ui.overlay) closeSettings(); });
  ui.tabs.forEach((t) => t.addEventListener("click", () => setTab(t.dataset.tab)));
  ui.connectBtn.addEventListener("click", connectLive);
  ui.disconnectBtn.addEventListener("click", disconnectLive);
  ui.soundToggle.addEventListener("change", () => {
    sfx.enabled = ui.soundToggle.checked;
    if (sfx.enabled) sfx.ensure();
    saveFields();
  });
  ui.demoToggle.addEventListener("change", () => {
    state.demo = ui.demoToggle.checked;
    if (state.demo && !state.connected) setStatus({ message: "Demo açık" });
    else if (!state.demo && !state.connected) setStatus({ message: "Hazır" });
    saveFields();
  });
  document.querySelectorAll("[data-test]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.ensure();
      const t = btn.dataset.test;
      if (t === "like") onLike(pick(NAMES), 10);
      else if (t === "chat") onChat(pick(NAMES), pick(["süpür", "temizle", "sil şunu", "helal olsun"]));
      else if (t === "gift-small") onGift(pick(NAMES), "Gül", 5);
      else if (t === "gift-big") onGift(pick(NAMES), "Aslan", 20);
    });
  });
  document.addEventListener("pointerdown", () => sfx.ensure(), { once: true });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSettings(); });
}

function seedPreview() {
  const params = new URLSearchParams(location.search);
  if (params.get("preview") !== "1") return;
  state.demo = true;
  ui.demoToggle.checked = true;
  setStatus({ message: "Demo açık" });
  startWave(2, 40);
  const spots = [
    { name: "Elif", x: -5.4, z: 0.6, boost: true },
    { name: "Burak", x: 0.2, z: 4.2, boost: false },
    { name: "Zeynep", x: 5.6, z: 1.1, boost: true },
    { name: "Mehmet", x: -1.8, z: 5.4, boost: false },
  ];
  spots.forEach((s, i) => {
    const bot = spawnRobot(s.name, s.boost);
    bot.x = s.x; bot.z = s.z; bot.pop = 1;
    bot.group.position.set(s.x, 0, s.z);
    bot.group.scale.setScalar(1);
    addScore(s.name, "clean", 48 - i * 9);
  });
  addScore("Ayşe", "chaos", 50);
  addScore("Can", "chaos", 22);
  pushFeed("❤️ Elif +10");
  pushFeed("💬 Burak: süpür şunu");
  pushFeed("⚡ Zeynep — Gül");
  pushFeed("💥 Ayşe — Aslan");
  state.demoAcc = { like: 0, chat: 0, small: -30, big: -40 };
  state.demoNext = { like: 0.9, chat: 2.4, small: 20, big: 40 };
}

function boot() {
  try {
    initThree();
    buildStore();
  } catch (err) {
    console.error("WebGL başlatılamadı", err);
    const msg = document.createElement("div");
    msg.style.cssText = "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font:700 16px Nunito,sans-serif;text-align:center;padding:24px;z-index:5";
    msg.textContent = "3D sahne yüklenemedi. Lütfen tarayıcıda WebGL’in açık olduğundan emin olun.";
    document.getElementById("app").appendChild(msg);
  }
  loadFields();
  bindUi();
  bindSocket();
  startWave(1, 28);
  seedPreview();
  syncHud();
  window.MarketGame = {
    onLike, onChat, onGift, state, world, spawnRobot, startWave, spawnMess, vacuumEvent, chaosEvent, update, render,
  };
  requestAnimationFrame(loop);
}

boot();
