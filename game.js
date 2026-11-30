import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const canvas = document.getElementById("game");
const el = {
  statusLine: document.getElementById("statusLine"),
  levelVal: document.getElementById("levelVal"),
  cleanVal: document.getElementById("cleanVal"),
  cleanBar: document.getElementById("cleanBar"),
  scoreVal: document.getElementById("scoreVal"),
  eventBanner: document.getElementById("eventBanner"),
  feed: document.getElementById("feed"),
  settings: document.getElementById("settings"),
  settingsBtn: document.getElementById("settingsBtn"),
  closeSettings: document.getElementById("closeSettings"),
  platform: document.getElementById("platform"),
  handle: document.getElementById("handle"),
  connectBtn: document.getElementById("connectBtn"),
  disconnectBtn: document.getElementById("disconnectBtn"),
  autoDemo: document.getElementById("autoDemo"),
  settingsMsg: document.getElementById("settingsMsg"),
  soundPill: document.getElementById("soundPill"),
};

const STORE = "Zeyd Süper Market";
const MAX_ROBOTS = 8;
const MAX_MESSES = 22;
const MAX_PARTICLES = 220;
const MAX_FALLERS = 80;
const HW = 10.2;
const Z_BACK = -18.4;
const Z_FRONT = 6.6;
const CEIL_Y = 6.85;

const AISLE_X = [-2.05, 1.85, 5.55];
const SHELF_HALF_W = 0.58;
const SHELF_Z0 = -14.6;
const SHELF_Z1 = 1.15;
const SHELF_LEN = SHELF_Z1 - SHELF_Z0;
const SHELF_Y = [0.42, 0.98, 1.54, 2.10, 2.66];

const OUTFITS = [
  { top: 0xc62828, bottom: 0x212121, shoes: 0x111111, hair: 0x1a120c, skin: 0xe8be9c, accent: 0x1a1a1a },
  { top: 0x6d4c41, bottom: 0x2a2a2a, shoes: 0x3e2723, hair: 0x3b2218, skin: 0xc68642, accent: 0x5d4037 },
  { top: 0x1a237e, bottom: 0x1565c0, shoes: 0xf5f5f5, hair: 0x111111, skin: 0xf1c27d, accent: 0x0d47a1 },
  { top: 0xe91e8c, bottom: 0xf4d06f, shoes: 0x222222, hair: 0xb5651d, skin: 0xffe0bd, accent: 0xad1457, shorts: true },
  { top: 0x2e7d32, bottom: 0x37474f, shoes: 0xc62828, hair: 0x4a3120, skin: 0xddb892, accent: 0x1b5e20 },
  { top: 0xff8a65, bottom: 0x455a64, shoes: 0xeeeeee, hair: 0xf3d28c, skin: 0xffe0bd, accent: 0xef6c00 },
  { top: 0x6a1b9a, bottom: 0x212121, shoes: 0x000000, hair: 0x1c1c1c, skin: 0xc68642, accent: 0x4a148c },
  { top: 0x00838f, bottom: 0x5d4037, shoes: 0xffeb3b, hair: 0x6d4c41, skin: 0xe0ac69, accent: 0x006064 },
];

const state = {
  running: true,
  level: 1,
  score: 0,
  cleanliness: 100,
  waveDirt: 0,
  robots: [],
  messes: [],
  particles: [],
  fallers: [],
  vacuum: null,
  connected: false,
  platform: null,
  handle: "",
  lastError: null,
  autoDemo: false,
  demoT: 0,
  demoAcc: 0,
  bannerT: 0,
  time: 0,
  fps: 60,
  frames: 0,
  fpsT: 0,
  camShake: 0,
  zoomKick: 0,
  feed: [],
};

const world = {
  renderer: null,
  scene: null,
  camera: null,
  clock: null,
  env: null,
  tmpM: new THREE.Matrix4(),
  tmpP: new THREE.Vector3(),
  tmpQ: new THREE.Quaternion(),
  tmpS: new THREE.Vector3(),
  tmpE: new THREE.Euler(),
  tmpC: new THREE.Color(),
  camBase: new THREE.Vector3(8.35, 5.18, 11.15),
  camTarget: new THREE.Vector3(0.55, 0.16, -5.15),
  look: new THREE.Vector3(),
  inst: {},
  humans: {},
  particles: null,
  sparkles: null,
  fallers: null,
  nameSprites: [],
  bubbleSprites: [],
};

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function rand(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
function hashName(name) {
  let h = 0;
  const s = String(name || "izleyici");
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
function outfitFor(name) { return OUTFITS[hashName(name) % OUTFITS.length]; }
function hexCol(n) { return new THREE.Color(n); }

function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = opts.anisotropy ?? 8;
  t.wrapS = opts.wrapS ?? THREE.RepeatWrapping;
  t.wrapT = opts.wrapT ?? THREE.RepeatWrapping;
  if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
  t.needsUpdate = true;
  t.userData.canvas = c;
  return t;
}

/* -------------------- audio -------------------- */
const sfx = {
  ctx: null,
  master: null,
  unlocked: false,
  ambient: null,
  lastUnlockTry: 0,

  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.72;
    master.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
    return ctx;
  },

  async unlock() {
    const ctx = this.ensure();
    if (!ctx) return false;
    try {
      if (ctx.state === "suspended") await ctx.resume();
    } catch {}
    this.unlocked = ctx.state === "running";
    if (this.unlocked) this.startAmbient();
    updateSoundPill();
    return this.unlocked;
  },

  envGain(dur, peak, when) {
    const ctx = this.ctx;
    if (!ctx) return null;
    const g = ctx.createGain();
    const t0 = when ?? ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    g.connect(this.master);
    return { g, t0 };
  },

  tone(freq, dur, type = "sine", peak = 0.12, slide, when) {
    if (!this.unlocked || !this.ctx) return;
    const { g, t0 } = this.envGain(dur, peak, when);
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    o.connect(g);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  },

  noise(dur, peak = 0.08, hp = 600, when) {
    if (!this.unlocked || !this.ctx) return;
    const ctx = this.ctx;
    const n = Math.max(1, (ctx.sampleRate * dur) | 0);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = hp;
    const { g, t0 } = this.envGain(dur, peak, when);
    src.connect(f);
    f.connect(g);
    src.start(t0);
  },

  pop() { this.tone(520, 0.09, "triangle", 0.1, 180); this.noise(0.06, 0.05, 900); },
  sparkle() {
    for (let i = 0; i < 4; i++) this.tone(900 + i * 220, 0.12, "sine", 0.05, 1400 + i * 80, this.ctx.currentTime + i * 0.04);
  },
  chime() {
    this.tone(523, 0.22, "sine", 0.09);
    this.tone(659, 0.28, "sine", 0.08, null, this.ctx.currentTime + 0.05);
    this.tone(784, 0.35, "sine", 0.07, null, this.ctx.currentTime + 0.1);
  },
  vacuum() {
    this.noise(0.55, 0.1, 400);
    this.tone(140, 0.5, "sawtooth", 0.05, 90);
  },
  splash() { this.noise(0.22, 0.12, 300); this.tone(220, 0.16, "triangle", 0.06, 80); },
  fanfare() {
    const t = this.ctx?.currentTime || 0;
    [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.28, "triangle", 0.08, null, t + i * 0.09));
  },
  click() { this.tone(880, 0.05, "square", 0.04); },
  chatPop() { this.tone(740, 0.08, "sine", 0.06, 980); },

  startAmbient() {
    if (!this.unlocked || !this.ctx || this.ambient) return;
    const ctx = this.ctx;
    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.4;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 480;
    const g = ctx.createGain();
    g.gain.value = 0.028;
    const hum = ctx.createOscillator();
    hum.type = "sine";
    hum.frequency.value = 78;
    const hg = ctx.createGain();
    hg.gain.value = 0.012;
    src.connect(f); f.connect(g); g.connect(this.master);
    hum.connect(hg); hg.connect(this.master);
    src.start();
    hum.start();
    this.ambient = { src, hum, g };
  },

  stopAmbient() {
    if (!this.ambient) return;
    try { this.ambient.src.stop(); this.ambient.hum.stop(); } catch {}
    this.ambient = null;
  },
};

function updateSoundPill() {
  const b = el.soundPill;
  if (!b) return;
  if (!sfx.unlocked) {
    b.textContent = "🔇 Sesi Aç";
    b.className = "sound-pill locked";
  } else {
    b.textContent = "🔊 Ses Açık";
    b.className = "sound-pill on";
    setTimeout(() => { if (sfx.unlocked) b.classList.add("dim"); }, 2200);
  }
}


/* -------------------- textures -------------------- */
function makeFloorTextures() {
  const map = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#c5c1b8";
    ctx.fillRect(0, 0, w, h);
    const tiles = 2;
    const tw = w / tiles;
    const gutter = 9;
    for (let y = 0; y < tiles; y++) {
      for (let x = 0; x < tiles; x++) {
        const x0 = x * tw + gutter;
        const y0 = y * tw + gutter;
        const twi = tw - gutter * 2;
        const g = ctx.createLinearGradient(x0, y0, x0 + twi, y0 + twi);
        const tint = 248 + ((x * 3 + y * 5) % 5);
        g.addColorStop(0, `rgb(${tint},${tint - 1},${tint - 3})`);
        g.addColorStop(0.5, `rgb(${tint - 2},${tint - 2},${tint - 4})`);
        g.addColorStop(1, `rgb(${tint - 4},${tint - 3},${tint - 6})`);
        ctx.fillStyle = g;
        ctx.fillRect(x0, y0, twi, twi);
        // subtle marble veins
        ctx.globalAlpha = 0.16;
        for (let i = 0; i < 18; i++) {
          ctx.strokeStyle = i % 3 === 0 ? "#c9c6bf" : "#d8d5ce";
          ctx.lineWidth = 0.8 + (i % 4) * 0.4;
          ctx.beginPath();
          let px = x0 + ((i * 73 + x * 40) % twi);
          let py = y0 + 4;
          ctx.moveTo(px, py);
          for (let k = 0; k < 8; k++) {
            px += (Math.sin(i * 1.7 + k) * 18) + 6;
            py += twi / 8;
            ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 0.08;
        for (let i = 0; i < 40; i++) {
          ctx.fillStyle = i % 2 ? "#ffffff" : "#cfcbc3";
          ctx.beginPath();
          ctx.arc(x0 + Math.random() * twi, y0 + Math.random() * twi, Math.random() * 1.6, 0, 6.28);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
  }, { repeat: [11, 10], anisotropy: 8 });
  const rough = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#d8d8d8";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ececec";
    const tiles = 2, tw = w / tiles, gutter = 3;
    for (let y = 0; y < tiles; y++) for (let x = 0; x < tiles; x++) {
      ctx.fillRect(x * tw + gutter, y * tw + gutter, tw - gutter * 2, tw - gutter * 2);
    }
  }, { repeat: [11, 10] });
  rough.colorSpace = THREE.NoColorSpace;
  return { map, rough };
}

function makeCityBackdrop() {
  return canvasTex(2048, 1024, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, "#9ec9f0");
    sky.addColorStop(0.45, "#c5dff6");
    sky.addColorStop(1, "#e8f2fb");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // sun glow
    const sun = ctx.createRadialGradient(w * 0.72, h * 0.18, 10, w * 0.72, h * 0.18, 260);
    sun.addColorStop(0, "rgba(255,248,220,0.95)");
    sun.addColorStop(0.3, "rgba(255,236,180,0.45)");
    sun.addColorStop(1, "rgba(255,236,180,0)");
    ctx.fillStyle = sun;
    ctx.beginPath(); ctx.arc(w * 0.72, h * 0.18, 260, 0, 6.28); ctx.fill();
    // distant hills
    ctx.fillStyle = "#8fb89a";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.58);
    ctx.quadraticCurveTo(w * 0.25, h * 0.48, w * 0.5, h * 0.56);
    ctx.quadraticCurveTo(w * 0.75, h * 0.62, w, h * 0.52);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
    // buildings
    const buildings = [
      { x: 40, w: 180, h: 420, c: "#d9d3c7" },
      { x: 200, w: 150, h: 520, c: "#c8b8a4" },
      { x: 340, w: 220, h: 380, c: "#ece6db" },
      { x: 540, w: 160, h: 470, c: "#b9c3c8" },
      { x: 690, w: 250, h: 350, c: "#e2d4c0" },
      { x: 920, w: 190, h: 500, c: "#cfc6b8" },
      { x: 1100, w: 210, h: 410, c: "#dfe4e8" },
      { x: 1290, w: 170, h: 560, c: "#c3b09a" },
      { x: 1450, w: 230, h: 390, c: "#ece8e1" },
      { x: 1660, w: 180, h: 450, c: "#b7c0b4" },
      { x: 1820, w: 200, h: 330, c: "#ddd4c6" },
    ];
    const groundY = h * 0.72;
    for (const b of buildings) {
      const y = groundY - b.h;
      ctx.fillStyle = b.c;
      ctx.fillRect(b.x, y, b.w, b.h);
      // windows
      ctx.fillStyle = "rgba(255, 246, 210, 0.85)";
      const cols = Math.max(3, (b.w / 28) | 0);
      const rows = Math.max(5, (b.h / 32) | 0);
      const m = 10;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wx = b.x + m + c * ((b.w - m * 2) / cols);
          const wy = y + 16 + r * ((b.h - 30) / rows);
          if (Math.random() > 0.12) ctx.fillRect(wx, wy, 10, 14);
        }
      }
      // roof trim
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(b.x, y, b.w, 8);
    }
    // trees
    function tree(x, baseY, s) {
      ctx.fillStyle = "#6b4a2b";
      ctx.fillRect(x - 5 * s, baseY - 40 * s, 10 * s, 40 * s);
      ctx.fillStyle = "#3d8a4a";
      ctx.beginPath(); ctx.arc(x, baseY - 58 * s, 28 * s, 0, 6.28); ctx.fill();
      ctx.fillStyle = "#4ca35a";
      ctx.beginPath(); ctx.arc(x - 16 * s, baseY - 48 * s, 20 * s, 0, 6.28); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 16 * s, baseY - 50 * s, 18 * s, 0, 6.28); ctx.fill();
    }
    for (let i = 0; i < 16; i++) tree(60 + i * 128 + (i % 3) * 20, groundY, 1.1 + (i % 4) * 0.15);
    // sidewalk + street
    ctx.fillStyle = "#cfc9c0";
    ctx.fillRect(0, groundY, w, 36);
    ctx.fillStyle = "#8a8f96";
    ctx.fillRect(0, groundY + 36, w, h - groundY - 36);
    ctx.fillStyle = "#d6d3cc";
    ctx.fillRect(0, groundY + 36, w, 6);
    // lane dashes
    ctx.fillStyle = "#f2e27a";
    for (let x = 0; x < w; x += 70) ctx.fillRect(x, groundY + 90, 36, 6);
    // storefronts at street level
    const shops = [
      { x: 80, label: "CAFE", color: "#c45c4a", awn: "#d96b58" },
      { x: 420, label: "BOOKS", color: "#3d6b8a", awn: "#4e88ad" },
      { x: 820, label: "BAKERY", color: "#c9a227", awn: "#e0b83a" },
      { x: 1220, label: "FLORA", color: "#3d8f62", awn: "#4cae78" },
      { x: 1620, label: "ATELIER", color: "#7a4e8c", awn: "#9a68b0" },
    ];
    for (const sh of shops) {
      ctx.fillStyle = "#f3efe8";
      ctx.fillRect(sh.x, groundY - 150, 280, 150);
      ctx.fillStyle = sh.awn;
      ctx.fillRect(sh.x - 8, groundY - 168, 296, 28);
      ctx.fillStyle = "#1c242c";
      ctx.font = "bold 28px Segoe UI, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(sh.label, sh.x + 140, groundY - 146);
      ctx.fillStyle = "rgba(160, 210, 230, 0.7)";
      ctx.fillRect(sh.x + 16, groundY - 128, 110, 90);
      ctx.fillRect(sh.x + 154, groundY - 128, 110, 90);
      ctx.strokeStyle = "#2a3036";
      ctx.lineWidth = 6;
      ctx.strokeRect(sh.x + 16, groundY - 128, 110, 90);
      ctx.strokeRect(sh.x + 154, groundY - 128, 110, 90);
    }
    // a couple of cars as simple blocks
    const cars = [{ x: 200, c: "#c0392b" }, { x: 700, c: "#f4f4f4" }, { x: 1180, c: "#2c3e50" }, { x: 1600, c: "#e67e22" }];
    for (const car of cars) {
      const y = groundY + 70;
      ctx.fillStyle = car.c;
      ctx.fillRect(car.x, y, 120, 28);
      ctx.fillRect(car.x + 18, y - 22, 80, 22);
      ctx.fillStyle = "#9ad4ee";
      ctx.fillRect(car.x + 24, y - 18, 28, 16);
      ctx.fillRect(car.x + 64, y - 18, 28, 16);
    }
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, anisotropy: 8 });
}

function makeSignTexture() {
  return canvasTex(2048, 384, (ctx, w, h) => {
    ctx.fillStyle = "#f7f4ee";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#0f6b4c";
    ctx.fillRect(0, 0, w, 18);
    ctx.fillRect(0, h - 18, w, 18);
    ctx.fillStyle = "#0f6b4c";
    ctx.font = "bold 168px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Zeyd Süper Market", w / 2, h / 2 + 4);
    ctx.fillStyle = "#d4a017";
    ctx.fillRect(w * 0.18, h * 0.82, w * 0.64, 8);
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

function makeWoodTex() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#c48a4a";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const n = Math.sin(y * 0.15) * 8 + Math.sin(y * 0.41) * 4;
      ctx.fillStyle = y % 18 < 1 ? "#a56d38" : `rgba(90,50,18,${0.04 + (y % 7) * 0.01})`;
      ctx.fillRect(0, y, w, 1);
      if (y % 32 === 0) {
        ctx.fillStyle = "#8a5a2e";
        ctx.fillRect(0, y, w, 2);
      }
      ctx.fillStyle = "rgba(255,220,160,0.04)";
      ctx.fillRect(40 + n, y, 30, 1);
    }
  }, { anisotropy: 4 });
}

function makeMetalTex() {
  return canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#d8dce0");
    g.addColorStop(0.5, "#eceff1");
    g.addColorStop(1, "#c5cbd0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.05})`;
      ctx.fillRect(0, i * 6, w, 2);
    }
  });
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBarcode(ctx, x, y, w, h) {
  ctx.fillStyle = "#222";
  let px = x;
  while (px < x + w) {
    const bw = 1 + ((px * 7) % 3);
    ctx.fillRect(px, y, bw, h);
    px += bw + 1 + ((px * 3) % 2);
  }
}

function makeBoxLabel({ bg, stripe, brand, sub, icon, iconColor, stripe2 }) {
  return canvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    if (stripe) {
      ctx.fillStyle = stripe;
      ctx.fillRect(0, 0, w, 54);
    }
    if (stripe2) {
      ctx.fillStyle = stripe2;
      ctx.fillRect(0, h - 70, w, 70);
    }
    ctx.fillStyle = "#fff";
    ctx.font = "bold 36px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(brand, w / 2, stripe ? 38 : 44);
    // icon
    if (icon === "fruit") {
      ctx.fillStyle = iconColor || "#e53935";
      ctx.beginPath(); ctx.arc(w / 2, h * 0.42, 42, 0, 6.28); ctx.fill();
      ctx.fillStyle = "#2e7d32";
      ctx.beginPath(); ctx.ellipse(w / 2 + 10, h * 0.42 - 40, 14, 8, 0.5, 0, 6.28); ctx.fill();
    } else if (icon === "bowl") {
      ctx.fillStyle = iconColor || "#ffe082";
      ctx.beginPath(); ctx.arc(w / 2, h * 0.42, 40, 0, Math.PI, true); ctx.fill();
      ctx.fillStyle = "#fff8e1";
      ctx.fillRect(w / 2 - 40, h * 0.42 - 4, 80, 8);
    } else if (icon === "bean") {
      ctx.fillStyle = iconColor || "#5d4037";
      ctx.beginPath(); ctx.ellipse(w / 2, h * 0.44, 28, 40, 0.3, 0, 6.28); ctx.fill();
      ctx.fillStyle = "#3e2723";
      ctx.beginPath(); ctx.ellipse(w / 2 + 6, h * 0.42, 8, 30, 0.3, 0, 6.28); ctx.fill();
    } else if (icon === "chip") {
      ctx.fillStyle = iconColor || "#ffd54f";
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(w / 2 + (i - 2) * 16, h * 0.44 + (i % 2) * 10, 16, 10, 0.4, 0, 6.28);
        ctx.fill();
      }
    } else if (icon === "berry") {
      ctx.fillStyle = iconColor || "#e91e63";
      ctx.beginPath(); ctx.arc(w / 2, h * 0.44, 36, 0, 6.28); ctx.fill();
      ctx.fillStyle = "#ad1457";
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(w / 2 + Math.cos(i) * 14, h * 0.44 + Math.sin(i) * 12, 5, 0, 6.28);
        ctx.fill();
      }
      ctx.fillStyle = "#43a047";
      ctx.beginPath(); ctx.ellipse(w / 2, h * 0.44 - 34, 12, 7, 0, 0, 6.28); ctx.fill();
    } else if (icon === "cup") {
      ctx.fillStyle = iconColor || "#fff";
      ctx.fillRect(w / 2 - 28, h * 0.36, 56, 50);
      ctx.beginPath(); ctx.arc(w / 2, h * 0.36, 28, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = "#c62828";
      ctx.lineWidth = 6;
      ctx.strokeRect(w / 2 - 28, h * 0.36, 56, 50);
    } else if (icon === "cookie") {
      ctx.fillStyle = iconColor || "#d4a017";
      ctx.beginPath(); ctx.arc(w / 2, h * 0.44, 40, 0, 6.28); ctx.fill();
      ctx.fillStyle = "#5d4037";
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(w / 2 + Math.cos(i * 1.1) * 16, h * 0.44 + Math.sin(i * 1.7) * 16, 4, 0, 6.28);
        ctx.fill();
      }
    }
    ctx.fillStyle = stripe ? "#fff" : "#333";
    ctx.font = "bold 22px Segoe UI, system-ui, sans-serif";
    ctx.fillText(sub || "", w / 2, h * 0.72);
    drawBarcode(ctx, 40, h - 28, w - 80, 16);
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

function makeCanLabel({ bg, stripe, brand, sub }) {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = stripe || "#fff";
    ctx.fillRect(0, 70, w, 70);
    ctx.fillStyle = "#111";
    ctx.font = "bold 40px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(brand, w / 2, 105);
    ctx.font = "18px Segoe UI, system-ui, sans-serif";
    ctx.fillStyle = "#333";
    ctx.fillText(sub || "", w / 2, 150);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(0, 0, 18, h);
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

function makePriceTagTex() {
  return canvasTex(128, 32, (ctx, w, h) => {
    ctx.fillStyle = "#ffd000";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#c9a000";
    ctx.fillRect(0, 0, w, 3);
    ctx.fillRect(0, h - 3, w, 3);
    ctx.fillStyle = "#1a1a1a";
    ctx.font = "bold 14px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("12,90  •  24,50  •  8,75", w / 2, h / 2 + 1);
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, repeat: [8, 1] });
}


/* -------------------- three init + store -------------------- */
function matStd(params) {
  const m = new THREE.MeshStandardMaterial(params);
  return m;
}

function addShadow(mesh, receive = true, cast = true) {
  mesh.receiveShadow = receive;
  mesh.castShadow = cast;
  return mesh;
}

function instanced(geo, material, count, name) {
  const mesh = new THREE.InstancedMesh(geo, material, count);
  mesh.count = 0;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = name || "";
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (material.vertexColors) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  world.scene.add(mesh);
  return mesh;
}

function setInst(mesh, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, color) {
  world.tmpP.set(x, y, z);
  world.tmpE.set(rx, ry, rz);
  world.tmpQ.setFromEuler(world.tmpE);
  world.tmpS.set(sx, sy, sz);
  world.tmpM.compose(world.tmpP, world.tmpQ, world.tmpS);
  mesh.setMatrixAt(i, world.tmpM);
  if (color != null) mesh.setColorAt(i, world.tmpC.set(color));
}

function commitInst(mesh, count) {
  mesh.count = count;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

function initThree() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0xc5d6ea, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc5d6ea);
  scene.fog = new THREE.Fog(0xc8d8ea, 24, 48);

  const camera = new THREE.PerspectiveCamera(68, window.innerWidth / Math.max(1, window.innerHeight), 0.12, 80);
  camera.position.copy(world.camBase);
  camera.lookAt(world.camTarget);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  pmrem.dispose();

  world.renderer = renderer;
  world.scene = scene;
  world.camera = camera;
  world.env = env;
  world.clock = { _t: performance.now(), getDelta() { const n = performance.now(); const d = Math.min(0.1, (n - this._t) / 1000); this._t = n; return d; } };

  buildStore();
  buildHumans();
  buildParticles();

  window.addEventListener("resize", onResize, { passive: true });
  onResize();
}

function onResize() {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  world.camera.aspect = w / h;
  world.camera.updateProjectionMatrix();
  world.renderer.setSize(w, h, false);
  world.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
}

function buildStore() {
  const scene = world.scene;
  const floorTex = makeFloorTextures();
  const metalTex = makeMetalTex();
  const woodTex = makeWoodTex();
  const cityTex = makeCityBackdrop();
  const signTex = makeSignTexture();
  const tagTex = makePriceTagTex();

  // lights — bright daylight supermarket
  scene.add(new THREE.AmbientLight(0xffffff, 0.62));
  const hemi = new THREE.HemisphereLight(0xeaf3ff, 0xfff1e0, 0.78);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4e4, 2.35);
  sun.position.set(4.2, 11.5, -16.5);
  sun.target.position.set(0, 0, -2);
  scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 48;
  sun.shadow.camera.left = -20;
  sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xfffaf3, 0.45);
  fill.position.set(-8, 8, 10);
  scene.add(fill);

  const warm = new THREE.PointLight(0xffe8c8, 18, 28, 1.6);
  warm.position.set(0, 5.6, -2);
  scene.add(warm);

  // floor
  const floor = addShadow(new THREE.Mesh(
    new THREE.PlaneGeometry(HW * 2 + 1.2, 34),
    matStd({
      map: floorTex.map,
      roughnessMap: floorTex.rough,
      roughness: 0.22,
      metalness: 0.04,
      envMapIntensity: 0.85,
      color: 0xffffff,
    })
  ), true, false);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -2.2);
  scene.add(floor);

  // thin glossy film for marble reflections (very slight)
  const gloss = addShadow(new THREE.Mesh(
    new THREE.PlaneGeometry(HW * 2 + 1.2, 34),
    matStd({ color: 0xffffff, roughness: 0.08, metalness: 0.12, envMapIntensity: 1.1, transparent: true, opacity: 0.18 })
  ), true, false);
  gloss.rotation.x = -Math.PI / 2;
  gloss.position.set(0, 0.004, -2.2);
  scene.add(gloss);

  // side + front walls (bright clean)
  const wallMat = matStd({ color: 0xf4f2ee, roughness: 0.88, metalness: 0.02, envMapIntensity: 0.2 });
  const trimMat = matStd({ color: 0xe6e2db, roughness: 0.7, metalness: 0.05 });
  const kickMat = matStd({ color: 0xd8d4ce, roughness: 0.62, metalness: 0.04 });

  function wall(w, h, x, y, z, ry) {
    const m = addShadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), wallMat), true, true);
    m.position.set(x, y, z);
    m.rotation.y = ry || 0;
    scene.add(m);
    return m;
  }

  // left / right walls
  wall((Z_FRONT - Z_BACK) + 0.6, CEIL_Y, -HW, CEIL_Y / 2, (Z_FRONT + Z_BACK) / 2, Math.PI / 2);
  wall((Z_FRONT - Z_BACK) + 0.6, CEIL_Y, HW, CEIL_Y / 2, (Z_FRONT + Z_BACK) / 2, Math.PI / 2);
  // open entrance — no front pillars so the 3/4 camera can see crates and aisles
  // lintel
  const lintel = addShadow(new THREE.Mesh(new THREE.BoxGeometry(HW * 2, 0.7, 0.28), trimMat), true, true);
  lintel.position.set(0, CEIL_Y - 0.28, Z_FRONT);
  scene.add(lintel);

  // baseboards
  const kickL = addShadow(new THREE.Mesh(new THREE.BoxGeometry((Z_FRONT - Z_BACK), 0.14, 0.08), kickMat), true, false);
  kickL.position.set(-HW + 0.1, 0.07, (Z_FRONT + Z_BACK) / 2);
  kickL.rotation.y = Math.PI / 2;
  scene.add(kickL);
  const kickR = kickL.clone();
  kickR.position.x = HW - 0.1;
  scene.add(kickR);

  // brand stripe on side walls
  const stripeMat = matStd({ color: 0x0f6b4c, roughness: 0.5, metalness: 0.1 });
  for (const x of [-HW + 0.09, HW - 0.09]) {
    const s = addShadow(new THREE.Mesh(new THREE.BoxGeometry((Z_FRONT - Z_BACK) * 0.9, 0.18, 0.04), stripeMat), false, false);
    s.position.set(x, 3.15, (Z_FRONT + Z_BACK) / 2);
    s.rotation.y = Math.PI / 2;
    scene.add(s);
  }

  buildStorefront(cityTex, signTex);
  buildCeiling();
  buildAisles(metalTex, tagTex);
  buildCoolers();
  buildProduce(woodTex);
  buildCheckout(woodTex, metalTex);
  buildDecor(woodTex);
}

function buildStorefront(cityTex, signTex) {
  const scene = world.scene;
  const frameMat = matStd({ color: 0x1c1f24, roughness: 0.45, metalness: 0.55, envMapIntensity: 0.6 });
  const glassMat = matStd({
    color: 0xd8eef8,
    roughness: 0.06,
    metalness: 0.15,
    transparent: true,
    opacity: 0.22,
    envMapIntensity: 1.4,
    side: THREE.DoubleSide,
  });

  // backdrop city outside
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 16),
    matStd({ map: cityTex, roughness: 1, metalness: 0, envMapIntensity: 0, emissive: 0xffffff, emissiveMap: cityTex, emissiveIntensity: 0.28 })
  );
  backdrop.position.set(0, 4.2, Z_BACK - 4.6);
  scene.add(backdrop);

  // sidewalk outside
  const outsideFloor = addShadow(new THREE.Mesh(
    new THREE.PlaneGeometry(34, 6),
    matStd({ color: 0xb8b4ae, roughness: 0.85, metalness: 0 })
  ), true, false);
  outsideFloor.rotation.x = -Math.PI / 2;
  outsideFloor.position.set(0, -0.02, Z_BACK - 3);
  scene.add(outsideFloor);

  // window wall structure
  const transomH = 1.15;
  const winTop = CEIL_Y - 0.15;
  const winBot = 0.28;
  const glassH = winTop - transomH - winBot;
  const glassY = winBot + glassH / 2;

  const backWallTop = addShadow(new THREE.Mesh(
    new THREE.BoxGeometry(HW * 2 + 0.4, transomH, 0.22),
    matStd({ color: 0xf4f2ee, roughness: 0.86, metalness: 0.02 })
  ), true, true);
  backWallTop.position.set(0, winTop - transomH / 2, Z_BACK);
  scene.add(backWallTop);

  // fascia sign facing inward (camera sees it above the windows)
  const fascia = addShadow(new THREE.Mesh(
    new THREE.PlaneGeometry(10.6, 0.85),
    matStd({ map: signTex, roughness: 0.45, metalness: 0.08, envMapIntensity: 0.3, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.12 })
  ), false, false);
  fascia.position.set(0, winTop - transomH / 2, Z_BACK + 0.14);
  scene.add(fascia);

  // hanging interior sign closer to camera so the name is readable
  const hang = addShadow(new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 0.72, 0.08),
    matStd({ map: signTex, roughness: 0.4, metalness: 0.1, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.16 })
  ), false, true);
  hang.position.set(0, 4.55, -8.4);
  scene.add(hang);
  const hangBar = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.6, 0.04), matStd({ color: 0x9aa0a6, metalness: 0.6, roughness: 0.3 })), false, false);
  const hb1 = hangBar.clone(); hb1.position.set(-3.3, 5.45, -8.4); scene.add(hb1);
  const hb2 = hangBar.clone(); hb2.position.set(3.3, 5.45, -8.4); scene.add(hb2);

  // sill
  const sill = addShadow(new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 0.4, 0.28, 0.36), frameMat), true, true);
  sill.position.set(0, 0.14, Z_BACK + 0.05);
  scene.add(sill);

  // vertical / horizontal frames + glass panes
  const panes = 6;
  const totalW = HW * 2 - 0.4;
  const paneW = totalW / panes;
  const frameT = 0.08;
  let gi = 0, fi = 0;
  const glassMesh = instanced(new THREE.BoxGeometry(1, 1, 1), glassMat, panes * 2, "glass");
  const frameMesh = instanced(new THREE.BoxGeometry(1, 1, 1), frameMat, 80, "frames");

  // left/right end posts
  setInst(frameMesh, fi++, -totalW / 2, glassY, Z_BACK, frameT * 1.8, glassH + 0.2, 0.18); 
  setInst(frameMesh, fi++, totalW / 2, glassY, Z_BACK, frameT * 1.8, glassH + 0.2, 0.18);
  // mid posts + transom bar
  setInst(frameMesh, fi++, 0, winBot + glassH + 0.04, Z_BACK, totalW, 0.1, 0.16);

  for (let i = 0; i < panes; i++) {
    const x = -totalW / 2 + paneW * (i + 0.5);
    setInst(frameMesh, fi++, x - paneW / 2, glassY, Z_BACK, frameT, glassH, 0.16);
    // mid rail
    setInst(frameMesh, fi++, x, glassY, Z_BACK, paneW, 0.06, 0.14);
    // two stacked glass panes
    const h1 = glassH * 0.52;
    const h2 = glassH * 0.42;
    setInst(glassMesh, gi++, x, winBot + h1 / 2 + 0.04, Z_BACK + 0.02, paneW - 0.1, h1, 0.03);
    setInst(glassMesh, gi++, x, winBot + h1 + 0.06 + h2 / 2, Z_BACK + 0.02, paneW - 0.1, h2, 0.03);
  }
  commitInst(glassMesh, gi);
  commitInst(frameMesh, fi);

  // subtle window bloom / interior light wash
  const wash = new THREE.PointLight(0xd8eeff, 22, 22, 1.8);
  wash.position.set(0, 3.4, Z_BACK + 1.6);
  scene.add(wash);
}

function buildCeiling() {
  const scene = world.scene;
  const ceilMat = matStd({ color: 0xf3f4f6, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.15 });
  const ceil = addShadow(new THREE.Mesh(
    new THREE.BoxGeometry(HW * 2 + 0.6, 0.12, (Z_FRONT - Z_BACK) + 1.0),
    ceilMat
  ), true, false);
  ceil.position.set(0, CEIL_Y, (Z_FRONT + Z_BACK) / 2);
  scene.add(ceil);

  // slim light-gray beams
  const beamMat = matStd({ color: 0xe2e5e8, roughness: 0.7, metalness: 0.08 });
  const beams = instanced(new THREE.BoxGeometry(1, 1, 1), beamMat, 16, "beams");
  let bi = 0;
  for (let z = Z_BACK + 2; z < Z_FRONT; z += 3.2) {
    setInst(beams, bi++, 0, CEIL_Y - 0.16, z, HW * 2, 0.12, 0.18);
  }
  commitInst(beams, bi);

  // LED panel lights
  const ledMat = matStd({
    color: 0xffffff,
    emissive: 0xfff7e8,
    emissiveIntensity: 1.6,
    roughness: 0.4,
    metalness: 0.1,
  });
  const frameMat = matStd({ color: 0xd5d8dc, roughness: 0.5, metalness: 0.3 });
  const leds = instanced(new THREE.BoxGeometry(1.8, 0.05, 0.42), ledMat, 80, "leds");
  const ledF = instanced(new THREE.BoxGeometry(1.9, 0.04, 0.5), frameMat, 80, "ledFrames");
  let li = 0;
  const rowsX = [-9.2, -5.4, -1.8, 1.8, 5.4, 9.2];
  for (const x of rowsX) {
    for (let z = Z_BACK + 1.8; z < Z_FRONT - 0.6; z += 2.35) {
      setInst(leds, li, x, CEIL_Y - 0.22, z);
      setInst(ledF, li, x, CEIL_Y - 0.19, z);
      li++;
    }
  }
  commitInst(leds, li);
  commitInst(ledF, li);

  // a few real lights under LED rows for aisle illumination
  for (const [x, z, c, i] of [
    [-6.8, -8, 0xfff4e0, 11],
    [0, -6, 0xfff7ea, 13],
    [6.8, -8, 0xfff4e0, 11],
    [-6.8, -1, 0xfff4e0, 9],
    [6.8, -1, 0xfff4e0, 9],
    [0, 2.2, 0xfff1dc, 8],
  ]) {
    const p = new THREE.PointLight(c, i, 14, 1.7);
    p.position.set(x, 5.4, z);
    scene.add(p);
  }
}


function buildAisles(metalTex, tagTex) {
  const shelfMat = matStd({
    color: 0xd9dde1,
    map: metalTex,
    roughness: 0.38,
    metalness: 0.42,
    envMapIntensity: 0.55,
  });
  const boardMat = matStd({
    color: 0xe6eaee,
    roughness: 0.42,
    metalness: 0.28,
    envMapIntensity: 0.4,
  });
  const kickMat = matStd({ color: 0xc5ccd2, roughness: 0.45, metalness: 0.3 });
  const tagMat = matStd({
    map: tagTex,
    color: 0xffffff,
    roughness: 0.45,
    metalness: 0.05,
    emissive: 0xffe27a,
    emissiveIntensity: 0.18,
  });

  const posts = instanced(new THREE.BoxGeometry(0.07, 2.85, 0.07), shelfMat, 80, "posts");
  const boards = instanced(new THREE.BoxGeometry(1, 0.04, 1), boardMat, 400, "boards");
  const backs = instanced(new THREE.BoxGeometry(0.04, 2.7, 1), shelfMat, 40, "backs");
  const kicks = instanced(new THREE.BoxGeometry(1.16, 0.16, 1), kickMat, 40, "kicks");
  const tags = instanced(new THREE.BoxGeometry(1, 0.08, 0.045), tagMat, 400, "tags");

  let pi = 0, bi = 0, ki = 0, ti = 0, ri = 0;
  const segs = 6;

  AISLE_X.forEach((ax, ai) => {
    const z0 = ai === 0 ? -8.2 : SHELF_Z0;
    const len = SHELF_Z1 - z0;
    const segLen = len / segs;
    const mid = (z0 + SHELF_Z1) / 2;
    setInst(backs, ri++, ax, 1.42, mid, 1, 1, len);
    setInst(kicks, ki++, ax, 0.08, mid, 1, 1, len);
    for (let s = 0; s <= segs; s++) {
      const z = z0 + s * segLen;
      setInst(posts, pi++, ax - 0.52, 1.45, z);
      setInst(posts, pi++, ax + 0.52, 1.45, z);
    }
    for (const y of SHELF_Y) {
      for (let s = 0; s < segs; s++) {
        const z = z0 + (s + 0.5) * segLen;
        setInst(boards, bi++, ax, y, z, 1.14, 1, segLen - 0.05);
        setInst(tags, ti++, ax - 0.60, y - 0.01, z, segLen - 0.06, 1.15, 1.15, 0, Math.PI / 2, 0);
        setInst(tags, ti++, ax + 0.60, y - 0.01, z, segLen - 0.06, 1.15, 1.15, 0, -Math.PI / 2, 0);
      }
    }
    setInst(boards, bi++, ax, 2.95, mid, 1.18, 1.4, len + 0.04);
  });
  commitInst(posts, pi);
  commitInst(boards, bi);
  commitInst(backs, ri);
  commitInst(kicks, ki);
  commitInst(tags, ti);

  stockShelves();
}

function stockShelves() {
  const products = [
    { key: "fruto", geo: new THREE.BoxGeometry(0.16, 0.26, 0.10),
      mat: matStd({ map: makeBoxLabel({ bg: "#2e9b4c", stripe: "#1b6b32", brand: "FrutO", sub: "ELMA SUYU", icon: "fruit", iconColor: "#e53935" }), roughness: 0.45, metalness: 0.05 }),
      yOff: 0.14 },
    { key: "cereal", geo: new THREE.BoxGeometry(0.18, 0.28, 0.08),
      mat: matStd({ map: makeBoxLabel({ bg: "#1565c0", stripe: "#0d47a1", brand: "CRISPO", sub: "Mısır Gevreği", icon: "bowl", iconColor: "#ffe082" }), roughness: 0.5, metalness: 0.04 }),
      yOff: 0.15 },
    { key: "coffee", geo: new THREE.BoxGeometry(0.15, 0.22, 0.09),
      mat: matStd({ map: makeBoxLabel({ bg: "#d7c3a3", stripe: "#5d4037", brand: "KAFE", sub: "ÖĞÜTÜLMÜŞ", icon: "bean" }), roughness: 0.55, metalness: 0.03 }),
      yOff: 0.12 },
    { key: "chips", geo: new THREE.BoxGeometry(0.14, 0.22, 0.07),
      mat: matStd({ map: makeBoxLabel({ bg: "#e53935", stripe: "#ffd600", brand: "CIPSO", sub: "Baharatlı", icon: "chip", stripe2: "#ffd600" }), roughness: 0.62, metalness: 0.02 }),
      yOff: 0.12 },
    { key: "berry", geo: new THREE.BoxGeometry(0.12, 0.22, 0.08),
      mat: matStd({ map: makeBoxLabel({ bg: "#f8bbd0", stripe: "#e91e63", brand: "ÇilekSüt", sub: "Çilekli Süt", icon: "berry" }), roughness: 0.4, metalness: 0.06 }),
      yOff: 0.12 },
    { key: "yogurt", geo: new THREE.CylinderGeometry(0.055, 0.05, 0.08, 10),
      mat: matStd({ map: makeBoxLabel({ bg: "#fafafa", stripe: "#c62828", brand: "YOĞURT", sub: "Doğal", icon: "cup" }), roughness: 0.4, metalness: 0.08 }),
      yOff: 0.05 },
    { key: "cookie", geo: new THREE.BoxGeometry(0.18, 0.16, 0.07),
      mat: matStd({ map: makeBoxLabel({ bg: "#1e88e5", stripe: "#0d47a1", brand: "BİSKO", sub: "Kakaolu", icon: "cookie" }), roughness: 0.48, metalness: 0.04 }),
      yOff: 0.09 },
    { key: "soda", geo: new THREE.CylinderGeometry(0.038, 0.038, 0.18, 10),
      mat: matStd({ map: makeCanLabel({ bg: "#d32f2f", stripe: "#fff", brand: "SODA", sub: "330 ml" }), roughness: 0.28, metalness: 0.35, envMapIntensity: 0.8 }),
      yOff: 0.10 },
  ];

  const meshes = {};
  for (const p of products) {
    p.mat.envMapIntensity = 0.35;
    const m = instanced(p.geo, p.mat, 1600, p.key);
    m.frustumCulled = false;
    meshes[p.key] = m;
    p.mesh = m;
    p.i = 0;
  }

  const typeByAisle = [
    ["fruto", "soda", "berry"],
    ["cereal", "cookie", "yogurt"],
    ["coffee", "chips", "soda"],
    ["berry", "fruto", "cookie"],
  ];

  for (let a = 0; a < AISLE_X.length; a++) {
    const ax = AISLE_X[a];
    const types = typeByAisle[a];
    const z0 = a === 0 ? -8.2 : SHELF_Z0;
    const along = (SHELF_Z1 - z0) - 0.2;
    for (const side of [-1, 1]) {
      const x = ax + side * 0.38;
      for (let ti = 0; ti < SHELF_Y.length; ti++) {
        const y = SHELF_Y[ti];
        const kind = types[ti % types.length];
        const p = products.find((d) => d.key === kind);
        const gap = kind === "soda" || kind === "yogurt" ? 0.12 : 0.20;
        const n = Math.max(4, Math.floor(along / gap));
        for (let k = 0; k < n; k++) {
          if (p.i >= 1590) break;
          const z = z0 + 0.15 + (k + 0.5) * (along / n);
          const jx = x + rand(-0.02, 0.02);
          const jz = z + rand(-0.02, 0.02);
          const ry = (side === 1 ? 0 : Math.PI) + rand(-0.08, 0.08);
          setInst(p.mesh, p.i++, jx, y + p.yOff + 0.02, jz, 1, 1, 1, 0, ry, 0);
        }
        if (kind !== "yogurt") {
          for (let k = 0; k < n; k += 2) {
            if (p.i >= 1590) break;
            const z = z0 + 0.15 + (k + 0.5) * (along / n);
            const x2 = ax + side * 0.26;
            setInst(p.mesh, p.i++, x2, y + p.yOff + 0.02, z, 1, 1, 1, 0, side === 1 ? 0 : Math.PI, 0);
          }
        }
      }
    }
  }
  for (const p of products) commitInst(p.mesh, p.i);
  world.inst.products = products;
}

function buildCoolers() {
  const bodyMat = matStd({ color: 0xe8edf2, roughness: 0.35, metalness: 0.35, envMapIntensity: 0.5 });
  const headMat = matStd({ color: 0x0d47a1, roughness: 0.4, metalness: 0.15, emissive: 0x1565c0, emissiveIntensity: 0.8 });
  const glassMat = matStd({
    color: 0xcde8f7,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.22,
    envMapIntensity: 1.3,
  });
  const glowMat = matStd({ color: 0xe8f4ff, emissive: 0xd2ebff, emissiveIntensity: 0.85, roughness: 1, metalness: 0 });
  const barMat = matStd({ color: 0x90caf9, roughness: 0.3, metalness: 0.5 });

  const units = 10;
  const z0 = -15.4;
  const uw = 1.85;
  const bodies = instanced(new THREE.BoxGeometry(0.72, 2.85, 1.78), bodyMat, 20, "coolBody");
  const heads = instanced(new THREE.BoxGeometry(0.82, 0.78, 1.86), headMat, 20, "coolHead");
  const glasses = instanced(new THREE.BoxGeometry(0.04, 2.25, 1.62), glassMat, 20, "coolGlass");
  const glows = instanced(new THREE.BoxGeometry(0.5, 2.5, 1.6), glowMat, 20, "coolGlow");
  const bars = instanced(new THREE.BoxGeometry(0.06, 2.1, 0.05), barMat, 20, "coolBar");
  const milk = instanced(
    new THREE.BoxGeometry(0.12, 0.22, 0.08),
    matStd({ map: makeBoxLabel({ bg: "#f5f5f5", stripe: "#1565c0", brand: "SÜT", sub: "Tam Yağlı", icon: "cup", iconColor: "#fff" }), roughness: 0.4, metalness: 0.05 }),
    400,
    "milk"
  );
  const drinks = instanced(
    new THREE.CylinderGeometry(0.035, 0.035, 0.18, 8),
    matStd({ map: makeCanLabel({ bg: "#2e7d32", stripe: "#fff", brand: "JUICE", sub: "250 ml" }), roughness: 0.3, metalness: 0.3 }),
    400,
    "coolDrinks"
  );

  let mi = 0, di = 0;
  for (let i = 0; i < units; i++) {
    const z = z0 + i * uw + uw / 2;
    const x = -HW + 0.85;
    setInst(bodies, i, x, 1.43, z);
    setInst(heads, i, x + 0.01, 3.24, z);
    setInst(glasses, i, x + 0.36, 1.40, z);
    setInst(glows, i, x - 0.02, 1.45, z);
    setInst(bars, i, x + 0.38, 1.40, z);
    // interior shelves of milk + drinks
    for (const y of [0.45, 0.95, 1.45, 1.95]) {
      for (let k = 0; k < 8; k++) {
        const zz = z - 0.7 + k * 0.18;
        if (y > 1.2) setInst(drinks, di++, x + 0.08, y, zz, 1, 1, 1, 0, 0.2, 0);
        else setInst(milk, mi++, x + 0.08, y, zz, 1, 1, 1, 0, Math.PI / 2, 0);
      }
    }
  }
  let n = units;
  // back-left coolers facing into the store — clearly visible under the windows
  for (let i = 0; i < 5; i++) {
    const x = -8.2 + i * 1.9;
    const z = -15.15;
    const ry = Math.PI / 2;
    setInst(bodies, n, x, 1.43, z, 1, 1, 1, 0, ry, 0);
    setInst(heads, n, x, 3.24, z + 0.01, 1, 1, 1, 0, ry, 0);
    setInst(glasses, n, x, 1.40, z + 0.36, 1, 1, 1, 0, ry, 0);
    setInst(glows, n, x, 1.45, z - 0.02, 1, 1, 1, 0, ry, 0);
    setInst(bars, n, x, 1.40, z + 0.38, 1, 1, 1, 0, ry, 0);
    for (const y of [0.55, 1.15, 1.75, 2.35]) {
      for (let k = 0; k < 8; k++) {
        const xx = x - 0.7 + k * 0.18;
        if (y > 1.4) setInst(drinks, di++, xx, y, z + 0.08, 1, 1, 1, 0, ry + 0.2, 0);
        else setInst(milk, mi++, xx, y, z + 0.08, 1, 1, 1, 0, ry, 0);
      }
    }
    n++;
  }
  // end-cap + mid-left coolers, facing the camera — guaranteed visible in the 3/4 view
  const show = [
    { x: -4.9, z: -9.15 },
    { x: -3.0, z: -9.15 },
    { x: -1.1, z: -9.15 },
    { x: -4.9, z: -11.05 },
    { x: -3.0, z: -11.05 },
  ];
  for (const c of show) {
    const ry = Math.PI / 2;
    setInst(bodies, n, c.x, 1.43, c.z, 1, 1, 1, 0, ry, 0);
    setInst(heads, n, c.x, 3.24, c.z + 0.01, 1, 1, 1, 0, ry, 0);
    setInst(glasses, n, c.x, 1.40, c.z + 0.36, 1, 1, 1, 0, ry, 0);
    setInst(glows, n, c.x, 1.45, c.z - 0.02, 1, 1, 1, 0, ry, 0);
    setInst(bars, n, c.x, 1.40, c.z + 0.38, 1, 1, 1, 0, ry, 0);
    for (const y of [0.55, 1.15, 1.75, 2.35]) {
      for (let k = 0; k < 8; k++) {
        const xx = c.x - 0.7 + k * 0.18;
        if (y > 1.4) setInst(drinks, di++, xx, y, c.z + 0.08, 1, 1, 1, 0, ry, 0);
        else setInst(milk, mi++, xx, y, c.z + 0.08, 1, 1, 1, 0, ry, 0);
      }
    }
    n++;
  }
  commitInst(bodies, n);
  commitInst(heads, n);
  commitInst(glasses, n);
  commitInst(glows, n);
  commitInst(bars, n);
  commitInst(milk, mi);
  commitInst(drinks, di);

  // cooler interior lights
  for (let i = 0; i < units; i += 2) {
    const z = z0 + i * uw + uw;
    const p = new THREE.PointLight(0xbedcff, 4.5, 5.5, 2);
    p.position.set(-HW + 0.9, 2.0, z);
    world.scene.add(p);
  }
}

function makeCrateGeo() {
  const wood = [];
  // bottom slats
  for (let i = 0; i < 5; i++) {
    const g = new THREE.BoxGeometry(0.52, 0.025, 0.07);
    g.translate(0, 0.02, -0.20 + i * 0.10);
    wood.push(g);
  }
  // side slats
  for (const sx of [-0.26, 0.26]) {
    for (let i = 0; i < 3; i++) {
      const g = new THREE.BoxGeometry(0.025, 0.22, 0.52);
      g.translate(sx, 0.12, 0);
      if (i !== 1) {
        // already one full side? use rails
      }
    }
    const side = new THREE.BoxGeometry(0.03, 0.22, 0.54);
    side.translate(sx, 0.13, 0);
    wood.push(side);
  }
  // front/back slats
  for (const sz of [-0.26, 0.26]) {
    for (let i = 0; i < 3; i++) {
      const g = new THREE.BoxGeometry(0.54, 0.04, 0.025);
      g.translate(0, 0.05 + i * 0.08, sz);
      wood.push(g);
    }
  }
  return mergeGeometries(wood, false);
}

function makeBananaGeo() {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.07, 0, 0),
    new THREE.Vector3(0, 0.085, 0),
    new THREE.Vector3(0.07, 0.01, 0)
  );
  return new THREE.TubeGeometry(curve, 10, 0.022, 6, false);
}

function makeEggplantGeo() {
  const a = new THREE.SphereGeometry(0.055, 8, 8);
  a.scale(0.85, 1.15, 0.85);
  a.translate(0, 0.02, 0);
  const b = new THREE.SphereGeometry(0.035, 8, 6);
  b.scale(0.8, 1.4, 0.8);
  b.translate(0, 0.09, 0);
  return mergeGeometries([a, b], false);
}

function buildProduce(woodTex) {
  const woodMat = matStd({
    map: woodTex,
    color: 0xe0b06a,
    roughness: 0.62,
    metalness: 0.04,
    envMapIntensity: 0.2,
  });
  const standMat = matStd({ color: 0xb8874a, map: woodTex, roughness: 0.58, metalness: 0.04 });
  const crateGeo = makeCrateGeo();

  // long produce counter along right wall
  const stand = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.62, 21.2), standMat), true, true);
  stand.position.set(HW - 0.95, 0.31, -4.7);
  world.scene.add(stand);
  const lip = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 17.4), standMat), true, true);
  const lip2 = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 21.2), standMat), true, true);
  lip2.position.set(HW - 1.55, 0.70, -4.7);
  world.scene.add(lip2);
  lip.position.set(HW - 1.5, 0.70, -6.6);
  world.scene.add(lip);

  const crates = instanced(crateGeo, woodMat, 120, "crates");
  const apples = instanced(new THREE.SphereGeometry(0.045, 8, 6), matStd({ color: 0xd32f2f, roughness: 0.4, metalness: 0.05, envMapIntensity: 0.35 }), 420, "apples");
  const oranges = instanced(new THREE.SphereGeometry(0.042, 8, 6), matStd({ color: 0xfb8c00, roughness: 0.48, metalness: 0.04, envMapIntensity: 0.3 }), 420, "oranges");
  const bananas = instanced(makeBananaGeo(), matStd({ color: 0xf6d338, roughness: 0.45, metalness: 0.05, envMapIntensity: 0.3 }), 280, "bananas");
  const mangos = instanced(new THREE.SphereGeometry(0.05, 8, 6), matStd({ color: 0xef9f1c, roughness: 0.42, metalness: 0.05 }), 280, "mangos");
  mangos.geometry.scale(0.85, 1.15, 0.7);
  const eggs = instanced(makeEggplantGeo(), matStd({ color: 0x4a148c, roughness: 0.35, metalness: 0.08, envMapIntensity: 0.4 }), 220, "eggs");

  const fruits = [
    { mesh: apples, fill: fillRound },
    { mesh: oranges, fill: fillRound },
    { mesh: bananas, fill: fillBanana },
    { mesh: mangos, fill: fillRound },
    { mesh: eggs, fill: fillEgg },
  ];
  fruits.forEach((f) => { f.i = 0; });

  function fillRound(f, cx, cy, cz, tilt) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const x = cx - 0.16 + c * 0.105;
        const z = cz - 0.14 + r * 0.105;
        const y = cy + 0.045 + Math.sin(c + r) * 0.01;
        setInst(f.mesh, f.i++, x, y, z, 1, 1, 1, rand(-0.2, 0.2), rand(0, 6), tilt);
      }
    }
  }
  function fillBanana(f, cx, cy, cz, tilt) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        setInst(f.mesh, f.i++, cx - 0.12 + c * 0.12, cy + 0.05, cz - 0.12 + r * 0.11, 1, 1, 1, 0.2, rand(0, 3), tilt);
      }
    }
  }
  function fillEgg(f, cx, cy, cz, tilt) {
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        setInst(f.mesh, f.i++, cx - 0.16 + c * 0.11, cy + 0.03, cz - 0.1 + r * 0.14, 1, 1, 1, 0.15, rand(0, 6), tilt);
      }
    }
  }

  let ci = 0;
  const kinds = [0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 1, 0];
  const startZ = -14.8;
  for (let i = 0; i < 24; i++) {
    const z = startZ + i * 0.68;
    const x = HW - 1.05;
    const tilt = -0.22;
    const y = 0.78;
    setInst(crates, ci++, x, y, z, 1.15, 1.1, 1.15, tilt, 0, 0);
    const f = fruits[kinds[i % kinds.length]];
    f.fill(f, x, y + 0.04, z, tilt);
  }
  // second raised row against the wall
  for (let i = 0; i < 16; i++) {
    const z = startZ + 0.4 + i * 0.95;
    const x = HW - 0.62;
    const tilt = -0.35;
    const y = 1.12;
    setInst(crates, ci++, x, y, z, 1.05, 1.05, 1.05, tilt, 0, 0);
    const f = fruits[kinds[(i + 2) % kinds.length]];
    f.fill(f, x, y + 0.04, z, tilt);
  }
    // foreground produce, clearly visible on the right of the frame
  for (let i = 0; i < 8; i++) {
    const z = 1.2 + i * 0.62;
    const x = 8.05;
    const tilt = -0.32;
    const y = 0.78;
    setInst(crates, ci++, x, y, z, 1.25, 1.2, 1.25, tilt, 0, 0);
    const f = fruits[kinds[i % kinds.length]];
    f.fill(f, x, y + 0.04, z, tilt);
    setInst(crates, ci++, x + 0.46, 1.16, z + 0.1, 1.1, 1.1, 1.1, -0.42, 0, 0);
    const f2 = fruits[kinds[(i + 3) % kinds.length]];
    f2.fill(f2, x + 0.46, 1.20, z + 0.1, -0.42);
  }
  commitInst(crates, ci);
  for (const f of fruits) commitInst(f.mesh, f.i);
}

function buildCheckout(woodTex, metalTex) {
  const scene = world.scene;
  const wood = matStd({ map: woodTex, color: 0xd9b07a, roughness: 0.5, metalness: 0.05 });
  const dark = matStd({ color: 0x3a3f46, roughness: 0.4, metalness: 0.3 });
  const steel = matStd({ map: metalTex, color: 0xcfd5da, roughness: 0.3, metalness: 0.55, envMapIntensity: 0.6 });
  const belt = matStd({ color: 0x4a5560, roughness: 0.7, metalness: 0.1 });
  const scan = matStd({ color: 0x111111, roughness: 0.35, metalness: 0.4, emissive: 0x19ff6a, emissiveIntensity: 0.45 });

  for (const [x, z] of [[-2.4, 3.35], [1.1, 3.35]]) {
    const base = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.92, 1.05), wood), true, true);
    base.position.set(x, 0.46, z);
    scene.add(base);
    const top = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.05, 1.1), steel), true, true);
    top.position.set(x, 0.94, z);
    scene.add(top);
    const conveyor = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.42), belt), true, false);
    conveyor.position.set(x - 0.2, 0.97, z);
    scene.add(conveyor);
    const sc = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.28), scan), false, false);
    sc.position.set(x + 0.62, 0.99, z + 0.18);
    scene.add(sc);
    const pole = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), steel), false, true);
    pole.position.set(x + 0.72, 1.32, z - 0.32);
    scene.add(pole);
    const screen = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.04), dark), false, true);
    screen.position.set(x + 0.72, 1.68, z - 0.32);
    screen.rotation.x = -0.25;
    scene.add(screen);
    const glass = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.01), matStd({ color: 0x7ec8ff, emissive: 0x2277aa, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.2 })), false, false);
    glass.position.set(x + 0.72, 1.68, z - 0.30);
    glass.rotation.x = -0.25;
    scene.add(glass);
  }

  // baskets
  const basketMat = matStd({ color: 0xf4b400, roughness: 0.5, metalness: 0.1 });
  const baskets = instanced(new THREE.BoxGeometry(0.38, 0.2, 0.28), basketMat, 8, "baskets");
  let i = 0;
  for (const x of [-3.55, -3.15, 2.25, 2.65]) {
    setInst(baskets, i++, x, 0.22, 3.7);
    setInst(baskets, i++, x, 0.44, 3.7);
  }
  commitInst(baskets, i);

  // shopping carts
  const cartMat = matStd({ color: 0xb0bec5, roughness: 0.35, metalness: 0.55, envMapIntensity: 0.5 });
  for (const x of [-5.4, -4.5, 4.3, 5.2]) {
    const body = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.62), cartMat), true, true);
    body.position.set(x, 0.38, 4.55);
    scene.add(body);
    const handle = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), cartMat), false, true);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(x, 0.7, 4.9);
    scene.add(handle);
  }
}

function buildDecor(woodTex) {
  const scene = world.scene;
  // potted plants near entrance / corners
  const potMat = matStd({ color: 0x8d6e63, roughness: 0.7, metalness: 0.05 });
  const leafMat = matStd({ color: 0x2e7d32, roughness: 0.6, metalness: 0.05 });
  for (const [x, z] of [[-11.2, 5.2], [11.2, 5.2], [-11.4, -16.6], [11.4, -16.6]]) {
    const pot = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.28, 10), potMat), true, true);
    pot.position.set(x, 0.14, z);
    scene.add(pot);
    const leaf = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), leafMat), true, true);
    leaf.position.set(x, 0.55, z);
    scene.add(leaf);
  }

  // aisle hanging category signs
  const labels = ["İÇECEK", "KAHVALTI", "ATIŞTIRMALIK"];
  labels.forEach((lab, i) => {
    const tex = canvasTex(512, 128, (ctx, w, h) => {
      ctx.fillStyle = "#0f6b4c";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#f7f4ee";
      ctx.font = "bold 64px Segoe UI, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(lab, w / 2, h / 2 + 4);
    }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    const board = addShadow(new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.32, 0.04),
      matStd({ map: tex, roughness: 0.45, metalness: 0.08, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.1 })
    ), false, true);
    board.position.set(AISLE_X[i], 3.35, -6.2);
    scene.add(board);
  });
}


/* -------------------- humans, bubbles, messes -------------------- */
function makeNameSprite(name) {
  const label = "@" + String(name || "izleyici").replace(/^@/, "").slice(0, 16);
  const tex = canvasTex(256, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    roundedRect(ctx, 8, 14, w - 16, 36, 16);
    ctx.fillStyle = "rgba(12,16,22,0.72)";
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 28px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, w / 2, 33);
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  tex.premultiplyAlpha = false;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: true });
  const spr = new THREE.Sprite(mat);
  spr.scale.set(0.72, 0.18, 1);
  spr.userData.label = label;
  return spr;
}

function makeBubbleTexture(text) {
  const msg = String(text || "").replace(/\s+/g, " ").trim().slice(0, 28) || "...";
  return canvasTex(320, 120, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const pad = 10;
    roundedRect(ctx, 12, 8, w - 24, 78, 18);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "rgba(20,24,30,0.16)";
    ctx.lineWidth = 3;
    ctx.stroke();
    // tail
    ctx.beginPath();
    ctx.moveTo(w / 2 - 10, 86);
    ctx.lineTo(w / 2, 110);
    ctx.lineTo(w / 2 + 14, 86);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.fillStyle = "#1a1f26";
    ctx.font = "bold 32px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(msg, w / 2, 48);
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

function showBubble(robot, text) {
  if (!robot) return;
  const msg = String(text || "").trim();
  if (!msg) return;
  robot.pendingBubble = msg;
  robot.bubbleT = 5.0;
  robot.bubbleAge = 0;
  sfx.chatPop();
}

function applyBubble(robot) {
  if (!robot || !robot.pendingBubble || !robot.bubble) return;
  const tex = makeBubbleTexture(robot.pendingBubble);
  const prev = robot.bubble.material.map;
  robot.bubble.material.map = tex;
  robot.bubble.material.transparent = true;
  robot.bubble.material.opacity = 0;
  robot.bubble.material.needsUpdate = true;
  robot.bubble.visible = true;
  if (prev && prev !== tex) prev.dispose();
  robot.pendingBubble = null;
}

function makeMopGeo() {
  const stick = new THREE.CylinderGeometry(0.012, 0.012, 0.95, 6);
  stick.translate(0, -0.28, 0);
  const pad = new THREE.BoxGeometry(0.18, 0.035, 0.09);
  pad.translate(0, -0.76, 0);
  return mergeGeometries([stick, pad], false);
}

function buildHumans() {
  const skinMat = matStd({ color: 0xffffff, roughness: 0.55, metalness: 0.04, envMapIntensity: 0.2, vertexColors: false });
  const clothMat = matStd({ color: 0xffffff, roughness: 0.62, metalness: 0.05, envMapIntensity: 0.15 });
  const hairMat = matStd({ color: 0xffffff, roughness: 0.72, metalness: 0.02, envMapIntensity: 0.1 });
  const shoeMat = matStd({ color: 0xffffff, roughness: 0.45, metalness: 0.08 });
  const mopMat = matStd({ color: 0xc4a36a, roughness: 0.5, metalness: 0.05 });

  const H = {
    head: instanced(new THREE.SphereGeometry(0.145, 12, 10), skinMat, MAX_ROBOTS, "head"),
    hair: instanced(new THREE.SphereGeometry(0.155, 10, 8), hairMat, MAX_ROBOTS, "hair"),
    torso: instanced(new THREE.BoxGeometry(0.32, 0.40, 0.20), clothMat, MAX_ROBOTS, "torso"),
    pelvis: instanced(new THREE.BoxGeometry(0.30, 0.12, 0.18), clothMat, MAX_ROBOTS, "pelvis"),
    armL: instanced(new THREE.BoxGeometry(0.08, 0.34, 0.08).translate(0, -0.17, 0), clothMat, MAX_ROBOTS, "armL"),
    armR: instanced(new THREE.BoxGeometry(0.08, 0.34, 0.08).translate(0, -0.17, 0), clothMat, MAX_ROBOTS, "armR"),
    handL: instanced(new THREE.SphereGeometry(0.045, 8, 6), skinMat, MAX_ROBOTS, "handL"),
    handR: instanced(new THREE.SphereGeometry(0.045, 8, 6), skinMat, MAX_ROBOTS, "handR"),
    legL: instanced(new THREE.BoxGeometry(0.10, 0.42, 0.10).translate(0, -0.21, 0), clothMat, MAX_ROBOTS, "legL"),
    legR: instanced(new THREE.BoxGeometry(0.10, 0.42, 0.10).translate(0, -0.21, 0), clothMat, MAX_ROBOTS, "legR"),
    shoeL: instanced(new THREE.BoxGeometry(0.11, 0.07, 0.18).translate(0, 0, 0.03), shoeMat, MAX_ROBOTS, "shoeL"),
    shoeR: instanced(new THREE.BoxGeometry(0.11, 0.07, 0.18).translate(0, 0, 0.03), shoeMat, MAX_ROBOTS, "shoeR"),
    mop: instanced(makeMopGeo(), mopMat, MAX_ROBOTS, "mop"),
  };
  // hair is a cap — flatten bottom by scaling later
  H.hair.geometry.translate(0, 0.04, 0);
  H.hair.geometry.scale(1.05, 0.7, 1.05);

  for (const m of Object.values(H)) {
    m.frustumCulled = false;
  }
  world.humans = H;

  for (let i = 0; i < MAX_ROBOTS; i++) {
    const name = makeNameSprite("izleyici");
    name.visible = false;
    world.scene.add(name);
    world.nameSprites[i] = name;
    const bubble = new THREE.Sprite(new THREE.SpriteMaterial({
      transparent: true, depthWrite: false, opacity: 0, color: 0xffffff,
    }));
    bubble.scale.set(0.95, 0.36, 1);
    bubble.visible = false;
    world.scene.add(bubble);
    world.bubbleSprites[i] = bubble;
  }
}

function syncHumans() {
  const H = world.humans;
  const n = state.robots.length;
  for (const mesh of Object.values(H)) mesh.count = n;
  for (let i = 0; i < n; i++) {
    const r = state.robots[i];
    const o = r.outfit;
    const walking = r.moving ? 1 : 0;
    const swing = Math.sin(r.walkPhase) * 0.72 * walking;
    const swingO = -swing;
    const bob = Math.abs(Math.sin(r.walkPhase)) * 0.03 * walking;
    const yaw = r.rot || 0;
    const x = r.x, z = r.z;
    const y = bob;
    const cleaning = r.cleaning > 0;
    const mopAngle = cleaning ? -0.95 + Math.sin(state.time * 10) * 0.28 : -0.55;
    const armR = cleaning ? mopAngle : swingO;

    const yawOff = (lx, ly, lz) => {
      const ca = Math.cos(yaw), sa = Math.sin(yaw);
      return [x + lx * ca - lz * sa, y + ly, z + lx * sa + lz * ca];
    };
    const limbEnd = (lx, ly, lz, rotX, length) =>
      yawOff(lx, ly - length * Math.cos(rotX), lz - length * Math.sin(rotX));

    setInst(H.head, i, x, y + 1.48, z, 1, 1, 1, 0, yaw, 0, o.skin);
    setInst(H.hair, i, x, y + 1.58, z, 1.05, 1, 1.05, 0, yaw, 0, o.hair);
    setInst(H.torso, i, x, y + 1.16, z, 1, 1, 1, 0, yaw, 0, o.top);
    setInst(H.pelvis, i, x, y + 0.92, z, 1, o.shorts ? 0.8 : 1, 1, 0, yaw, 0, o.bottom);

    let p = yawOff(-0.21, 1.32, 0);
    setInst(H.armL, i, p[0], p[1], p[2], 1, 1, 1, swing, yaw, 0, o.top);
    p = limbEnd(-0.21, 1.32, 0, swing, 0.36);
    setInst(H.handL, i, p[0], p[1], p[2], 1, 1, 1, 0, yaw, 0, o.skin);

    p = yawOff(0.21, 1.32, 0);
    setInst(H.armR, i, p[0], p[1], p[2], 1, 1, 1, armR, yaw, 0, o.top);
    p = limbEnd(0.21, 1.32, 0, armR, 0.36);
    setInst(H.handR, i, p[0], p[1], p[2], 1, 1, 1, 0, yaw, 0, o.skin);

    p = yawOff(-0.09, 0.86, 0);
    setInst(H.legL, i, p[0], p[1], p[2], 1, 1, 1, swingO, yaw, 0, o.bottom);
    p = limbEnd(-0.09, 0.86, 0, swingO, 0.42);
    setInst(H.shoeL, i, p[0], Math.max(0.05, p[1]), p[2], 1, 1, 1, 0, yaw, 0, o.shoes);

    p = yawOff(0.09, 0.86, 0);
    setInst(H.legR, i, p[0], p[1], p[2], 1, 1, 1, swing, yaw, 0, o.bottom);
    p = limbEnd(0.09, 0.86, 0, swing, 0.42);
    setInst(H.shoeR, i, p[0], Math.max(0.05, p[1]), p[2], 1, 1, 1, 0, yaw, 0, o.shoes);

    const mopP = limbEnd(0.21, 1.32, 0, armR, 0.34);
    setInst(H.mop, i, mopP[0], mopP[1], mopP[2], 1, 1, 1, armR + 0.15, yaw, 0.08, 0xc4a36a);

    const spr = world.nameSprites[i];
    spr.visible = true;
    spr.position.set(x, 1.78 + y, z);
    if (spr.userData.label !== "@" + r.name.replace(/^@/, "").slice(0, 16)) {
      const neu = makeNameSprite(r.name);
      spr.material.map.dispose();
      spr.material.map = neu.material.map;
      spr.material.needsUpdate = true;
      spr.userData.label = neu.userData.label;
      neu.material.dispose();
    }
    const bub = world.bubbleSprites[i];
    r.bubble = bub;
    applyBubble(r);
    if (r.bubbleT > 0) {
      bub.visible = true;
      bub.position.set(x, 2.18 + y, z);
      const fadeIn = clamp(r.bubbleAge / 0.25, 0, 1);
      const fadeOut = clamp(r.bubbleT / 0.45, 0, 1);
      bub.material.opacity = Math.min(fadeIn, fadeOut);
    } else {
      bub.visible = false;
      bub.material.opacity = 0;
    }
  }
  for (let i = n; i < MAX_ROBOTS; i++) {
    if (world.nameSprites[i]) world.nameSprites[i].visible = false;
    if (world.bubbleSprites[i]) world.bubbleSprites[i].visible = false;
  }
  for (const mesh of Object.values(H)) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}

function buildParticles() {
  const pMat = matStd({ color: 0xffffff, roughness: 0.5, metalness: 0.1, transparent: true, opacity: 0.95 });
  const p = instanced(new THREE.SphereGeometry(0.04, 6, 5), pMat, MAX_PARTICLES, "parts");
  p.castShadow = false;
  p.frustumCulled = false;
  world.particles = p;

  const sMat = matStd({ color: 0xffffff, emissive: 0xfff4c0, emissiveIntensity: 0.8, roughness: 0.4, transparent: true, opacity: 0.9 });
  const s = instanced(new THREE.SphereGeometry(0.03, 5, 4), sMat, 80, "spark");
  s.castShadow = false;
  world.sparkles = s; s.visible = false; s.count = 0;

  const fMat = matStd({ color: 0xffffff, roughness: 0.5, metalness: 0.08 });
  const f = instanced(new THREE.BoxGeometry(0.14, 0.08, 0.1), fMat, MAX_FALLERS, "fallers");
  f.frustumCulled = false;
  world.fallers = f;
}

function makeMessMesh(type) {
  let mesh;
  if (type === "puddle" || type === "milk" || type === "juice") {
    const col = type === "juice" ? 0xf6a21d : type === "milk" ? 0xf2f0ea : 0x6ec4ef;
    mesh = new THREE.Mesh(
      new THREE.CircleGeometry(rand(0.22, 0.38), 16),
      matStd({ color: col, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.82, envMapIntensity: 0.9 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.012;
  } else if (type === "print") {
    mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.38),
      matStd({ color: 0x6b4a2b, roughness: 0.85, metalness: 0, transparent: true, opacity: 0.7 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.01;
  } else if (type === "can") {
    mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.12, 10),
      matStd({ color: 0xd32f2f, roughness: 0.3, metalness: 0.4, envMapIntensity: 0.7 })
    );
    mesh.rotation.z = Math.PI / 2;
    mesh.position.y = 0.04;
  } else if (type === "box") {
    mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.12, 0.14),
      matStd({ color: 0xc9a227, roughness: 0.6, metalness: 0.05 })
    );
    mesh.position.y = 0.07;
    mesh.rotation.y = rand(0, 6);
  } else if (type === "fruit") {
    mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 6),
      matStd({ color: pick([0xd32f2f, 0xfb8c00, 0xf6d338]), roughness: 0.45, metalness: 0.05 })
    );
    mesh.position.y = 0.07;
  } else {
    // trash pile
    const g1 = new THREE.BoxGeometry(0.14, 0.05, 0.1);
    const g2 = new THREE.BoxGeometry(0.09, 0.04, 0.12);
    g2.translate(0.04, 0.03, 0.02);
    mesh = new THREE.Mesh(mergeGeometries([g1, g2], false), matStd({ color: 0x7a7268, roughness: 0.75, metalness: 0.05 }));
    mesh.position.y = 0.04;
  }
  addShadow(mesh, true, true);
  return mesh;
}

function walkable(x, z) {
  if (x < -HW + 1.15 || x > HW - 1.7) return false;
  if (z < Z_BACK + 1.3 || z > Z_FRONT - 0.8) return false;
  // checkout blocks
  if (z > 2.7 && z < 4.1 && ((x > -3.4 && x < -1.4) || (x > 0.1 && x < 2.1))) return false;
  // gondola footprints
  for (let ai = 0; ai < AISLE_X.length; ai++) {
    const ax = AISLE_X[ai];
    const z0 = ai === 0 ? -8.2 : SHELF_Z0;
    if (Math.abs(x - ax) < SHELF_HALF_W + 0.12 && z > z0 - 0.15 && z < SHELF_Z1 + 0.15) return false;
  }
  return true;
}

function randomFloorPoint() {
  for (let i = 0; i < 30; i++) {
    const x = rand(-HW + 1.6, HW - 2.0);
    const z = rand(Z_BACK + 2.2, 2.4);
    if (walkable(x, z)) return { x, z };
  }
  return { x: rand(-4, 4), z: rand(-8, 0) };
}

function nearestWalkable(x, z) {
  if (walkable(x, z)) return { x, z };
  for (const r of [0.4, 0.8, 1.2, 1.8]) {
    for (let a = 0; a < 10; a++) {
      const nx = x + Math.cos(a) * r;
      const nz = z + Math.sin(a) * r;
      if (walkable(nx, nz)) return { x: nx, z: nz };
    }
  }
  return { x, z };
}


/* -------------------- game mechanics -------------------- */
function spawnParticles(x, y, z, n, color, speed = 1.4) {
  const col = new THREE.Color(color ?? 0xfff4c2);
  for (let i = 0; i < n && state.particles.length < MAX_PARTICLES; i++) {
    state.particles.push({
      x, y, z,
      vx: rand(-1, 1) * speed,
      vy: rand(0.8, 2.4) * speed,
      vz: rand(-1, 1) * speed,
      life: rand(0.4, 0.9),
      max: 0.9,
      color: col.clone(),
      scale: rand(0.6, 1.4),
    });
  }
}

function spawnFaller(x, z, color) {
  if (state.fallers.length >= MAX_FALLERS) return;
  state.fallers.push({
    x: x + rand(-0.4, 0.4),
    y: rand(2.8, 4.2),
    z: z + rand(-0.4, 0.4),
    vx: rand(-0.6, 0.6),
    vy: rand(0.2, 0.6),
    vz: rand(-0.6, 0.6),
    rx: rand(0, 3), ry: rand(0, 3), rz: rand(0, 3),
    vr: rand(-4, 4),
    life: 2.4,
    color: new THREE.Color(color ?? pick([0xd32f2f, 0x1565c0, 0xf6d338, 0x2e7d32])),
  });
}

function syncParticles() {
  const mesh = world.particles;
  const n = Math.min(state.particles.length, MAX_PARTICLES);
  mesh.count = n;
  for (let i = 0; i < n; i++) {
    const p = state.particles[i];
    const s = p.scale * clamp(p.life / 0.3, 0, 1);
    setInst(mesh, i, p.x, p.y, p.z, s, s, s, 0, 0, 0, p.color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const f = world.fallers;
  const fn = Math.min(state.fallers.length, MAX_FALLERS);
  f.count = fn;
  for (let i = 0; i < fn; i++) {
    const p = state.fallers[i];
    setInst(f, i, p.x, p.y, p.z, 1, 1, 1, p.rx, p.ry, p.rz, p.color);
  }
  f.instanceMatrix.needsUpdate = true;
  if (f.instanceColor) f.instanceColor.needsUpdate = true;
}

function spawnMess(kind, at) {
  if (state.messes.length >= MAX_MESSES) return null;
  const types = ["puddle", "milk", "juice", "trash", "can", "box", "fruit", "print"];
  const type = kind || pick(types);
  const p = at || randomFloorPoint();
  const mesh = makeMessMesh(type);
  mesh.position.x = p.x;
  mesh.position.z = p.z;
  if (type !== "puddle" && type !== "milk" && type !== "juice" && type !== "print") {
    mesh.position.y = (mesh.position.y || 0.05);
  }
  world.scene.add(mesh);
  const mess = { type, x: p.x, z: p.z, mesh, dirt: type === "puddle" || type === "milk" ? 8 : 5, born: state.time };
  state.messes.push(mess);
  recomputeClean();
  return mess;
}

function removeMess(mess) {
  const i = state.messes.indexOf(mess);
  if (i >= 0) state.messes.splice(i, 1);
  if (mess.mesh) {
    world.scene.remove(mess.mesh);
    mess.mesh.geometry.dispose();
    if (mess.mesh.material) mess.mesh.material.dispose();
  }
}

function totalDirt() {
  return state.messes.reduce((s, m) => s + (m.dirt || 5), 0);
}

function recomputeClean() {
  const cap = Math.max(20, state.waveDirt || 20);
  const left = totalDirt();
  state.cleanliness = clamp(((cap - left) / cap) * 100, 0, 100);
  if (state.cleanliness >= 100 && left === 0 && state.waveDirt > 0) {
    state.level += 1;
    state.waveDirt = 0;
    showBanner(`Seviye ${state.level}! Market pırıl pırıl`);
    sfx.fanfare();
    celebrate();
    setTimeout(() => startWave(), 1400);
  }
}

function startWave() {
  const n = Math.min(MAX_MESSES, 6 + state.level * 2);
  for (let i = 0; i < n; i++) spawnMess();
  state.waveDirt = totalDirt();
  recomputeClean();
}

function cleanMess(mess, power = 5) {
  if (!mess) return false;
  mess.dirt -= power;
  spawnParticles(mess.x, 0.2, mess.z, 8, 0xc8f4ff, 1.2);
  if (mess.dirt <= 0) {
    spawnParticles(mess.x, 0.25, mess.z, 14, 0xfff4a8, 1.6);
    removeMess(mess);
    addScore(15);
    sfx.pop();
    recomputeClean();
    return true;
  }
  return false;
}

function nearestMess(x, z) {
  let best = null, bd = 1e9;
  for (const m of state.messes) {
    const d = (m.x - x) ** 2 + (m.z - z) ** 2;
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}

function cleanNearest(x, z, radius = 2.4, power = 6) {
  const m = nearestMess(x, z);
  if (!m) return false;
  const d = Math.hypot(m.x - x, m.z - z);
  if (d > radius) return false;
  return cleanMess(m, power);
}

function cleanAllInRadius(x, z, radius, power = 20) {
  let n = 0;
  for (const m of [...state.messes]) {
    if (Math.hypot(m.x - x, m.z - z) <= radius) {
      if (cleanMess(m, power)) n++;
    }
  }
  return n;
}

function spawnRobot(name, comment) {
  const key = String(name || "izleyici").replace(/^@/, "").slice(0, 18) || "izleyici";
  let r = state.robots.find((o) => o.name.toLowerCase() === key.toLowerCase());
  if (r) {
    r.last = state.time;
    if (comment) showBubble(r, comment);
    return r;
  }
  if (state.robots.length >= MAX_ROBOTS) {
    // replace oldest
    r = state.robots.slice().sort((a, b) => a.last - b.last)[0];
    r.name = key;
    r.outfit = outfitFor(key);
    r.last = state.time;
    if (comment) showBubble(r, comment);
    return r;
  }
  const p = randomFloorPoint();
  r = {
    name: key,
    x: p.x,
    z: p.z,
    rot: rand(0, Math.PI * 2),
    tx: p.x,
    tz: p.z,
    moving: false,
    walkPhase: rand(0, 10),
    speed: rand(1.35, 1.7),
    cleaning: 0,
    last: state.time,
    outfit: outfitFor(key),
    bubbleT: 0,
    bubbleAge: 0,
    bubble: null,
    target: null,
  };
  state.robots.push(r);
  if (comment) showBubble(r, comment);
  return r;
}

function showBanner(text) {
  el.eventBanner.hidden = false;
  el.eventBanner.textContent = text;
  el.eventBanner.classList.remove("show");
  void el.eventBanner.offsetWidth;
  el.eventBanner.classList.add("show");
  state.bannerT = 2.8;
}

function celebrate() {
  for (let i = 0; i < 24; i++) {
    const p = randomFloorPoint();
    spawnParticles(p.x, 0.4, p.z, 6, pick([0xffd000, 0x3ad27a, 0x5eb8ff, 0xff6b8a]), 2);
  }
  state.zoomKick = 0.12;
}

function addScore(n) {
  state.score += n;
}

function pushFeed(html) {
  const item = document.createElement("div");
  item.className = "item";
  item.innerHTML = html;
  el.feed.prepend(item);
  while (el.feed.children.length > 5) el.feed.lastChild.remove();
}

function onLike(data) {
  const user = data.user || data.nickname || "izleyici";
  const count = Math.max(1, Number(data.count) || 1);
  const r = spawnRobot(user);
  const times = Math.min(4, 1 + Math.floor(count / 8));
  for (let i = 0; i < times; i++) cleanNearest(r.x, r.z, 3.2, 7);
  addScore(count);
  sfx.sparkle();
  pushFeed(`<b>@${user}</b> ${count} beğeni · temizlik`);
}

function onChat(data) {
  const user = data.user || data.nickname || "izleyici";
  const comment = data.comment || data.msg || "";
  const r = spawnRobot(user, comment);
  // comments also nudge a nearby mess clean if they mention temizle/süpür
  if (/temiz|süpür|sil|vakum/i.test(comment)) cleanNearest(r.x, r.z, 3.5, 8);
  pushFeed(`<b>@${user}</b> ${escapeHtml(comment)}`);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function onGift(data) {
  const user = data.user || data.nickname || "izleyici";
  const value = Number(data.value || data.diamondCount || 1) || 1;
  const name = data.giftName || "hediye";
  const r = spawnRobot(user, data.comment);
  addScore(20 + value * 2);
  if (value >= 30) {
    chaosEvent(r, user, name, value);
  } else {
    vacuumEvent(r, user, name, value);
  }
}

function vacuumEvent(r, user, name, value) {
  const origin = r || { x: 0, z: -4 };
  state.vacuum = { x: origin.x, z: origin.z, t: 0, life: 2.2, radius: 3.4 + Math.min(3, value / 20) };
  sfx.vacuum();
  showBanner(`🧹 Süper Vakum — @${user} (${name})`);
  pushFeed(`<b>@${user}</b> Süper Vakum · ${escapeHtml(name)}`);
  state.zoomKick = 0.08;
  cleanAllInRadius(origin.x, origin.z, state.vacuum.radius, 40);
  spawnParticles(origin.x, 0.4, origin.z, 30, 0x9ad8ff, 2);
}

function chaosEvent(r, user, name, value) {
  sfx.splash();
  showBanner(`💥 KAOS! @${user} ${escapeHtml(name)}`);
  pushFeed(`<b>@${user}</b> KAOS · ${escapeHtml(name)}`);
  state.camShake = 0.55;
  const n = Math.min(12, 5 + Math.floor(value / 20));
  for (let i = 0; i < n; i++) {
    const p = randomFloorPoint();
    spawnMess(pick(["puddle", "can", "box", "trash", "fruit", "juice"]), p);
    spawnFaller(p.x, p.z);
    spawnFaller(p.x, p.z);
  }
  state.waveDirt = Math.max(state.waveDirt, totalDirt());
  recomputeClean();
}

/* -------------------- vacuum visual -------------------- */
let vacuumBeam = null;
function ensureVacuumBeam() {
  if (vacuumBeam) return vacuumBeam;
  const geo = new THREE.CylinderGeometry(0.05, 0.9, 1, 16, 1, true);
  const mat = matStd({
    color: 0x7ec8ff,
    emissive: 0x4aa8ff,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  vacuumBeam = new THREE.Mesh(geo, mat);
  vacuumBeam.visible = false;
  world.scene.add(vacuumBeam);
  return vacuumBeam;
}

/* -------------------- update loop -------------------- */
function update(dt) {
  state.time += dt;
  state.frames++;
  state.fpsT += dt;
  if (state.fpsT >= 0.5) {
    state.fps = state.frames / state.fpsT;
    state.frames = 0;
    state.fpsT = 0;
  }

  // particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    p.vy -= 4.2 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.2; p.life -= 0.2; }
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.fallers.length - 1; i >= 0; i--) {
    const p = state.fallers[i];
    p.life -= dt;
    p.vy -= 9 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.rx += p.vr * dt;
    p.ry += p.vr * 0.6 * dt;
    if (p.y < 0.06) {
      p.y = 0.06;
      p.vy *= -0.25;
      p.vx *= 0.6;
      p.vz *= 0.6;
      if (Math.abs(p.vy) < 0.4) p.life -= 0.5;
    }
    if (p.life <= 0) state.fallers.splice(i, 1);
  }

  // vacuum
  const beam = ensureVacuumBeam();
  if (state.vacuum) {
    state.vacuum.t += dt;
    const v = state.vacuum;
    const k = 1 - v.t / v.life;
    beam.visible = k > 0;
    beam.position.set(v.x, 0.7, v.z);
    const sc = v.radius * (0.6 + Math.sin(v.t * 10) * 0.1);
    beam.scale.set(sc, 1.6 + Math.sin(v.t * 8) * 0.2, sc);
    beam.material.opacity = 0.4 * k;
    if (v.t < 1.4) cleanAllInRadius(v.x, v.z, v.radius, 25 * dt);
    spawnParticles(v.x, 0.3, v.z, 2, 0xb3e5ff, 1.5);
    if (v.t >= v.life) { state.vacuum = null; beam.visible = false; }
  } else beam.visible = false;

  // robots AI
  for (const r of state.robots) {
    if (r.bubbleT > 0) {
      r.bubbleT -= dt;
      r.bubbleAge += dt;
    }
    if (r.cleaning > 0) {
      r.cleaning -= dt;
      r.moving = false;
      r.walkPhase += dt * 2;
      if (r.cleaning <= 0 && r.target) {
        cleanMess(r.target, 10);
        r.target = null;
      }
      continue;
    }
    if (!r.target || !state.messes.includes(r.target)) {
      r.target = nearestMess(r.x, r.z);
      if (r.target) {
        const w = nearestWalkable(r.target.x, r.target.z);
        r.tx = w.x;
        r.tz = w.z;
      } else {
        if (Math.hypot(r.tx - r.x, r.tz - r.z) < 0.3) {
          const p = randomFloorPoint();
          r.tx = p.x;
          r.tz = p.z;
        }
      }
    }
    const dx = r.tx - r.x;
    const dz = r.tz - r.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.12) {
      const step = r.speed * dt;
      const nx = r.x + (dx / dist) * Math.min(step, dist);
      const nz = r.z + (dz / dist) * Math.min(step, dist);
      if (walkable(nx, nz)) { r.x = nx; r.z = nz; }
      else if (walkable(nx, r.z)) r.x = nx;
      else if (walkable(r.x, nz)) r.z = nz;
      else {
        const p = randomFloorPoint();
        r.tx = p.x; r.tz = p.z;
      }
      r.rot = Math.atan2(dx, dz);
      r.moving = true;
      r.walkPhase += dt * 8.5;
    } else {
      r.moving = false;
      if (r.target && Math.hypot(r.target.x - r.x, r.target.z - r.z) < 1.4) {
        r.cleaning = 0.7;
      }
    }
  }

  // auto demo
  if (state.autoDemo) {
    state.demoAcc += dt;
    if (state.demoAcc > 2.4) {
      state.demoAcc = 0;
      demoTick();
    }
  }

  syncHumans();
  syncParticles();
  updateCamera(dt);
  syncHud();
}

function updateCamera(dt) {
  const t = state.time;
  const swayX = Math.sin(t * 0.22) * 0.35;
  const swayY = Math.sin(t * 0.18) * 0.08;
  const swayZ = Math.cos(t * 0.17) * 0.28;
  state.camShake = Math.max(0, state.camShake - dt * 1.4);
  state.zoomKick = Math.max(0, state.zoomKick - dt * 0.25);
  const sh = state.camShake;
  const shakeX = (Math.random() - 0.5) * sh * 0.25;
  const shakeY = (Math.random() - 0.5) * sh * 0.2;
  const cam = world.camera;
  const base = world.camBase;
  cam.position.set(
    base.x + swayX + shakeX,
    base.y + swayY + shakeY,
    base.z + swayZ + state.zoomKick * 1.4
  );
  world.look.copy(world.camTarget);
  world.look.x += Math.sin(t * 0.13) * 0.25 + shakeX * 0.5;
  world.look.y += 0.02 * Math.sin(t * 0.2);
  cam.lookAt(world.look);
}

function syncHud() {
  el.levelVal.textContent = String(state.level);
  el.scoreVal.textContent = String(state.score | 0);
  const c = Math.round(state.cleanliness);
  el.cleanVal.textContent = c + "%";
  el.cleanBar.style.transform = `scaleX(${clamp(c / 100, 0, 1)})`;
}

function setStatus(text) {
  el.statusLine.textContent = text;
}

function demoTick() {
  const names = ["zeyd", "elif", "mert", "ayşe", "can", "nisa", "emre", "lara"];
  const chats = ["süpür şunu", "selam!", "temizle", "vay be", "helal olsun", "kaos gelsin", "süt dökülmüş"];
  const roll = Math.random();
  if (roll < 0.45) {
    onChat({ user: pick(names), comment: pick(chats) });
  } else if (roll < 0.75) {
    onLike({ user: pick(names), count: 3 + (Math.random() * 12) | 0 });
  } else if (roll < 0.92) {
    onGift({ user: pick(names), giftName: "Gül", value: 5 + (Math.random() * 15) | 0 });
  } else {
    onGift({ user: pick(names), giftName: "Aslan", value: 40 + (Math.random() * 40) | 0 });
  }
}

function seedPreview() {
  startWave();
  const seeds = [
    { user: "zeyd", comment: "süpür şunu" },
    { user: "elif", comment: "selam!" },
    { user: "mert", comment: "temizle" },
    { user: "ayşe", comment: "helal" },
    { user: "can", comment: "" },
  ];
  // place them visibly in aisles
  const spots = [
    { x: 3.55, z: 2.95, tx: 3.6, tz: -1.2, rot: 3.15 },
    { x: 7.05, z: 2.55, tx: 7.1, tz: -1.8, rot: 3.05 },
    { x: 3.65, z: -1.15, tx: 3.7, tz: -5.2, rot: 3.1 },
    { x: 7.15, z: -1.55, tx: 7.2, tz: -5.8, rot: 3.0 },
    { x: 0.0, z: 1.35, tx: 0.1, tz: -3.6, rot: 3.12 },
  ];
  seeds.forEach((s, i) => {
    const r = spawnRobot(s.user, s.comment);
    r.x = spots[i].x;
    r.z = spots[i].z;
    r.tx = spots[i].tx;
    r.tz = spots[i].tz;
    r.rot = spots[i].rot;
    r.moving = true;
  });
  state.waveDirt = Math.max(40, totalDirt() * 2);
  recomputeClean();
}

function loop() {
  if (!state.running) return;
  const dt = Math.min(0.05, world.clock.getDelta());
  update(dt);
  world.renderer.render(world.scene, world.camera);
  requestAnimationFrame(loop);
}

/* -------------------- socket + settings -------------------- */
const socket = window.io({ transports: ["websocket", "polling"] });

socket.on("connect", () => setStatus("Sunucuya bağlı"));
socket.on("disconnect", () => setStatus("Sunucu koptu"));
socket.on("status", (s) => {
  state.connected = !!s.connected;
  state.platform = s.platform;
  state.handle = s.handle || s.uniqueId || "";
  state.lastError = s.lastError;
  if (s.connected) setStatus(`${s.platform === "youtube" ? "YouTube" : "TikTok"} · @${s.handle || s.uniqueId || "canlı"}`);
  else if (s.lastError) setStatus(s.lastError);
  else if (state.autoDemo) setStatus("Oto-Demo açık");
  else setStatus("Hazır — bağlan veya Oto-Demo");
});
socket.on("live-event", (ev) => {
  if (ev.type === "like") onLike(ev);
  else if (ev.type === "chat") onChat(ev);
  else if (ev.type === "gift") onGift(ev);
  else if (ev.type === "follow") {
    spawnRobot(ev.user || ev.nickname);
    pushFeed(`<b>@${ev.user || ev.nickname}</b> takip etti`);
  }
});
socket.on("connect-error", (e) => {
  showSettingsMsg(e.message || "Bağlantı hatası");
});

function showSettingsMsg(text, ok) {
  el.settingsMsg.hidden = false;
  el.settingsMsg.textContent = text;
  el.settingsMsg.className = "msg" + (ok ? " ok" : "");
}

function loadFields() {
  try {
    const raw = localStorage.getItem("mt-settings");
    if (!raw) return;
    const s = JSON.parse(raw);
    if (s.platform) el.platform.value = s.platform;
    if (s.handle) el.handle.value = s.handle;
    if (s.autoDemo) {
      el.autoDemo.checked = true;
      state.autoDemo = true;
      setStatus("Oto-Demo açık");
    }
  } catch {}
}

function saveFields() {
  try {
    localStorage.setItem("mt-settings", JSON.stringify({
      platform: el.platform.value,
      handle: el.handle.value,
      autoDemo: el.autoDemo.checked,
    }));
  } catch {}
}

function bindUi() {
  el.settingsBtn.addEventListener("click", () => { el.settings.hidden = false; sfx.click(); });
  el.closeSettings.addEventListener("click", () => { el.settings.hidden = true; });
  el.connectBtn.addEventListener("click", () => {
    saveFields();
    socket.emit("connect-platform", { platform: el.platform.value, handle: el.handle.value });
    showSettingsMsg("Bağlanılıyor…", true);
    sfx.click();
  });
  el.disconnectBtn.addEventListener("click", () => {
    socket.emit("disconnect-platform");
    showSettingsMsg("Bağlantı kesildi.", true);
  });
  el.autoDemo.addEventListener("change", () => {
    state.autoDemo = el.autoDemo.checked;
    saveFields();
    setStatus(state.autoDemo ? "Oto-Demo açık" : "Hazır — bağlan veya Oto-Demo");
  });

  const unlock = () => { sfx.unlock(); };
  el.soundPill.addEventListener("click", (e) => { e.stopPropagation(); unlock(); });
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("touchstart", unlock, { passive: true });
  window.addEventListener("keydown", unlock);
  updateSoundPill();
}

/* boot */
initThree();
loadFields();
bindUi();
seedPreview();
world.clock.getDelta();
requestAnimationFrame(loop);

window.MarketGame = {
  state,
  world,
  STORE,
  spawnRobot,
  spawnMess,
  onLike,
  onChat,
  onGift,
  showBubble,
  sfx,
};

