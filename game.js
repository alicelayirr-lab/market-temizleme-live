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
  guideLeftBody: document.getElementById("guideLeftBody"),
  guideRightBody: document.getElementById("guideRightBody"),
  listGifts: document.getElementById("listGifts"),
  listLikes: document.getElementById("listLikes"),
  listChats: document.getElementById("listChats"),
  motivator: document.getElementById("motivator"),
  roundChip: document.getElementById("roundChip"),
  comboPop: document.getElementById("comboPop"),
};

const STORE = "Zeyd Süper Market";
const MAX_ROBOTS = 10;
const MAX_MESSES = 48;
const MAX_PARTICLES = 280;
const MAX_FALLERS = 70;
const MAX_PETS = 5;
const HW = 8.8;
const Z_BACK = -15.2;
const Z_FRONT = 8.4;
const CEIL_Y = 9.15;
const ENTRANCE = { x: 0, z: 7.55 };
const ROUND_SEC = 240;

const LEFT_SHELF = { x: -7.45, z0: -11.2, z1: 3.4, halfW: 0.62 };
const RIGHT_SHELF = { x: 7.45, z0: -11.2, z1: 3.4, halfW: 0.62 };
const SHELF_Y = [0.42, 0.98, 1.54, 2.10, 2.66];

const OUTFITS = [
  { top: 0xc62828, bottom: 0x212121, shoes: 0x111111, hair: 0x1a120c, skin: 0xe8be9c },
  { top: 0x6d4c41, bottom: 0x2a2a2a, shoes: 0x3e2723, hair: 0x3b2218, skin: 0xc68642 },
  { top: 0x1a237e, bottom: 0x1565c0, shoes: 0xf5f5f5, hair: 0x111111, skin: 0xf1c27d },
  { top: 0xe91e8c, bottom: 0xf4d06f, shoes: 0x222222, hair: 0xb5651d, skin: 0xffe0bd, shorts: true },
  { top: 0x2e7d32, bottom: 0x37474f, shoes: 0xc62828, hair: 0x4a3120, skin: 0xddb892 },
  { top: 0xff8a65, bottom: 0x455a64, shoes: 0xeeeeee, hair: 0xf3d28c, skin: 0xffe0bd },
  { top: 0x6a1b9a, bottom: 0x212121, shoes: 0x000000, hair: 0x1c1c1c, skin: 0xc68642 },
  { top: 0x00838f, bottom: 0x5d4037, shoes: 0xffeb3b, hair: 0x6d4c41, skin: 0xe0ac69 },
  { top: 0xf9a825, bottom: 0x1b5e20, shoes: 0xffffff, hair: 0x4e342e, skin: 0xffe0bd },
  { top: 0x37474f, bottom: 0x90a4ae, shoes: 0x212121, hair: 0xefebe9, skin: 0xe0ac69 },
];

const GIFT_CATALOG = [
  { keys: ["rose", "gul", "tiktok", "heart me", "gg", "bravo"], diamonds: 1, icon: "🌹", name: "Gül / TikTok", effect: "Temizlik spreyi", kind: "spray" },
  { keys: ["finger heart", "parmak"], diamonds: 5, icon: "💛", name: "Finger Heart", effect: "Kalp — iyileştir", kind: "heal" },
  { keys: ["perfume", "parfum"], diamonds: 20, icon: "🧴", name: "Perfume", effect: "Market parfümü", kind: "perfume" },
  { keys: ["buket", "bouquet", "flower bouquet", "flowers", "cicek", "flower"], diamonds: 20, icon: "💐", name: "Buket", effect: "Temizlik süpürgesi", kind: "broom", special: true, ids: [] },
  { keys: ["donat", "doughnut", "donut", "camasir", "bleach"], diamonds: 30, icon: "🍩", name: "Donat", effect: "Çamaşır suyu", kind: "bleach", special: true },
  { keys: ["cay", "tea", "cup of tea", "cay bardagi"], diamonds: 50, icon: "🍵", name: "Çay", effect: "Mola", kind: "tea", special: true },
  { keys: ["hand heart", "hand hearts", "confetti", "konfeti", "mishka", "kabuk"], diamonds: 100, icon: "🫶", name: "Hand Hearts / Confetti", effect: "Paspas saldırısı", kind: "attack-mop" },
  { keys: ["sunglasses", "gunes gozluk", "love you", "kalpler", "hearts"], diamonds: 199, icon: "🕶️", name: "Sunglasses", effect: "Şık paspas darbesi", kind: "attack-mop" },
  { keys: ["corgi", "kelebek", "butterfly", "panda"], diamonds: 299, icon: "🐕", name: "Corgi", effect: "Köpek kirleri yer", kind: "corgi" },
  { keys: ["money gun", "money rain", "gem gun"], diamonds: 500, icon: "💸", name: "Money Gun", effect: "Para yağmuru + araba", kind: "attack-cart" },
  { keys: ["kugu", "swan", "kugusu"], diamonds: 699, icon: "🦢", name: "Kuğu", effect: "Her yer pislik!", kind: "swan-mess", special: true, ids: [5897] },
  { keys: ["galaxy"], diamonds: 1000, icon: "🌌", name: "Galaxy", effect: "Market Bossu", kind: "attack-boss" },
  { keys: ["diamond gun", "private jet"], diamonds: 5000, icon: "💎", name: "Diamond Gun", effect: "Mağaza olayı", kind: "attack-store" },
  { keys: ["lion", "leon", "aslan"], diamonds: 29999, icon: "🦁", name: "Lion", effect: "Tam kaos", kind: "chaos" },
  { keys: ["universe"], diamonds: 44999, icon: "✨", name: "Universe", effect: "Efsane kaos", kind: "chaos" },
];

const ACTION_PAGES = [
  `<div class="row-g"><span class="ic">❤️</span><span><b>Beğeni</b> = Hızlan</span></div>
   <div class="row-g"><span class="ic">💬</span><span><b>katıl</b> = Oyuna gir</span></div>`,
  `<div class="row-g"><span class="ic">💬</span><span><b>saldır</b> = Yakındakine saldır</span></div>
   <div class="row-g"><span class="ic">🔁</span><span><b>Paylaş</b> = güçlendirici</span></div>`,
  `<div class="row-g"><span class="ic">👤</span><span><b>Takip</b> = şapka</span></div>
   <div class="row-g"><span class="ic">🎁</span><span><b>100+ elmas</b> = saldırı</span></div>`,
];
const GIFT_PAGES = [
  `<div class="row-g"><span class="ic">💐</span><span><b>Buket 20</b> = Temizlik süpürgesi</span></div>
   <div class="row-g"><span class="ic">🍩</span><span><b>Donat 30</b> = Çamaşır suyu</span></div>`,
  `<div class="row-g"><span class="ic">🍵</span><span><b>Çay 50</b> = Mola</span></div>
   <div class="row-g"><span class="ic">🦢</span><span><b>Kuğu 699</b> = Her yer pislik!</span></div>`,
  `<div class="row-g"><span class="ic">🫶</span><span><b>100</b> Hand Hearts — saldırı</span></div>
   <div class="row-g"><span class="ic">🐕</span><span><b>299</b> Corgi — köpek</span></div>`,
  `<div class="row-g"><span class="ic">💸</span><span><b>500</b> Money Gun — araba</span></div>
   <div class="row-g"><span class="ic">🌌</span><span><b>1000</b> Galaxy — Boss</span></div>`,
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
  pets: [],
  vacuum: null,
  connected: false,
  platform: null,
  handle: "",
  lastError: null,
  autoDemo: false,
  demoAcc: 0,
  bannerT: 0,
  time: 0,
  fps: 60,
  frames: 0,
  fpsT: 0,
  camShake: 0,
  zoomKick: 0,
  viewers: new Map(),
  round: { t: ROUND_SEC, n: 1, gifts: {}, likes: {}, comments: {} },
  combo: { user: "", n: 0, t: 0 },
  guidePage: 0,
  guideT: 0,
  kingName: "",
  attacks: [],
  teaSets: [],
  splashes: [],
};

const world = {
  renderer: null, scene: null, camera: null, clock: null, env: null,
  tmpM: new THREE.Matrix4(), tmpP: new THREE.Vector3(), tmpQ: new THREE.Quaternion(),
  tmpS: new THREE.Vector3(), tmpE: new THREE.Euler(), tmpC: new THREE.Color(),
  camBase: new THREE.Vector3(0.0, 8.25, 14.55),
  camTarget: new THREE.Vector3(0.0, 0.2, -3.1),
  look: new THREE.Vector3(),
  humans: {},
  particles: null, sparkles: null, fallers: null, pets: null, crowns: null, hats: null,
  nameSprites: [], bubbleSprites: [],
  blocks: [],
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
function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = opts.anisotropy ?? 8;
  t.wrapS = opts.wrapS ?? THREE.RepeatWrapping;
  t.wrapT = opts.wrapT ?? THREE.RepeatWrapping;
  if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
  t.needsUpdate = true;
  return t;
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function normUser(name) {
  return String(name || "izleyici").replace(/^@/, "").slice(0, 18) || "izleyici";
}

function foldTr(s) {
  return String(s || "")
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .trim();
}
function isJoinCmd(text) {
  const k = foldTr(text);
  return /(^|\s)katil(iyorum|iyor|idim|dim|di|im)?(\s|$|[!.?,])/.test(" " + k + " ") || k === "katil";
}
function isAttackCmd(text) {
  const k = foldTr(text);
  return /(^|\s)saldir(in|iyor(um)?|iyorum)?(\s|$|[!.?,])/.test(" " + k + " ");
}
function resolveGift(giftName, diamonds, giftId) {
  const key = foldTr(giftName);
  const d = Number(diamonds) || 0;
  const id = giftId != null && String(giftId) !== "" ? String(giftId) : "";
  const byId = id ? GIFT_CATALOG.find((g) => (g.ids || []).some((x) => String(x) === id)) : null;
  const byName = key ? GIFT_CATALOG.find((g) => g.keys.some((k) => key.includes(foldTr(k)))) : null;
  const named = byId || byName;
  if (named) {
    if (!(d > 0 && named.diamonds && named.diamonds !== d)) return named;
    // Name matched a catalog gift whose coin value differs (regional lists).
    // Do not steal a different special by diamond alone.
  }
  const exact = GIFT_CATALOG.find((g) => g.special && g.diamonds === d);
  if (exact) return exact;
  if (d >= 20000) return { ...GIFT_CATALOG.at(-1), kind: "chaos", name: giftName || "Büyük Hediye", diamonds: d };
  if (d >= 5000) return { kind: "attack-store", icon: "💎", name: giftName || "Büyük Hediye", effect: "Mağaza olayı", diamonds: d };
  if (d >= 1000) return { kind: "attack-boss", icon: "🌌", name: giftName || "Hediye", effect: "Market Bossu", diamonds: d };
  if (d >= 500) return { kind: "attack-cart", icon: "🛒", name: giftName || "Hediye", effect: "Araba saldırısı", diamonds: d };
  if (d >= 250) return { kind: "corgi", icon: "🐕", name: giftName || "Hediye", effect: "Köpek yardımcısı", diamonds: d };
  if (d >= 100) return { kind: "attack-mop", icon: "🧹", name: giftName || "Hediye", effect: "Paspas saldırısı", diamonds: d };
  if (d >= 15) return { kind: "spray", icon: "🌹", name: giftName || "Hediye", effect: "Sprey", diamonds: d };
  if (d >= 5) return { kind: "heal", icon: "💛", name: giftName || "Hediye", effect: "İyileştir", diamonds: d };
  return { kind: "spray", icon: "🌹", name: giftName || "Hediye", effect: "Sprey", diamonds: d };
}

function viewerOf(name) {
  const key = normUser(name);
  let v = state.viewers.get(key.toLowerCase());
  if (!v) {
    v = { name: key, likes: 0, comments: 0, diamonds: 0, shares: 0, follows: 0, score: 0, roundGifts: 0, roundLikes: 0, roundComments: 0 };
    state.viewers.set(key.toLowerCase(), v);
  }
  return v;
}

/* -------------------- audio -------------------- */
const sfx = {
  ctx: null, master: null, unlocked: false, ambient: null,
  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.72;
    master.connect(ctx.destination);
    this.ctx = ctx; this.master = master;
    return ctx;
  },
  async unlock() {
    const ctx = this.ensure();
    if (!ctx) return false;
    try { if (ctx.state === "suspended") await ctx.resume(); } catch {}
    this.unlocked = ctx.state === "running";
    if (this.unlocked) this.startAmbient();
    updateSoundPill();
    return this.unlocked;
  },
  envGain(dur, peak, when) {
    if (!this.ctx) return null;
    const g = this.ctx.createGain();
    const t0 = when ?? this.ctx.currentTime;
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
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    o.connect(g); o.start(t0); o.stop(t0 + dur + 0.02);
  },
  noise(dur, peak = 0.08, hp = 600, when) {
    if (!this.unlocked || !this.ctx) return;
    const ctx = this.ctx;
    const n = Math.max(1, (ctx.sampleRate * dur) | 0);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp;
    const { g, t0 } = this.envGain(dur, peak, when);
    src.connect(f); f.connect(g); src.start(t0);
  },
  tNow() { return this.ctx ? this.ctx.currentTime : 0; },
  pop() { this.tone(520, 0.09, "triangle", 0.1, 180); this.noise(0.06, 0.05, 900); },
  sparkle() { const t = this.tNow(); for (let i = 0; i < 4; i++) this.tone(900 + i * 220, 0.12, "sine", 0.05, 1400 + i * 80, t + i * 0.04); },
  chime() { const t = this.tNow(); this.tone(523, 0.22, "sine", 0.09); this.tone(659, 0.28, "sine", 0.08, null, t + 0.05); this.tone(784, 0.35, "sine", 0.07, null, t + 0.1); },
  vacuum() { this.noise(0.55, 0.1, 400); this.tone(140, 0.5, "sawtooth", 0.05, 90); },
  splash() { this.noise(0.22, 0.12, 300); this.tone(220, 0.16, "triangle", 0.06, 80); },
  fanfare() { const t = this.tNow(); [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.28, "triangle", 0.08, null, t + i * 0.09)); },
  click() { this.tone(880, 0.05, "square", 0.04); },
  chatPop() { this.tone(740, 0.08, "sine", 0.06, 980); },
  hit() { this.noise(0.16, 0.16, 200); this.tone(160, 0.14, "square", 0.1, 70); this.tone(420, 0.1, "triangle", 0.08); },
  swoosh() { this.noise(0.2, 0.1, 300); this.tone(280, 0.18, "sawtooth", 0.06, 90); },
  crown() { const t = this.tNow(); this.tone(784, 0.2, "sine", 0.09); this.tone(1046, 0.28, "sine", 0.08, null, t + 0.08); this.tone(1318, 0.35, "triangle", 0.07, null, t + 0.16); },
  bark() { const t = this.tNow(); this.tone(420, 0.08, "square", 0.07, 280); this.tone(360, 0.07, "square", 0.05, 200, t + 0.09); },
  broom() { this.noise(0.22, 0.12, 180); this.tone(190, 0.18, "sawtooth", 0.07, 80); this.tone(140, 0.16, "triangle", 0.05, 60); },
  bleach() { this.noise(0.28, 0.14, 900); this.tone(880, 0.12, "sine", 0.05, 1400); this.tone(220, 0.2, "triangle", 0.04, 90); },
  tea() { const t = this.tNow(); this.tone(784, 0.09, "sine", 0.06); this.tone(988, 0.12, "sine", 0.05, null, t + 0.08); this.noise(0.18, 0.04, 1200, t + 0.04); },
  swan() { const t = this.tNow(); this.tone(280, 0.22, "sawtooth", 0.1, 180); this.tone(210, 0.28, "square", 0.08, 140, t + 0.16); this.noise(0.4, 0.14, 250); },
  join() { const t = this.tNow(); this.tone(523, 0.12, "triangle", 0.08); this.tone(659, 0.16, "sine", 0.07, null, t + 0.08); },
  startAmbient() {
    if (!this.unlocked || !this.ctx || this.ambient) return;
    const ctx = this.ctx;
    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.4;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420;
    const g = ctx.createGain(); g.gain.value = 0.022;
    const hum = ctx.createOscillator(); hum.type = "sine"; hum.frequency.value = 72;
    const hg = ctx.createGain(); hg.gain.value = 0.01;
    src.connect(f); f.connect(g); g.connect(this.master);
    hum.connect(hg); hg.connect(this.master);
    src.start(); hum.start();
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
  if (!sfx.unlocked) { b.textContent = "🔇 Sesi Aç"; b.className = "sound-pill locked"; }
  else {
    b.textContent = "🔊 Ses Açık"; b.className = "sound-pill on";
    setTimeout(() => { if (sfx.unlocked) b.classList.add("dim"); }, 2200);
  }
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
function makeFloorTextures() {
  const map = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#4a463e";
    ctx.fillRect(0, 0, w, h);
    const tiles = 2, tw = w / tiles, gutter = 14;
    for (let y = 0; y < tiles; y++) {
      for (let x = 0; x < tiles; x++) {
        const x0 = x * tw + gutter, y0 = y * tw + gutter, twi = tw - gutter * 2;
        const base = 138 + ((x * 5 + y * 3) % 10);
        const g = ctx.createLinearGradient(x0, y0, x0 + twi, y0 + twi);
        g.addColorStop(0, `rgb(${base + 8},${base},${base - 12})`);
        g.addColorStop(1, `rgb(${base - 16},${base - 20},${base - 28})`);
        ctx.fillStyle = g;
        ctx.fillRect(x0, y0, twi, twi);
        ctx.globalAlpha = 0.28;
        for (let i = 0; i < 16; i++) {
          ctx.strokeStyle = i % 2 ? "#8a8276" : "#6a6358";
          ctx.lineWidth = 0.9 + (i % 3) * 0.4;
          ctx.beginPath();
          let px = x0 + ((i * 73 + x * 40) % twi), py = y0 + 4;
          ctx.moveTo(px, py);
          for (let k = 0; k < 8; k++) { px += Math.sin(i * 1.7 + k) * 18 + 6; py += twi / 8; ctx.lineTo(px, py); }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
  }, { repeat: [9, 10], anisotropy: 8 });
  const rough = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#777"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#c8c8c8";
    const tiles = 2, tw = w / tiles, gutter = 6;
    for (let y = 0; y < tiles; y++) for (let x = 0; x < tiles; x++)
      ctx.fillRect(x * tw + gutter, y * tw + gutter, tw - gutter * 2, tw - gutter * 2);
  }, { repeat: [9, 10] });
  rough.colorSpace = THREE.NoColorSpace;
  return { map, rough };
}
function makeCityBackdrop() {
  return canvasTex(2048, 1024, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, "#4a6a88"); sky.addColorStop(0.55, "#7f9bb0"); sky.addColorStop(1, "#9aaab3");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    const groundY = h * 0.72;
    const buildings = [
      { x: 40, w: 180, h: 420, c: "#c4beB3" }, { x: 200, w: 150, h: 520, c: "#b4a494" },
      { x: 340, w: 220, h: 380, c: "#d5cfc4" }, { x: 540, w: 160, h: 470, c: "#a8b2b8" },
      { x: 690, w: 250, h: 350, c: "#cbbba8" }, { x: 920, w: 190, h: 500, c: "#bdb4a6" },
      { x: 1100, w: 210, h: 410, c: "#c9d0d5" }, { x: 1290, w: 170, h: 560, c: "#b29e88" },
      { x: 1450, w: 230, h: 390, c: "#d4d0c8" }, { x: 1660, w: 180, h: 450, c: "#a7b2a6" },
      { x: 1820, w: 200, h: 330, c: "#c8bfB2" },
    ];
    for (const b of buildings) {
      const y = groundY - b.h;
      ctx.fillStyle = b.c; ctx.fillRect(b.x, y, b.w, b.h);
      ctx.fillStyle = "rgba(255, 236, 190, 0.7)";
      const cols = Math.max(3, (b.w / 28) | 0), rows = Math.max(5, (b.h / 32) | 0);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (Math.random() > 0.15) ctx.fillRect(b.x + 10 + c * ((b.w - 20) / cols), y + 16 + r * ((b.h - 30) / rows), 10, 14);
      }
    }
    ctx.fillStyle = "#b7b1a7"; ctx.fillRect(0, groundY, w, 36);
    ctx.fillStyle = "#6f747b"; ctx.fillRect(0, groundY + 36, w, h - groundY - 36);
    ctx.fillStyle = "#e6d56a";
    for (let x = 0; x < w; x += 70) ctx.fillRect(x, groundY + 90, 36, 6);
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}
function makeSignTexture() {
  return canvasTex(2048, 384, (ctx, w, h) => {
    ctx.fillStyle = "#d8d0c4"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#0f6b4c"; ctx.fillRect(0, 0, w, 18); ctx.fillRect(0, h - 18, w, 18);
    ctx.font = "bold 168px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("Zeyd Süper Market", w / 2, h / 2 + 4);
    ctx.fillStyle = "#c9a017"; ctx.fillRect(w * 0.18, h * 0.82, w * 0.64, 8);
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}
function makeWoodTex() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#c48a4a"; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      ctx.fillStyle = y % 18 < 1 ? "#a56d38" : `rgba(90,50,18,${0.04 + (y % 7) * 0.01})`;
      ctx.fillRect(0, y, w, 1);
    }
  }, { anisotropy: 4 });
}
function makeMetalTex() {
  return canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#c5c9ce"); g.addColorStop(1, "#9aa1a8");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}
function makeBoxLabel({ bg, stripe, brand, sub, icon, iconColor }) {
  return canvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    if (stripe) { ctx.fillStyle = stripe; ctx.fillRect(0, 0, w, 54); }
    ctx.fillStyle = "#fff"; ctx.font = "bold 36px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.fillText(brand, w / 2, stripe ? 38 : 44);
    if (icon === "fruit") { ctx.fillStyle = iconColor || "#e53935"; ctx.beginPath(); ctx.arc(w / 2, h * 0.42, 42, 0, 6.28); ctx.fill(); }
    else if (icon === "bowl") { ctx.fillStyle = iconColor || "#ffe082"; ctx.beginPath(); ctx.arc(w / 2, h * 0.42, 40, 0, Math.PI, true); ctx.fill(); }
    else if (icon === "bean") { ctx.fillStyle = "#5d4037"; ctx.beginPath(); ctx.ellipse(w / 2, h * 0.44, 28, 40, 0.3, 0, 6.28); ctx.fill(); }
    else if (icon === "chip") { ctx.fillStyle = "#ffd54f"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(w / 2 + (i - 2) * 16, h * 0.44, 16, 10, 0.4, 0, 6.28); ctx.fill(); } }
    else if (icon === "berry") { ctx.fillStyle = "#e91e63"; ctx.beginPath(); ctx.arc(w / 2, h * 0.44, 36, 0, 6.28); ctx.fill(); }
    else if (icon === "cup") { ctx.fillStyle = "#fff"; ctx.fillRect(w / 2 - 28, h * 0.36, 56, 50); }
    else if (icon === "cookie") { ctx.fillStyle = "#d4a017"; ctx.beginPath(); ctx.arc(w / 2, h * 0.44, 40, 0, 6.28); ctx.fill(); }
    ctx.fillStyle = stripe ? "#fff" : "#333"; ctx.font = "bold 22px Segoe UI, system-ui, sans-serif";
    ctx.fillText(sub || "", w / 2, h * 0.72);
    drawBarcode(ctx, 40, h - 28, w - 80, 16);
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}
function makeCanLabel({ bg, stripe, brand, sub }) {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = stripe || "#fff"; ctx.fillRect(0, 70, w, 70);
    ctx.fillStyle = "#111"; ctx.font = "bold 40px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(brand, w / 2, 105);
    ctx.font = "18px Segoe UI, system-ui, sans-serif"; ctx.fillText(sub || "", w / 2, 150);
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping });
}
function makePriceTagTex() {
  return canvasTex(128, 32, (ctx, w, h) => {
    ctx.fillStyle = "#e6b800"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#1a1a1a"; ctx.font = "bold 14px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("12,90  •  24,50", w / 2, h / 2 + 1);
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, repeat: [8, 1] });
}

function matStd(params) { return new THREE.MeshStandardMaterial(params); }
function addShadow(mesh, receive = true, cast = true) { mesh.receiveShadow = receive; mesh.castShadow = cast; return mesh; }
function instanced(geo, material, count, name) {
  const mesh = new THREE.InstancedMesh(geo, material, count);
  mesh.count = 0; mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = name || "";
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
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
  renderer.toneMappingExposure = 0.74;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x5e686e, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x5e686e);
  scene.fog = new THREE.Fog(0x6a726c, 22, 46);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / Math.max(1, window.innerHeight), 0.12, 90);
  camera.position.copy(world.camBase);
  camera.lookAt(world.camTarget);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.06).texture;
  scene.environment = env;
  pmrem.dispose();

  world.renderer = renderer; world.scene = scene; world.camera = camera; world.env = env;
  world.clock = { _t: performance.now(), getDelta() { const n = performance.now(); const d = Math.min(0.1, (n - this._t) / 1000); this._t = n; return d; } };

  buildStore();
  buildHumans();
  buildParticles();
  window.addEventListener("resize", onResize, { passive: true });
  onResize();
}
function onResize() {
  const w = window.innerWidth, h = Math.max(1, window.innerHeight);
  world.camera.aspect = w / h;
  world.camera.updateProjectionMatrix();
  world.renderer.setSize(w, h, false);
  world.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
}

function addBlock(x0, x1, z0, z1) { world.blocks.push({ x0, x1, z0, z1 }); }

function buildStore() {
  const scene = world.scene;
  const floorTex = makeFloorTextures();
  const metalTex = makeMetalTex();
  const woodTex = makeWoodTex();
  const cityTex = makeCityBackdrop();
  const signTex = makeSignTexture();
  const tagTex = makePriceTagTex();

  scene.add(new THREE.AmbientLight(0xffefe0, 0.2));
  scene.add(new THREE.HemisphereLight(0xd8e0e8, 0x8a7a64, 0.28));
  const sun = new THREE.DirectionalLight(0xffe0b8, 1.12);
  sun.position.set(5, 11, -14);
  sun.target.position.set(0, 0, -1);
  scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 46;
  sun.shadow.camera.left = -18; sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
  sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.035;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xb8c4d0, 0.16);
  fill.position.set(-8, 7, 10);
  scene.add(fill);
  const warm = new THREE.PointLight(0xffd0a0, 2.4, 22, 1.8);
  warm.position.set(0, 4.6, -1);
  scene.add(warm);

  const floor = addShadow(new THREE.Mesh(
    new THREE.PlaneGeometry(HW * 2 + 2, 32),
    matStd({ map: floorTex.map, roughnessMap: floorTex.rough, roughness: 0.58, metalness: 0.03, envMapIntensity: 0.18, color: 0xb7ae9e })
  ), true, false);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -2);
  scene.add(floor);

  const wallMat = matStd({ color: 0xc4bbb0, roughness: 0.9, metalness: 0.02, envMapIntensity: 0.1 });
  const trimMat = matStd({ color: 0xb0a89c, roughness: 0.72, metalness: 0.05 });
  function wall(w, h, x, y, z, ry) {
    const m = addShadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), wallMat), true, true);
    m.position.set(x, y, z); m.rotation.y = ry || 0; scene.add(m);
  }
  wall((Z_FRONT - Z_BACK) + 0.6, CEIL_Y, -HW, CEIL_Y / 2, (Z_FRONT + Z_BACK) / 2, Math.PI / 2);
  wall((Z_FRONT - Z_BACK) + 0.6, CEIL_Y, HW, CEIL_Y / 2, (Z_FRONT + Z_BACK) / 2, Math.PI / 2);
  const lintel = addShadow(new THREE.Mesh(new THREE.BoxGeometry(HW * 2, 0.55, 0.24), trimMat), true, true);
  lintel.position.set(0, CEIL_Y - 0.22, Z_FRONT);
  scene.add(lintel);
  const stripeMat = matStd({ color: 0x0f6b4c, roughness: 0.5, metalness: 0.1 });
  for (const x of [-HW + 0.09, HW - 0.09]) {
    const s = addShadow(new THREE.Mesh(new THREE.BoxGeometry((Z_FRONT - Z_BACK) * 0.9, 0.16, 0.04), stripeMat), false, false);
    s.position.set(x, 3.15, (Z_FRONT + Z_BACK) / 2);
    s.rotation.y = Math.PI / 2;
    scene.add(s);
  }

  buildStorefront(cityTex, signTex);
  buildCeiling();
  buildSideShelves(metalTex, tagTex);
  buildBackCoolers();
  buildBackProduce(woodTex);
  buildCheckout(woodTex, metalTex);

  // collision blocks
  addBlock(LEFT_SHELF.x - LEFT_SHELF.halfW, LEFT_SHELF.x + LEFT_SHELF.halfW, LEFT_SHELF.z0, LEFT_SHELF.z1);
  addBlock(RIGHT_SHELF.x - RIGHT_SHELF.halfW, RIGHT_SHELF.x + RIGHT_SHELF.halfW, RIGHT_SHELF.z0, RIGHT_SHELF.z1);
  addBlock(-4.2, -2.2, 4.6, 6.15);
  addBlock(2.2, 4.2, 4.6, 6.15);
  addBlock(-6.6, -0.4, Z_BACK, Z_BACK + 1.9);
  addBlock(0.4, 6.6, Z_BACK, Z_BACK + 1.9);
}

function buildStorefront(cityTex, signTex) {
  const scene = world.scene;
  const frameMat = matStd({ color: 0x1c1f24, roughness: 0.45, metalness: 0.55, envMapIntensity: 0.5 });
  const glassMat = matStd({ color: 0xc5dce8, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.22, envMapIntensity: 1.2, side: THREE.DoubleSide });
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 15),
    matStd({ map: cityTex, roughness: 1, metalness: 0, envMapIntensity: 0, emissive: 0xffffff, emissiveMap: cityTex, emissiveIntensity: 0.16 })
  );
  backdrop.position.set(0, 4.0, Z_BACK - 4.2);
  scene.add(backdrop);

  const transomH = 1.05, winTop = CEIL_Y - 0.12, winBot = 0.28;
  const glassH = winTop - transomH - winBot, glassY = winBot + glassH / 2;
  const backWallTop = addShadow(new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 0.4, transomH, 0.22), matStd({ color: 0xe6e0d6, roughness: 0.86 })), true, true);
  backWallTop.position.set(0, winTop - transomH / 2, Z_BACK);
  scene.add(backWallTop);
  const fascia = addShadow(new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 0.78),
    matStd({ map: signTex, roughness: 0.45, metalness: 0.08, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.06 })
  ), false, false);
  fascia.position.set(0, winTop - transomH / 2, Z_BACK + 0.14);
  scene.add(fascia);
  const hang = addShadow(new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.62, 0.08),
    matStd({ map: signTex, roughness: 0.4, metalness: 0.1, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.08 })
  ), false, true);
  hang.position.set(0, 4.35, -7.4);
  scene.add(hang);

  const sill = addShadow(new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 0.4, 0.26, 0.34), frameMat), true, true);
  sill.position.set(0, 0.13, Z_BACK + 0.05);
  scene.add(sill);
  const panes = 5, totalW = HW * 2 - 0.4, paneW = totalW / panes, frameT = 0.08;
  let gi = 0, fi = 0;
  const glassMesh = instanced(new THREE.BoxGeometry(1, 1, 1), glassMat, panes * 2, "glass");
  const frameMesh = instanced(new THREE.BoxGeometry(1, 1, 1), frameMat, 60, "frames");
  setInst(frameMesh, fi++, -totalW / 2, glassY, Z_BACK, frameT * 1.8, glassH + 0.2, 0.18);
  setInst(frameMesh, fi++, totalW / 2, glassY, Z_BACK, frameT * 1.8, glassH + 0.2, 0.18);
  setInst(frameMesh, fi++, 0, winBot + glassH + 0.04, Z_BACK, totalW, 0.1, 0.16);
  for (let i = 0; i < panes; i++) {
    const x = -totalW / 2 + paneW * (i + 0.5);
    setInst(frameMesh, fi++, x - paneW / 2, glassY, Z_BACK, frameT, glassH, 0.16);
    setInst(frameMesh, fi++, x, glassY, Z_BACK, paneW, 0.06, 0.14);
    const h1 = glassH * 0.52, h2 = glassH * 0.42;
    setInst(glassMesh, gi++, x, winBot + h1 / 2 + 0.04, Z_BACK + 0.02, paneW - 0.1, h1, 0.03);
    setInst(glassMesh, gi++, x, winBot + h1 + 0.06 + h2 / 2, Z_BACK + 0.02, paneW - 0.1, h2, 0.03);
  }
  commitInst(glassMesh, gi); commitInst(frameMesh, fi);
}

function buildCeiling() {
  const scene = world.scene;
  const ceil = addShadow(new THREE.Mesh(
    new THREE.BoxGeometry(HW * 2 + 0.6, 0.12, (Z_FRONT - Z_BACK) + 1.0),
    matStd({ color: 0xe6e8eb, roughness: 0.92, metalness: 0.02 })
  ), true, false);
  ceil.position.set(0, CEIL_Y, (Z_FRONT + Z_BACK) / 2);
  scene.add(ceil);
  const ledMat = matStd({ color: 0xfff6ea, emissive: 0xffe8c8, emissiveIntensity: 0.7, roughness: 0.45, metalness: 0.1 });
  const leds = instanced(new THREE.BoxGeometry(1.6, 0.05, 0.4), ledMat, 40, "leds");
  let li = 0;
  for (const x of [-6.2, -2.0, 2.0, 6.2]) {
    for (let z = Z_BACK + 2; z < Z_FRONT - 0.8; z += 2.6) setInst(leds, li++, x, CEIL_Y - 0.2, z);
  }
  commitInst(leds, li);
  for (const [x, z, i] of [[-5, -6, 6], [5, -6, 6], [0, 1, 7]]) {
    const p = new THREE.PointLight(0xffe6c0, i, 13, 1.7);
    p.position.set(x, 5.1, z);
    scene.add(p);
  }
}


function buildSideShelves(metalTex, tagTex) {
  const shelfMat = matStd({ color: 0xcfd4d8, map: metalTex, roughness: 0.4, metalness: 0.4, envMapIntensity: 0.45 });
  const boardMat = matStd({ color: 0xdee3e7, roughness: 0.45, metalness: 0.25 });
  const kickMat = matStd({ color: 0xb4bbc1, roughness: 0.5, metalness: 0.25 });
  const tagMat = matStd({ map: tagTex, color: 0xffffff, roughness: 0.5, metalness: 0.05, emissive: 0xc9a000, emissiveIntensity: 0.08 });

  const posts = instanced(new THREE.BoxGeometry(0.07, 2.85, 0.07), shelfMat, 40, "posts");
  const boards = instanced(new THREE.BoxGeometry(1, 0.04, 1), boardMat, 120, "boards");
  const backs = instanced(new THREE.BoxGeometry(0.05, 2.7, 1), shelfMat, 8, "backs");
  const kicks = instanced(new THREE.BoxGeometry(1.16, 0.16, 1), kickMat, 8, "kicks");
  const tags = instanced(new THREE.BoxGeometry(1, 0.08, 0.045), tagMat, 120, "tags");

  let pi = 0, bi = 0, ki = 0, ti = 0, ri = 0;
  const units = [
    { ax: LEFT_SHELF.x, z0: LEFT_SHELF.z0, z1: LEFT_SHELF.z1, face: 1 },
    { ax: RIGHT_SHELF.x, z0: RIGHT_SHELF.z0, z1: RIGHT_SHELF.z1, face: -1 },
  ];
  const segs = 6;
  for (const u of units) {
    const len = u.z1 - u.z0;
    const mid = (u.z0 + u.z1) / 2;
    const segLen = len / segs;
    setInst(backs, ri++, u.ax, 1.42, mid, 1, 1, len);
    setInst(kicks, ki++, u.ax, 0.08, mid, 1, 1, len);
    for (let s = 0; s <= segs; s++) {
      const z = u.z0 + s * segLen;
      setInst(posts, pi++, u.ax - 0.5, 1.45, z);
      setInst(posts, pi++, u.ax + 0.5, 1.45, z);
    }
    for (const y of SHELF_Y) {
      for (let s = 0; s < segs; s++) {
        const z = u.z0 + (s + 0.5) * segLen;
        setInst(boards, bi++, u.ax, y, z, 1.12, 1, segLen - 0.05);
        const tagX = u.ax + u.face * 0.58;
        setInst(tags, ti++, tagX, y - 0.01, z, segLen - 0.06, 1.15, 1.15, 0, u.face === 1 ? -Math.PI / 2 : Math.PI / 2, 0);
      }
    }
    setInst(boards, bi++, u.ax, 2.95, mid, 1.16, 1.4, len + 0.04);
  }
  commitInst(posts, pi); commitInst(boards, bi); commitInst(backs, ri); commitInst(kicks, ki); commitInst(tags, ti);
  stockWallShelves();
}

function stockWallShelves() {
  const products = [
    { key: "fruto", geo: new THREE.BoxGeometry(0.16, 0.26, 0.10),
      mat: matStd({ map: makeBoxLabel({ bg: "#2e9b4c", stripe: "#1b6b32", brand: "FrutO", sub: "ELMA SUYU", icon: "fruit" }), roughness: 0.5 }), yOff: 0.14 },
    { key: "cereal", geo: new THREE.BoxGeometry(0.18, 0.28, 0.08),
      mat: matStd({ map: makeBoxLabel({ bg: "#1565c0", stripe: "#0d47a1", brand: "CRISPO", sub: "Mısır Gevreği", icon: "bowl" }), roughness: 0.5 }), yOff: 0.15 },
    { key: "coffee", geo: new THREE.BoxGeometry(0.15, 0.22, 0.09),
      mat: matStd({ map: makeBoxLabel({ bg: "#d7c3a3", stripe: "#5d4037", brand: "KAFE", sub: "ÖĞÜTÜLMÜŞ", icon: "bean" }), roughness: 0.55 }), yOff: 0.12 },
    { key: "chips", geo: new THREE.BoxGeometry(0.14, 0.22, 0.07),
      mat: matStd({ map: makeBoxLabel({ bg: "#e53935", stripe: "#ffd600", brand: "CIPSO", sub: "Baharatlı", icon: "chip" }), roughness: 0.6 }), yOff: 0.12 },
    { key: "berry", geo: new THREE.BoxGeometry(0.12, 0.22, 0.08),
      mat: matStd({ map: makeBoxLabel({ bg: "#f8bbd0", stripe: "#e91e63", brand: "ÇilekSüt", sub: "Çilekli Süt", icon: "berry" }), roughness: 0.45 }), yOff: 0.12 },
    { key: "cookie", geo: new THREE.BoxGeometry(0.18, 0.16, 0.07),
      mat: matStd({ map: makeBoxLabel({ bg: "#1e88e5", stripe: "#0d47a1", brand: "BİSKO", sub: "Kakaolu", icon: "cookie" }), roughness: 0.5 }), yOff: 0.09 },
    { key: "soda", geo: new THREE.CylinderGeometry(0.038, 0.038, 0.18, 10),
      mat: matStd({ map: makeCanLabel({ bg: "#d32f2f", stripe: "#fff", brand: "SODA", sub: "330 ml" }), roughness: 0.3, metalness: 0.3 }), yOff: 0.10 },
  ];
  for (const p of products) {
    p.mat.envMapIntensity = 0.25;
    p.mesh = instanced(p.geo, p.mat, 500, p.key);
    p.i = 0;
  }
  const typesL = ["fruto", "soda", "berry", "cereal", "cookie"];
  const typesR = ["coffee", "chips", "cookie", "fruto", "soda"];
  function fill(ax, z0, z1, face, types) {
    const along = z1 - z0 - 0.2;
    for (let ti = 0; ti < SHELF_Y.length; ti++) {
      const y = SHELF_Y[ti];
      const kind = types[ti % types.length];
      const p = products.find((d) => d.key === kind);
      const gap = kind === "soda" ? 0.13 : 0.2;
      const n = Math.max(4, Math.floor(along / gap));
      for (let k = 0; k < n; k++) {
        if (p.i >= 490) break;
        const z = z0 + 0.15 + (k + 0.5) * (along / n);
        setInst(p.mesh, p.i++, ax + face * 0.32, y + p.yOff + 0.02, z, 1, 1, 1, 0, face === 1 ? 0 : Math.PI, 0);
      }
    }
  }
  fill(LEFT_SHELF.x, LEFT_SHELF.z0, LEFT_SHELF.z1, 1, typesL);
  fill(RIGHT_SHELF.x, RIGHT_SHELF.z0, RIGHT_SHELF.z1, -1, typesR);
  for (const p of products) commitInst(p.mesh, p.i);
}

function buildBackCoolers() {
  const bodyMat = matStd({ color: 0xdce3ea, roughness: 0.38, metalness: 0.32 });
  const headMat = matStd({ color: 0x0d47a1, roughness: 0.4, metalness: 0.15, emissive: 0x1565c0, emissiveIntensity: 0.7 });
  const glassMat = matStd({ color: 0xc5dce8, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.22, envMapIntensity: 1.1 });
  const glowMat = matStd({ color: 0xe8f4ff, emissive: 0xc5def5, emissiveIntensity: 0.5, roughness: 1, metalness: 0 });
  const n = 4;
  const bodies = instanced(new THREE.BoxGeometry(0.72, 2.6, 1.7), bodyMat, n, "coolBody");
  const heads = instanced(new THREE.BoxGeometry(0.8, 0.62, 1.74), headMat, n, "coolHead");
  const glasses = instanced(new THREE.BoxGeometry(0.04, 2.05, 1.5), glassMat, n, "coolGlass");
  const glows = instanced(new THREE.BoxGeometry(0.5, 2.2, 1.5), glowMat, n, "coolGlow");
  for (let i = 0; i < n; i++) {
    const x = -5.6 + i * 1.85;
    const z = Z_BACK + 0.85;
    const ry = Math.PI / 2;
    setInst(bodies, i, x, 1.3, z, 1, 1, 1, 0, ry, 0);
    setInst(heads, i, x, 2.86, z + 0.01, 1, 1, 1, 0, ry, 0);
    setInst(glasses, i, x, 1.25, z + 0.36, 1, 1, 1, 0, ry, 0);
    setInst(glows, i, x, 1.3, z - 0.02, 1, 1, 1, 0, ry, 0);
  }
  commitInst(bodies, n); commitInst(heads, n); commitInst(glasses, n); commitInst(glows, n);
}

function makeCrateGeo() {
  const wood = [];
  for (let i = 0; i < 5; i++) { const g = new THREE.BoxGeometry(0.52, 0.025, 0.07); g.translate(0, 0.02, -0.20 + i * 0.10); wood.push(g); }
  for (const sx of [-0.26, 0.26]) { const side = new THREE.BoxGeometry(0.03, 0.22, 0.54); side.translate(sx, 0.13, 0); wood.push(side); }
  for (const sz of [-0.26, 0.26]) {
    for (let i = 0; i < 3; i++) { const g = new THREE.BoxGeometry(0.54, 0.04, 0.025); g.translate(0, 0.05 + i * 0.08, sz); wood.push(g); }
  }
  return mergeGeometries(wood, false);
}
function makeBananaGeo() {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.07, 0, 0), new THREE.Vector3(0, 0.085, 0), new THREE.Vector3(0.07, 0.01, 0));
  return new THREE.TubeGeometry(curve, 10, 0.022, 6, false);
}

function buildBackProduce(woodTex) {
  const woodMat = matStd({ map: woodTex, color: 0xd2a060, roughness: 0.62, metalness: 0.04 });
  const standMat = matStd({ color: 0xb8874a, map: woodTex, roughness: 0.58, metalness: 0.04 });
  const stand = addShadow(new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.55, 1.2), standMat), true, true);
  stand.position.set(3.6, 0.27, Z_BACK + 0.9);
  world.scene.add(stand);
  const crates = instanced(makeCrateGeo(), woodMat, 24, "crates");
  const apples = instanced(new THREE.SphereGeometry(0.045, 8, 6), matStd({ color: 0xd32f2f, roughness: 0.45 }), 160, "apples");
  const oranges = instanced(new THREE.SphereGeometry(0.042, 8, 6), matStd({ color: 0xfb8c00, roughness: 0.5 }), 160, "oranges");
  const bananas = instanced(makeBananaGeo(), matStd({ color: 0xe8c52a, roughness: 0.48 }), 80, "bananas");
  let ci = 0, ai = 0, oi = 0, bi = 0;
  for (let i = 0; i < 8; i++) {
    const x = 1.2 + i * 0.7, z = Z_BACK + 0.95, y = 0.68, tilt = 0.15;
    setInst(crates, ci++, x, y, z, 1.1, 1.05, 1.1, tilt, 0, 0);
    const fruit = i % 3;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const fx = x - 0.16 + c * 0.1, fz = z - 0.12 + r * 0.1, fy = y + 0.05;
      if (fruit === 0 && ai < 160) setInst(apples, ai++, fx, fy, fz);
      else if (fruit === 1 && oi < 160) setInst(oranges, oi++, fx, fy, fz);
      else if (bi < 80) setInst(bananas, bi++, fx, fy, fz, 1, 1, 1, 0.2, rand(0, 3), tilt);
    }
  }
  commitInst(crates, ci); commitInst(apples, ai); commitInst(oranges, oi); commitInst(bananas, bi);
}

function buildCheckout(woodTex, metalTex) {
  const scene = world.scene;
  const wood = matStd({ map: woodTex, color: 0xc9a06e, roughness: 0.52, metalness: 0.05 });
  const steel = matStd({ map: metalTex, color: 0xb8c0c6, roughness: 0.35, metalness: 0.5 });
  const dark = matStd({ color: 0x3a3f46, roughness: 0.4, metalness: 0.3 });
  for (const x of [-3.2, 3.2]) {
    const base = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.88, 1.0), wood), true, true);
    base.position.set(x, 0.44, 5.35); scene.add(base);
    const top = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.05, 1.04), steel), true, true);
    top.position.set(x, 0.90, 5.35); scene.add(top);
    const screen = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.04), dark), false, true);
    screen.position.set(x + 0.5, 1.55, 5.15); screen.rotation.x = -0.2; scene.add(screen);
  }
}

/* -------------------- humans -------------------- */
function makeNameSprite(name) {
  const label = "@" + String(name || "izleyici").replace(/^@/, "").slice(0, 16);
  const tex = canvasTex(256, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    roundedRect(ctx, 8, 14, w - 16, 36, 16);
    ctx.fillStyle = "rgba(12,16,22,0.78)"; ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "bold 28px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, w / 2, 33);
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const spr = new THREE.Sprite(mat);
  spr.scale.set(0.72, 0.18, 1);
  spr.userData.label = label;
  return spr;
}
function makeBubbleTexture(text) {
  const msg = String(text || "").replace(/\s+/g, " ").trim().slice(0, 28) || "...";
  return canvasTex(320, 120, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    roundedRect(ctx, 12, 8, w - 24, 78, 18);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.strokeStyle = "rgba(20,24,30,0.16)"; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w / 2 - 10, 86); ctx.lineTo(w / 2, 110); ctx.lineTo(w / 2 + 14, 86); ctx.closePath();
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.fillStyle = "#1a1f26"; ctx.font = "bold 32px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(msg, w / 2, 48);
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
function makeBroomGeo() {
  const stick = new THREE.CylinderGeometry(0.016, 0.018, 1.28, 6);
  stick.translate(0, -0.36, 0);
  const head = new THREE.BoxGeometry(0.46, 0.08, 0.12);
  head.translate(0, -1.02, 0);
  const bristle = new THREE.BoxGeometry(0.5, 0.14, 0.14);
  bristle.translate(0, -1.12, 0);
  return mergeGeometries([stick, head, bristle], false);
}
function makeTeaTableGeo() {
  const top = new THREE.CylinderGeometry(0.42, 0.42, 0.045, 12);
  top.translate(0, 0.44, 0);
  const leg = new THREE.CylinderGeometry(0.04, 0.05, 0.44, 8);
  leg.translate(0, 0.22, 0);
  return mergeGeometries([top, leg], false);
}
function makeCupGeo() {
  const cup = new THREE.CylinderGeometry(0.035, 0.03, 0.07, 8);
  cup.translate(0, 0.04, 0);
  return cup;
}

function buildHumans() {
  const skinMat = matStd({ color: 0xffffff, roughness: 0.55, metalness: 0.04, envMapIntensity: 0.15 });
  const clothMat = matStd({ color: 0xffffff, roughness: 0.62, metalness: 0.05 });
  const hairMat = matStd({ color: 0xffffff, roughness: 0.72, metalness: 0.02 });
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
    broom: instanced(makeBroomGeo(), matStd({ color: 0x8d6e3c, roughness: 0.55, metalness: 0.04 }), MAX_ROBOTS, "broom"),
    cup: instanced(makeCupGeo(), matStd({ color: 0xf2efe8, roughness: 0.35, metalness: 0.08, emissive: 0x3d2a12, emissiveIntensity: 0.05 }), MAX_ROBOTS, "cup"),
    shield: instanced(new THREE.TorusGeometry(0.38, 0.03, 6, 16), matStd({ color: 0xffe082, roughness: 0.3, metalness: 0.4, emissive: 0xffc107, emissiveIntensity: 0.55, transparent: true, opacity: 0.8 }), MAX_ROBOTS, "shield"),
  };
  H.hair.geometry.translate(0, 0.04, 0);
  H.hair.geometry.scale(1.05, 0.7, 1.05);
  world.humans = H;
  world.teaTables = instanced(makeTeaTableGeo(), matStd({ color: 0x6d4c2b, roughness: 0.55, metalness: 0.05 }), 4, "teaTable");
  world.splashes = instanced(new THREE.CircleGeometry(1, 20), matStd({ color: 0xf4f1c8, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.7, depthWrite: false }), 8, "bleachSplash");
  world.splashes.castShadow = false;

  const crownParts = [new THREE.CylinderGeometry(0.15, 0.16, 0.08, 10)];
  crownParts[0].translate(0, 0.04, 0);
  for (let ci = 0; ci < 5; ci++) {
    const spike = new THREE.ConeGeometry(0.045, 0.18, 4);
    const ang = (ci / 5) * Math.PI * 2;
    spike.translate(Math.cos(ang) * 0.11, 0.16, Math.sin(ang) * 0.11);
    crownParts.push(spike);
  }
  const crownGeo = mergeGeometries(crownParts, false);
  world.crowns = instanced(crownGeo, matStd({ color: 0xffd000, roughness: 0.28, metalness: 0.65, emissive: 0xc9a000, emissiveIntensity: 0.55 }), MAX_ROBOTS, "crowns");
  const hatGeo = new THREE.CylinderGeometry(0.16, 0.17, 0.1, 10);
  hatGeo.translate(0, 0.05, 0);
  world.hats = instanced(hatGeo, matStd({ color: 0xffffff, roughness: 0.6, metalness: 0.05 }), MAX_ROBOTS, "hats");

  for (let i = 0; i < MAX_ROBOTS; i++) {
    const name = makeNameSprite("izleyici");
    name.visible = false; world.scene.add(name); world.nameSprites[i] = name;
    const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, opacity: 0 }));
    bubble.scale.set(0.95, 0.36, 1); bubble.visible = false;
    world.scene.add(bubble); world.bubbleSprites[i] = bubble;
  }
}

function buildParticles() {
  const pMat = matStd({ color: 0xffffff, roughness: 0.5, metalness: 0.1, transparent: true, opacity: 0.95 });
  world.particles = instanced(new THREE.SphereGeometry(0.055, 6, 5), pMat, MAX_PARTICLES, "parts");
  world.particles.castShadow = false;
  const sMat = matStd({ color: 0xffffff, emissive: 0xfff4c0, emissiveIntensity: 0.7, roughness: 0.4, transparent: true });
  world.sparkles = instanced(new THREE.SphereGeometry(0.03, 5, 4), sMat, 80, "spark");
  world.sparkles.visible = false; world.sparkles.count = 0;
  world.fallers = instanced(new THREE.BoxGeometry(0.14, 0.08, 0.1), matStd({ color: 0xffffff, roughness: 0.5 }), MAX_FALLERS, "fallers");
  const dogMat = matStd({ color: 0xffffff, roughness: 0.65, metalness: 0.05 });
  const body = new THREE.BoxGeometry(0.22, 0.14, 0.12);
  const head = new THREE.BoxGeometry(0.1, 0.1, 0.1); head.translate(0.14, 0.04, 0);
  const tail = new THREE.BoxGeometry(0.08, 0.04, 0.04); tail.translate(-0.14, 0.04, 0);
  world.pets = instanced(mergeGeometries([body, head, tail], false), dogMat, MAX_PETS, "pets");
}


/* -------------------- navigation + AI -------------------- */
function inBlock(x, z, b, pad = 0) {
  return x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad;
}
function walkable(x, z, pad = 0.22) {
  if (x < -HW + 0.7 || x > HW - 0.7) return false;
  if (z < Z_BACK + 2.05 || z > Z_FRONT - 0.55) return false;
  for (const b of world.blocks) if (inBlock(x, z, b, pad)) return false;
  return true;
}
function randomArenaPoint() {
  for (let i = 0; i < 40; i++) {
    const x = rand(-5.8, 5.8);
    const z = rand(-10.5, 4.6);
    if (walkable(x, z, 0.35)) return { x, z };
  }
  return { x: rand(-2, 2), z: rand(-4, 2) };
}
function nearestWalkable(x, z) {
  if (walkable(x, z, 0.3)) return { x, z };
  for (const r of [0.4, 0.8, 1.3, 2.0, 3.0]) {
    for (let a = 0; a < 12; a++) {
      const nx = x + Math.cos((a / 12) * Math.PI * 2) * r;
      const nz = z + Math.sin((a / 12) * Math.PI * 2) * r;
      if (walkable(nx, nz, 0.3)) return { x: nx, z: nz };
    }
  }
  return { x: 0, z: 0 };
}

function tryMove(r, nx, nz) {
  if (walkable(nx, nz, 0.28)) {
    // separation
    for (const o of state.robots) {
      if (o === r) continue;
      if ((o.x - nx) ** 2 + (o.z - nz) ** 2 < 0.42 * 0.42) {
        const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz) || 0.001;
        const px = o.x + (dx / d) * 0.44, pz = o.z + (dz / d) * 0.44;
        if (walkable(px, pz, 0.28)) { r.x = px; r.z = pz; return true; }
        return false;
      }
    }
    r.x = nx; r.z = nz;
    return true;
  }
  return false;
}

function steerToward(r, tx, tz, speed, dt) {
  let dx = tx - r.x, dz = tz - r.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.12) return dist;
  dx /= dist; dz /= dist;
  // look-ahead avoidance: if blocked ahead, slide along a free heading
  const look = 0.55;
  const ax = r.x + dx * look, az = r.z + dz * look;
  if (!walkable(ax, az, 0.32)) {
    let best = null, bestDot = -2;
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const hx = Math.cos(ang), hz = Math.sin(ang);
      if (!walkable(r.x + hx * look, r.z + hz * look, 0.32)) continue;
      const dot = hx * dx + hz * dz;
      if (dot > bestDot) { bestDot = dot; best = { hx, hz }; }
    }
    if (best) { dx = best.hx; dz = best.hz; }
    else {
      // completely boxed — pick a new wander point, do not walk into the wall
      const p = randomArenaPoint();
      r.tx = p.x; r.tz = p.z;
      r.mode = "wander";
      r.stuck = (r.stuck || 0) + 1;
      return dist;
    }
  }
  const step = speed * dt;
  const nx = r.x + dx * step, nz = r.z + dz * step;
  if (!tryMove(r, nx, nz)) {
    // try sides
    const lx = -dz, lz = dx;
    if (tryMove(r, r.x + lx * step, r.z + lz * step) || tryMove(r, r.x - lx * step, r.z - lz * step)) {
      r.rot = Math.atan2(r.x === nx ? 0 : (/* moved */ 0), 0);
    } else {
      const p = randomArenaPoint();
      r.tx = p.x; r.tz = p.z;
    }
  }
  // face movement
  r.rot = Math.atan2(dx, dz);
  r.moving = true;
  r.walkPhase += dt * 8.2 * (speed / 1.5);
  return Math.hypot(tx - r.x, tz - r.z);
}

function updateAI(r, dt) {
  if (r.broomT > 0) {
    r.broomT -= dt;
    if (state.messes.length && Math.random() < 0.2) cleanAllInRadius(r.x, r.z, 2.2, 10);
  }
  if (r.atkCd > 0) r.atkCd -= dt;
  if (r.likeStack > 0) r.likeStack = Math.max(0, r.likeStack - dt * 0.22);
  if (r.teaT > 0) {
    r.teaT -= dt;
    r.shieldT = r.teaT;
    r.stun = 0; r.kx = 0; r.kz = 0;
    r.moving = false;
    r.sitY = 0.28;
    r.hop = 0.02 * Math.sin(state.time * 4);
    if (Math.random() < 0.12) spawnParticles(r.x, 1.05, r.z, 2, 0xf5f0e6, 0.45, 2.2);
    if (r.teaT <= 0) {
      r.mode = "wander"; r.sitY = 0; r.shieldT = 0;
      const p = randomArenaPoint(); r.tx = p.x; r.tz = p.z;
    } else {
      r.mode = "tea";
    }
    return;
  }
  r.sitY = Math.max(0, (r.sitY || 0) - dt * 1.2);
  if (r.stun > 0) {
    r.stun -= dt;
    r.moving = false;
    r.x += (r.kx || 0) * dt;
    r.z += (r.kz || 0) * dt;
    r.kx *= 0.86; r.kz *= 0.86;
    if (!walkable(r.x, r.z, 0.25)) {
      const w = nearestWalkable(r.x, r.z);
      r.x = w.x; r.z = w.z;
      r.kx = 0; r.kz = 0;
    }
    if (r.stun <= 0) r.mode = "wander";
    return;
  }
  if (r.boostT > 0) r.boostT -= dt;
  const likeMul = 1 + Math.min(1.1, (r.likeStack || 0) * 0.16);
  const spd = (r.speed || 1.45) * (r.boostT > 0 ? 1.55 : 1) * likeMul * (r.mode === "flee" || r.mode === "attack" ? 1.55 : 1);

  if (r.mode === "enter") {
    const d = steerToward(r, r.tx, r.tz, spd, dt);
    if (d < 0.35) { r.mode = "wander"; const p = randomArenaPoint(); r.tx = p.x; r.tz = p.z; }
    return;
  }
  if (r.mode === "attack" && r.targetR && state.robots.includes(r.targetR)) {
    const d = steerToward(r, r.targetR.x, r.targetR.z, spd * 1.15, dt);
    if (d < 0.85) {
      performHit(r, r.targetR, r.attackKind || "mop");
      r.mode = "wander";
      r.targetR = null;
      const p = randomArenaPoint(); r.tx = p.x; r.tz = p.z;
    }
    return;
  }
  if (r.mode === "flee") {
    r.fleeT -= dt;
    const d = steerToward(r, r.tx, r.tz, spd, dt);
    if (r.fleeT <= 0 || d < 0.4) { r.mode = "wander"; const p = randomArenaPoint(); r.tx = p.x; r.tz = p.z; }
    return;
  }
  if (r.mode === "clean") {
    if (!r.target || !state.messes.includes(r.target)) {
      r.target = nearestMess(r.x, r.z);
      if (!r.target) { r.mode = "wander"; const p = randomArenaPoint(); r.tx = p.x; r.tz = p.z; return; }
      const w = nearestWalkable(r.target.x, r.target.z);
      r.tx = w.x; r.tz = w.z;
    }
    const d = steerToward(r, r.tx, r.tz, spd, dt);
    if (d < 0.7 && r.target) {
      r.cleaning = 0.55;
      r.mode = "idle";
      r.idleT = 0.6;
    }
    return;
  }
  if (r.mode === "idle") {
    r.moving = false;
    r.idleT -= dt;
    r.lookT = (r.lookT || 0) + dt;
    if (r.lookT > 0.8) { r.rot += rand(-0.6, 0.6); r.lookT = 0; }
    if (r.cleaning > 0) {
      r.cleaning -= dt;
      if (r.cleaning <= 0 && r.target) { cleanMess(r.target, 10); r.target = null; }
    }
    if (r.idleT <= 0) {
      // occasionally seek a mess, otherwise wander
      if (state.messes.length && Math.random() < 0.55) r.mode = "clean";
      else { r.mode = "wander"; const p = randomArenaPoint(); r.tx = p.x; r.tz = p.z; }
    }
    return;
  }
  // wander
  if (Math.hypot(r.tx - r.x, r.tz - r.z) < 0.3) {
    if (Math.random() < 0.45) { r.mode = "idle"; r.idleT = rand(0.6, 1.8); }
    else { const p = randomArenaPoint(); r.tx = p.x; r.tz = p.z; }
    r.moving = false;
    return;
  }
  steerToward(r, r.tx, r.tz, spd, dt);
}

function syncHumans() {
  const H = world.humans;
  const n = state.robots.length;
  const king = state.kingName;
  for (const mesh of Object.values(H)) mesh.count = n;
  world.crowns.count = n;
  world.hats.count = n;
  if (H.broom) H.broom.count = n;
  if (H.cup) H.cup.count = n;
  if (H.shield) H.shield.count = n;
  for (let i = 0; i < n; i++) {
    const r = state.robots[i];
    const o = r.outfit;
    const sitting = r.mode === "tea" || (r.teaT || 0) > 0;
    const hasBroom = (r.broomT || 0) > 0;
    const walking = r.moving && !sitting ? 1 : 0;
    const swing = Math.sin(r.walkPhase) * 0.72 * walking;
    const swingO = sitting ? 1.15 : -swing;
    const bob = Math.abs(Math.sin(r.walkPhase)) * 0.03 * walking;
    const yaw = r.rot || 0;
    const x = r.x, z = r.z, y = bob + (r.hop || 0) - (r.sitY || 0);
    const cleaning = r.cleaning > 0 || r.mode === "attack" || hasBroom;
    const mopAngle = cleaning ? -0.95 + Math.sin(state.time * (hasBroom ? 8 : 10)) * 0.28 : -0.55;
    const armR = sitting ? -0.35 : (r.mode === "attack" ? -1.1 + Math.sin(state.time * 14) * 0.4 : (cleaning ? mopAngle : swingO));
    const yawOff = (lx, ly, lz) => {
      const ca = Math.cos(yaw), sa = Math.sin(yaw);
      return [x + lx * ca - lz * sa, y + ly, z + lx * sa + lz * ca];
    };
    const limbEnd = (lx, ly, lz, rotX, length) => yawOff(lx, ly - length * Math.cos(rotX), lz - length * Math.sin(rotX));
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
    if (hasBroom && !sitting) {
      setInst(H.mop, i, 0, -10, 0, 0.001, 0.001, 0.001, 0, 0, 0, 0xc4a36a);
      setInst(H.broom, i, mopP[0], mopP[1], mopP[2], 1, 1, 1, armR + 0.2, yaw, 0.08, 0x8d6e3c);
    } else {
      setInst(H.mop, i, sitting ? 0 : mopP[0], sitting ? -10 : mopP[1], sitting ? 0 : mopP[2], 1, 1, 1, armR + 0.15, yaw, 0.08, 0xc4a36a);
      setInst(H.broom, i, 0, -10, 0, 0.001, 0.001, 0.001, 0, 0, 0, 0x8d6e3c);
    }
    if (sitting) {
      const cupP = limbEnd(0.21, 1.22, 0.08, -0.2, 0.28);
      setInst(H.cup, i, cupP[0], 0.72 + y, cupP[2], 1, 1, 1, 0, yaw, 0, 0xf2efe8);
      setInst(H.shield, i, x, 0.15, z, 1, 1, 1, Math.PI / 2, state.time * 1.4, 0, 0xffe082);
    } else {
      setInst(H.cup, i, 0, -10, 0, 0.001, 0.001, 0.001, 0, 0, 0, 0xf2efe8);
      setInst(H.shield, i, 0, -10, 0, 0.001, 0.001, 0.001, 0, 0, 0, 0xffe082);
    }

    const isKing = king && r.name.toLowerCase() === king.toLowerCase();
    setInst(world.crowns, i, x, y + (isKing ? 1.92 : -10), z, isKing ? 1 : 0.001, isKing ? 1 : 0.001, isKing ? 1 : 0.001, 0, state.time * 2, 0, 0xffd000);
    setInst(world.hats, i, x, y + (r.hasHat && !isKing ? 1.70 : -10), z, 1, 1, 1, 0, yaw, 0, r.hatColor || 0x1565c0);

    const spr = world.nameSprites[i];
    spr.visible = true;
    spr.position.set(x, 1.78 + y + (isKing ? 0.16 : 0), z);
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
      bub.material.opacity = Math.min(clamp(r.bubbleAge / 0.25, 0, 1), clamp(r.bubbleT / 0.45, 0, 1));
    } else { bub.visible = false; bub.material.opacity = 0; }
  }
  for (let i = n; i < MAX_ROBOTS; i++) {
    if (world.nameSprites[i]) world.nameSprites[i].visible = false;
    if (world.bubbleSprites[i]) world.bubbleSprites[i].visible = false;
  }
  for (const mesh of Object.values(H)) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  world.crowns.instanceMatrix.needsUpdate = true;
  if (world.crowns.instanceColor) world.crowns.instanceColor.needsUpdate = true;
  world.hats.instanceMatrix.needsUpdate = true;
  if (world.hats.instanceColor) world.hats.instanceColor.needsUpdate = true;
}


/* -------------------- messes, particles, combat, gifts -------------------- */
function spawnParticles(x, y, z, n, color, speed = 1.4, scale = 1) {
  const col = new THREE.Color(color ?? 0xfff4c2);
  for (let i = 0; i < n && state.particles.length < MAX_PARTICLES; i++) {
    state.particles.push({ x, y, z, vx: rand(-1, 1) * speed, vy: rand(0.8, 2.4) * speed, vz: rand(-1, 1) * speed, life: rand(0.45, 1.0), color: col.clone(), scale: rand(0.7, 1.5) * scale });
  }
}
function spawnFaller(x, z, color) {
  if (state.fallers.length >= MAX_FALLERS) return;
  state.fallers.push({ x: x + rand(-0.4, 0.4), y: rand(2.8, 4.2), z: z + rand(-0.4, 0.4), vx: rand(-0.6, 0.6), vy: rand(0.2, 0.6), vz: rand(-0.6, 0.6), rx: rand(0, 3), ry: rand(0, 3), vr: rand(-4, 4), life: 2.2, color: new THREE.Color(color ?? pick([0xd32f2f, 0x1565c0, 0xf6d338, 0x2e7d32])) });
}
function syncParticles() {
  const mesh = world.particles, n = Math.min(state.particles.length, MAX_PARTICLES);
  mesh.count = n;
  for (let i = 0; i < n; i++) {
    const p = state.particles[i];
    const s = p.scale * clamp(p.life / 0.3, 0, 1);
    setInst(mesh, i, p.x, p.y, p.z, s, s, s, 0, 0, 0, p.color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  const f = world.fallers, fn = Math.min(state.fallers.length, MAX_FALLERS);
  f.count = fn;
  for (let i = 0; i < fn; i++) {
    const p = state.fallers[i];
    setInst(f, i, p.x, p.y, p.z, 1, 1, 1, p.rx, p.ry, 0, p.color);
  }
  f.instanceMatrix.needsUpdate = true;
  if (f.instanceColor) f.instanceColor.needsUpdate = true;
  const pets = world.pets, pn = Math.min(state.pets.length, MAX_PETS);
  pets.count = pn;
  for (let i = 0; i < pn; i++) {
    const d = state.pets[i];
    setInst(pets, i, d.x, 0.12, d.z, 1, 1, 1, 0, d.rot || 0, 0, 0xc47a2a);
  }
  pets.instanceMatrix.needsUpdate = true;
  if (pets.instanceColor) pets.instanceColor.needsUpdate = true;
}

function makeMessMesh(type) {
  let mesh;
  if (type === "puddle" || type === "milk" || type === "juice") {
    const col = type === "juice" ? 0xe08a14 : type === "milk" ? 0xe8e4dc : 0x5aa8cc;
    mesh = new THREE.Mesh(new THREE.CircleGeometry(rand(0.22, 0.36), 16), matStd({ color: col, roughness: 0.18, metalness: 0.12, transparent: true, opacity: 0.8, envMapIntensity: 0.6 }));
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.012;
  } else if (type === "can") {
    mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 10), matStd({ color: 0xc62828, roughness: 0.3, metalness: 0.4 }));
    mesh.rotation.z = Math.PI / 2; mesh.position.y = 0.04;
  } else if (type === "box") {
    mesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.14), matStd({ color: 0xb89620, roughness: 0.6 }));
    mesh.position.y = 0.07; mesh.rotation.y = rand(0, 6);
  } else if (type === "fruit") {
    mesh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), matStd({ color: pick([0xd32f2f, 0xfb8c00, 0xe8c52a]), roughness: 0.5 }));
    mesh.position.y = 0.07;
  } else {
    const g1 = new THREE.BoxGeometry(0.14, 0.05, 0.1);
    const g2 = new THREE.BoxGeometry(0.09, 0.04, 0.12); g2.translate(0.04, 0.03, 0.02);
    mesh = new THREE.Mesh(mergeGeometries([g1, g2], false), matStd({ color: 0x6e6860, roughness: 0.75 }));
    mesh.position.y = 0.04;
  }
  addShadow(mesh, true, true);
  return mesh;
}
function spawnMess(kind, at) {
  if (state.messes.length >= MAX_MESSES) return null;
  const type = kind || pick(["puddle", "milk", "juice", "trash", "can", "box", "fruit"]);
  const p = at || randomArenaPoint();
  const mesh = makeMessMesh(type);
  mesh.position.x = p.x; mesh.position.z = p.z;
  world.scene.add(mesh);
  const mess = { type, x: p.x, z: p.z, mesh, dirt: type === "puddle" || type === "milk" ? 8 : 5 };
  state.messes.push(mess);
  recomputeClean();
  return mess;
}
function removeMess(mess) {
  const i = state.messes.indexOf(mess);
  if (i >= 0) state.messes.splice(i, 1);
  if (mess.mesh) { world.scene.remove(mess.mesh); mess.mesh.geometry.dispose(); if (mess.mesh.material) mess.mesh.material.dispose(); }
}
function totalDirt() { return state.messes.reduce((s, m) => s + (m.dirt || 5), 0); }
function recomputeClean() {
  const cap = Math.max(20, state.waveDirt || 20);
  const left = totalDirt();
  state.cleanliness = clamp(((cap - left) / cap) * 100, 0, 100);
  if (state.cleanliness >= 100 && left === 0 && state.waveDirt > 0) {
    state.level += 1; state.waveDirt = 0;
    showBanner(`Seviye ${state.level}! Market pırıl pırıl`);
    sfx.fanfare(); celebrate();
    setTimeout(() => startWave(), 1400);
  }
}
function startWave() {
  const n = Math.min(MAX_MESSES, 5 + state.level);
  for (let i = 0; i < n; i++) spawnMess();
  state.waveDirt = Math.max(totalDirt() * 1.6, 24);
  recomputeClean();
}
function cleanMess(mess, power = 5) {
  if (!mess) return false;
  mess.dirt -= power;
  spawnParticles(mess.x, 0.2, mess.z, 8, 0xc8f4ff, 1.2);
  if (mess.dirt <= 0) {
    spawnParticles(mess.x, 0.25, mess.z, 14, 0xfff4a8, 1.6);
    removeMess(mess); addScore(15); sfx.pop(); recomputeClean();
    return true;
  }
  return false;
}
function nearestMess(x, z) {
  let best = null, bd = 1e9;
  for (const m of state.messes) { const d = (m.x - x) ** 2 + (m.z - z) ** 2; if (d < bd) { bd = d; best = m; } }
  return best;
}
function cleanNearest(x, z, radius = 2.6, power = 6) {
  const m = nearestMess(x, z);
  if (!m) return false;
  if (Math.hypot(m.x - x, m.z - z) > radius) return false;
  return cleanMess(m, power);
}
function cleanAllInRadius(x, z, radius, power = 20) {
  let n = 0;
  for (const m of [...state.messes]) if (Math.hypot(m.x - x, m.z - z) <= radius && cleanMess(m, power)) n++;
  return n;
}

function spawnRobot(name, comment, opts = {}) {
  const key = normUser(name);
  let r = state.robots.find((o) => o.name.toLowerCase() === key.toLowerCase());
  if (r) {
    r.last = state.time;
    if (comment) showBubble(r, comment);
    return r;
  }
  if (state.robots.length >= MAX_ROBOTS) {
    r = state.robots.slice().sort((a, b) => a.last - b.last)[0];
    r.name = key; r.outfit = outfitFor(key); r.last = state.time;
    if (comment) showBubble(r, comment);
    return r;
  }
  const enter = !opts.skipEnter;
  r = {
    name: key, x: enter ? ENTRANCE.x + rand(-0.6, 0.6) : (opts.x ?? 0), z: enter ? ENTRANCE.z : (opts.z ?? 0),
    rot: enter ? Math.PI : rand(0, 6), tx: 0, tz: -2, moving: true, walkPhase: rand(0, 8),
    speed: rand(1.35, 1.65), cleaning: 0, last: state.time, outfit: outfitFor(key),
    bubbleT: 0, bubbleAge: 0, bubble: null, target: null, mode: enter ? "enter" : "wander",
    idleT: 0, stun: 0, kx: 0, kz: 0, boostT: 0, hasHat: false, hatColor: 0x1565c0,
    targetR: null, attackKind: null, fleeT: 0, hop: 0,
    teaT: 0, shieldT: 0, broomT: 0, atkCd: 0, likeStack: 0, sitY: 0,
  };
  const dest = nearestWalkable(rand(-3, 3), rand(-3, 1));
  r.tx = dest.x; r.tz = dest.z;
  state.robots.push(r);
  if (comment) showBubble(r, comment);
  return r;
}

function pickRival(attacker) {
  const others = state.robots.filter((o) => o !== attacker);
  if (!others.length) return null;
  const king = state.kingName && others.find((o) => o.name.toLowerCase() === state.kingName.toLowerCase());
  if (king && Math.random() < 0.7) return king;
  const ranked = others.slice().sort((a, b) => viewerOf(b.name).score - viewerOf(a.name).score);
  if (ranked[0] && Math.random() < 0.5) return ranked[0];
  return pick(others);
}

function stealPoints(attacker, victim, amount) {
  const vv = viewerOf(victim.name), av = viewerOf(attacker.name);
  const took = Math.min(vv.score, Math.max(8, amount | 0));
  vv.score -= took; av.score += took;
  addScore(Math.round(took * 0.25));
  return took;
}

function isShielded(r) { return !!r && ((r.teaT || 0) > 0 || (r.shieldT || 0) > 0); }

function knockback(victim, from, force) {
  if (isShielded(victim)) {
    spawnParticles(victim.x, 1.2, victim.z, 8, 0xffe082, 1.2, 3);
    return;
  }
  const dx = victim.x - from.x, dz = victim.z - from.z, d = Math.hypot(dx, dz) || 0.001;
  victim.kx = (dx / d) * force; victim.kz = (dz / d) * force;
  victim.stun = 0.7 + force * 0.04;
  victim.mode = "stunned";
  victim.hop = 0.25;
  spawnParticles(victim.x, 1.5, victim.z, 16, 0xffe082, 2.2, 3.4);
  spawnParticles(victim.x, 1.25, victim.z, 8, 0xffffff, 1.5, 2.4);
  spawnParticles(victim.x, 1.75, victim.z, 5, 0xffd000, 1.1, 4.2);
}

function performHit(attacker, victim, kind) {
  if (isShielded(victim)) {
    sfx.tea();
    spawnParticles(victim.x, 1.2, victim.z, 10, 0xffe082, 1.3, 3);
    showBanner(`🍵 @${victim.name} molada korunuyor!`);
    return;
  }
  sfx.hit();
  state.camShake = kind === "boss" || kind === "store" ? 0.7 : 0.35;
  const took = stealPoints(attacker, victim, kind === "boss" ? 80 : kind === "cart" ? 45 : 22);
  knockback(victim, attacker, kind === "boss" ? 8 : kind === "cart" ? 6 : 4.2);
  attacker.cleaning = 0.25;
  showBanner(`@${attacker.name}, @${victim.name}'ye saldırdı!  (−${took})`, true);
  pushFeed(`<b>@${attacker.name}</b> saldırdı → @${victim.name} (−${took})`);
  if (kind === "cart") {
    for (const o of state.robots) {
      if (o === attacker || o === victim) continue;
      if (Math.hypot(o.x - attacker.x, o.z - attacker.z) < 3.2) {
        knockback(o, attacker, 4);
        stealPoints(attacker, o, 15);
      }
    }
  }
}

function startAttack(attacker, kind) {
  if (kind === "store" || kind === "boss") {
    sfx.swoosh();
    const force = kind === "store" ? 9 : 6.5;
    const steal = kind === "store" ? 40 : 28;
    showBanner(kind === "store" ? `💎 @${attacker.name} mağazayı salladı!` : `🌌 Market Bossu — @${attacker.name}`, true);
    state.camShake = 0.85;
    state.zoomKick = 0.16;
    for (const o of state.robots) {
      if (o === attacker) continue;
      if (isShielded(o)) { spawnParticles(o.x, 1.2, o.z, 6, 0xffe082, 1.1, 2.5); continue; }
      knockback(o, attacker, force);
      stealPoints(attacker, o, steal);
      o.mode = "flee"; o.fleeT = 1.6;
      const p = randomArenaPoint(); o.tx = p.x; o.tz = p.z;
    }
    spawnParticles(attacker.x, 1, attacker.z, 40, 0x7ec8ff, 3);
    if (kind === "store") {
      for (let i = 0; i < 8; i++) { const p = randomArenaPoint(); spawnFaller(p.x, p.z); spawnMess(pick(["can", "box", "puddle"]), p); }
      state.waveDirt = Math.max(state.waveDirt, totalDirt());
      recomputeClean();
    }
    return;
  }
  const rival = pickRival(attacker);
  if (!rival) { showBanner(`@${attacker.name} saldırmaya hazır — rakip yok`); return; }
  attacker.mode = "attack";
  attacker.targetR = rival;
  attacker.attackKind = kind === "cart" ? "cart" : "mop";
  showBanner(`@${attacker.name}, @${rival.name}'ye koşuyor!`, true);
}


function findRobot(name) {
  const key = normUser(name).toLowerCase();
  return state.robots.find((o) => o.name.toLowerCase() === key) || null;
}
function nearestRival(r) {
  let best = null, bd = 1e9;
  for (const o of state.robots) {
    if (o === r) continue;
    const d = Math.hypot(o.x - r.x, o.z - r.z);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
function spawnSplash(x, z, radius = 3.2) {
  state.splashes.push({ x, z, r: radius, life: 1.25 });
  if (state.splashes.length > 8) state.splashes.shift();
}
function startTeaBreak(host) {
  const p = nearestWalkable(host.x, host.z);
  const guests = state.robots.filter((o) => o !== host && Math.hypot(o.x - host.x, o.z - host.z) < 3.3);
  const party = [host, ...guests.slice(0, 3)];
  const set = { x: p.x, z: p.z, life: 10, n: party.length };
  state.teaSets.push(set);
  if (state.teaSets.length > 4) state.teaSets.shift();
  party.forEach((o, i) => {
    const ang = (i / Math.max(1, party.length)) * Math.PI * 2;
    const seat = nearestWalkable(p.x + Math.cos(ang) * 0.7, p.z + Math.sin(ang) * 0.7);
    o.x = seat.x; o.z = seat.z;
    o.tx = seat.x; o.tz = seat.z;
    o.rot = Math.atan2(p.x - o.x, p.z - o.z);
    o.mode = "tea";
    o.teaT = 10;
    o.shieldT = 10;
    o.stun = 0; o.kx = 0; o.kz = 0;
    o.moving = false;
    o.sitY = 0.28;
  });
  sfx.tea();
  spawnParticles(p.x, 0.8, p.z, 16, 0xf5f0e6, 0.7, 2.4);
  const extra = guests.length ? ` ve ${guests.length} arkadaşı` : "";
  showBanner(`🍵 @${host.name}${extra} çay molasında — 10 sn korunuyor`);
}
function floodFloor(r) {
  sfx.swan();
  state.camShake = 0.85;
  state.zoomKick = 0.14;
  const kinds = ["puddle", "can", "box", "trash", "fruit", "milk", "juice"];
  for (let i = 0; i < MAX_MESSES; i++) {
    const p = randomArenaPoint();
    spawnMess(pick(kinds), p);
    if (i % 3 === 0) spawnFaller(p.x, p.z);
  }
  for (let i = 0; i < 24; i++) {
    const p = randomArenaPoint();
    spawnParticles(p.x, 0.3, p.z, 4, pick([0x6e6860, 0x5aa8cc, 0xb89620]), 1.4, 2);
  }
  state.waveDirt = Math.max(state.waveDirt, totalDirt());
  recomputeClean();
  showBanner(`🦢 @${r.name} Kuğu gönderdi — her yer pislik!`);
}
function syncProps(dt) {
  for (let i = state.teaSets.length - 1; i >= 0; i--) {
    state.teaSets[i].life -= dt;
    if (state.teaSets[i].life <= 0) state.teaSets.splice(i, 1);
  }
  for (let i = state.splashes.length - 1; i >= 0; i--) {
    state.splashes[i].life -= dt;
    if (state.splashes[i].life <= 0) state.splashes.splice(i, 1);
  }
  if (world.teaTables) {
    const n = Math.min(state.teaSets.length, 4);
    world.teaTables.count = n;
    for (let i = 0; i < n; i++) {
      const s = state.teaSets[i];
      setInst(world.teaTables, i, s.x, 0, s.z, 1, 1, 1, 0, 0, 0, 0x6d4c2b);
    }
    world.teaTables.instanceMatrix.needsUpdate = true;
    if (world.teaTables.instanceColor) world.teaTables.instanceColor.needsUpdate = true;
  }
  if (world.splashes) {
    const n = Math.min(state.splashes.length, 8);
    world.splashes.count = n;
    for (let i = 0; i < n; i++) {
      const s = state.splashes[i];
      const fade = clamp(s.life / 0.4, 0, 1);
      const sc = s.r * (0.7 + 0.3 * (1 - s.life / 1.25));
      setInst(world.splashes, i, s.x, 0.03, s.z, sc, sc, 1, -Math.PI / 2, 0, 0, 0xf4f1c8);
    }
    world.splashes.instanceMatrix.needsUpdate = true;
    if (world.splashes.instanceColor) world.splashes.instanceColor.needsUpdate = true;
  }
}

function applyGiftEffect(r, info, diamonds) {
  switch (info.kind) {
    case "spray":
      cleanNearest(r.x, r.z, 3.4, 8);
      spawnParticles(r.x, 0.6, r.z, 12, 0xb6f25a, 1.4);
      sfx.sparkle();
      break;
    case "heal":
      r.stun = 0; r.boostT = Math.max(r.boostT, 2);
      spawnParticles(r.x, 1.2, r.z, 16, 0xff8aa0, 1.2);
      sfx.chime();
      showBanner(`💛 @${r.name} iyileşti`);
      break;
    case "perfume":
      spawnParticles(r.x, 1, r.z, 22, 0xce93d8, 1.1);
      cleanAllInRadius(r.x, r.z, 2.4, 6);
      sfx.sparkle();
      showBanner(`🧴 @${r.name} marketi parfümledi`);
      break;
    case "broom":
      r.broomT = 10;
      r.cleaning = 0.8;
      r.mode = "clean";
      cleanAllInRadius(r.x, r.z, 5.6, 50);
      spawnParticles(r.x, 0.4, r.z, 22, 0xc8e6a0, 1.6, 3);
      sfx.broom();
      showBanner(`💐 @${r.name} süpürgeyi kaptı — ortalık temizleniyor!`);
      break;
    case "bleach":
      spawnSplash(r.x, r.z, 3.4);
      cleanAllInRadius(r.x, r.z, 3.6, 50);
      spawnParticles(r.x, 0.35, r.z, 28, 0xf5f3c8, 1.5, 3.2);
      sfx.bleach();
      showBanner(`🍩 @${r.name} çamaşır suyu döktü — lekeler silindi!`);
      break;
    case "tea":
      startTeaBreak(r);
      break;
    case "swan-mess":
      floodFloor(r);
      break;
    case "speed":
      r.boostT = 8;
      r.mode = "wander";
      sfx.pop();
      showBanner(`⚡ @${r.name} hızlandı!`);
      break;
    case "corgi":
      spawnPet(r);
      sfx.bark();
      showBanner(`🐕 @${r.name} bir köpek çağırdı — kirleri yiyor`);
      break;
    case "attack-mop":
      startAttack(r, "mop");
      break;
    case "attack-cart":
      // money rain + cart charge
      for (let i = 0; i < 18; i++) spawnFaller(r.x, r.z, 0xffd000);
      addScore(80);
      viewerOf(r.name).score += 40;
      sfx.fanfare();
      startAttack(r, "cart");
      break;
    case "attack-boss":
      startAttack(r, "boss");
      break;
    case "attack-store":
      startAttack(r, "store");
      break;
    case "chaos":
      sfx.splash();
      showBanner(`🦁 KAOS! @${r.name}`);
      state.camShake = 0.9;
      for (let i = 0; i < 12; i++) {
        const p = randomArenaPoint();
        spawnMess(pick(["puddle", "can", "box", "trash", "fruit"]), p);
        spawnFaller(p.x, p.z);
      }
      startAttack(r, "store");
      state.waveDirt = Math.max(state.waveDirt, totalDirt());
      recomputeClean();
      break;
    default:
      cleanNearest(r.x, r.z, 3, 6);
  }
}

function spawnPet(owner) {
  if (state.pets.length >= MAX_PETS) state.pets.shift();
  const p = nearestWalkable(owner.x + rand(-0.6, 0.6), owner.z + rand(-0.6, 0.6));
  state.pets.push({ x: p.x, z: p.z, rot: 0, owner: owner.name, life: 18, tx: p.x, tz: p.z });
}

function updatePets(dt) {
  for (let i = state.pets.length - 1; i >= 0; i--) {
    const d = state.pets[i];
    d.life -= dt;
    if (d.life <= 0) { state.pets.splice(i, 1); continue; }
    const mess = nearestMess(d.x, d.z);
    if (mess) { d.tx = mess.x; d.tz = mess.z; }
    const dx = d.tx - d.x, dz = d.tz - d.z, dist = Math.hypot(dx, dz);
    if (dist > 0.1) {
      const sp = 2.2 * dt;
      const nx = d.x + (dx / dist) * Math.min(sp, dist);
      const nz = d.z + (dz / dist) * Math.min(sp, dist);
      if (walkable(nx, nz, 0.15)) { d.x = nx; d.z = nz; }
      d.rot = Math.atan2(dx, dz);
    }
    if (mess && dist < 0.5) cleanMess(mess, 12);
  }
}

function celebrate() {
  for (let i = 0; i < 20; i++) { const p = randomArenaPoint(); spawnParticles(p.x, 0.4, p.z, 6, pick([0xffd000, 0x3ad27a, 0x5eb8ff, 0xff6b8a]), 2); }
  state.zoomKick = 0.12;
}
function addScore(n) { state.score += n; }
function pushFeed(html) {
  const item = document.createElement("div");
  item.className = "item"; item.innerHTML = html;
  el.feed.prepend(item);
  while (el.feed.children.length > 5) el.feed.lastChild.remove();
}
function showBanner(text, attack) {
  el.eventBanner.hidden = false;
  el.eventBanner.textContent = text;
  el.eventBanner.classList.toggle("attack", !!attack);
  el.eventBanner.classList.remove("show");
  void el.eventBanner.offsetWidth;
  el.eventBanner.classList.add("show");
  state.bannerT = 2.8;
}
function showCombo(n, user) {
  if (n < 3) return;
  el.comboPop.hidden = false;
  el.comboPop.textContent = `x${n}`;
  el.comboPop.classList.remove("show");
  void el.comboPop.offsetWidth;
  el.comboPop.classList.add("show");
  pushFeed(`<b>@${user}</b> hediye serisi x${n}!`);
  if (n === 5 || n === 10 || n === 20) sfx.fanfare();
}

function updateKing() {
  let best = null, bd = 0;
  for (const v of state.viewers.values()) if (v.diamonds > bd) { bd = v.diamonds; best = v; }
  const name = best && bd > 0 ? best.name : "";
  if (name && name !== state.kingName) {
    state.kingName = name;
    sfx.crown();
    showBanner(`👑 Yeni Kral: @${name}`);
  } else if (!name) state.kingName = "";
  else state.kingName = name;
}

function onLike(data) {
  const user = data.user || data.nickname || "izleyici";
  const count = Math.max(1, Number(data.count) || 1);
  const v = viewerOf(user);
  v.likes += count; v.roundLikes += count; v.score += count;
  addScore(count);
  const r = findRobot(user);
  if (r) {
    r.boostT = Math.min(12, (r.boostT || 0) + 1.2 + Math.min(count, 10) * 0.35);
    r.likeStack = Math.min(8, (r.likeStack || 0) + 1);
    const times = Math.min(4, 1 + Math.floor(count / 8));
    for (let i = 0; i < times; i++) cleanNearest(r.x, r.z, 3.2, 7);
    sfx.sparkle();
    pushFeed(`<b>@${normUser(user)}</b> ${count} beğeni · hızlandı`);
  } else {
    sfx.pop();
    pushFeed(`<b>@${normUser(user)}</b> ${count} beğeni · yarış`);
  }
}
function onChat(data) {
  const user = data.user || data.nickname || "izleyici";
  const comment = data.comment || data.msg || "";
  const v = viewerOf(user);
  v.comments += 1; v.roundComments += 1; v.score += 2;
  const who = normUser(user);
  if (isJoinCmd(comment)) {
    const r = spawnRobot(user, "Katıldım!");
    sfx.join();
    showBanner(`👋 @${who} katıldı!`);
    pushFeed(`<b>@${who}</b> oyuna katıldı`);
    return;
  }
  if (isAttackCmd(comment)) {
    const r = findRobot(user);
    if (!r) {
      pushFeed(`<b>@${who}</b> saldır — önce <b>katıl</b> yaz`);
      return;
    }
    if ((r.atkCd || 0) > 0) {
      showBubble(r, "Biraz bekle…");
      pushFeed(`<b>@${who}</b> saldırı beklemede`);
      return;
    }
    const near = nearestRival(r);
    if (!near) { showBubble(r, "Rakip yok"); return; }
    r.atkCd = 8;
    r.mode = "attack";
    r.targetR = near;
    r.attackKind = "mop";
    showBubble(r, "Saldır!");
    showBanner(`@${r.name}, @${near.name}'ye koşuyor!`, true);
    sfx.swoosh();
    pushFeed(`<b>@${who}</b> saldırdı → @${near.name}`);
    return;
  }
  const existing = findRobot(user);
  if (existing) {
    showBubble(existing, comment);
    if (/temiz|supur|sil|vakum/i.test(foldTr(comment))) { existing.mode = "clean"; cleanNearest(existing.x, existing.z, 3.5, 8); }
  }
  pushFeed(`<b>@${who}</b> ${escapeHtml(comment)}`);
}
function onShare(data) {
  const user = data.user || data.nickname || "izleyici";
  const v = viewerOf(user);
  v.shares += 1; v.score += 12;
  const r = findRobot(user);
  if (r) {
    r.boostT = 10;
    cleanAllInRadius(r.x, r.z, 3.5, 12);
    sfx.vacuum();
    showBanner(`🔁 @${normUser(user)} paylaştı — temizlik güçlendirici!`);
  }
  pushFeed(`<b>@${normUser(user)}</b> paylaştı`);
}
function onFollow(data) {
  const user = data.user || data.nickname || "izleyici";
  const v = viewerOf(user);
  v.follows += 1; v.score += 8;
  const r = findRobot(user);
  if (r) {
    r.hasHat = true;
    r.hatColor = pick([0x1565c0, 0xc62828, 0x2e7d32, 0x6a1b9a, 0xf9a825]);
    sfx.crown();
    showBanner(`👤 @${normUser(user)} takip etti — şapka kazandı!`);
  }
  pushFeed(`<b>@${normUser(user)}</b> takip etti`);
}
function onMember(data) {
  const user = data.user || data.nickname || "izleyici";
  pushFeed(`<b>@${normUser(user)}</b> geldi — katıl yazarak gir`);
}
function onGift(data) {
  const user = data.user || data.nickname || "izleyici";
  const diamonds = Math.max(1, Number(data.value || data.diamondCount || 1) || 1);
  const name = data.giftName || "hediye";
  const v = viewerOf(user);
  v.diamonds += diamonds; v.roundGifts += diamonds; v.score += diamonds * 2;
  const r = spawnRobot(user, data.comment);
  addScore(20 + diamonds);
  if (state.combo.user === v.name.toLowerCase() && state.combo.t > 0) state.combo.n += 1;
  else { state.combo.user = v.name.toLowerCase(); state.combo.n = 1; }
  state.combo.t = 6;
  showCombo(state.combo.n, v.name);
  const info = resolveGift(name, diamonds, data.giftId);
  applyGiftEffect(r, info, diamonds);
  updateKing();
  pushFeed(`<b>@${v.name}</b> ${info.icon || "🎁"} ${escapeHtml(info.name || name)} (${diamonds})`);
}


/* -------------------- update + HUD + boot -------------------- */
let vacuumBeam = null;
function ensureVacuumBeam() {
  if (vacuumBeam) return vacuumBeam;
  const geo = new THREE.CylinderGeometry(0.05, 0.9, 1, 16, 1, true);
  const mat = matStd({ color: 0x7ec8ff, emissive: 0x4aa8ff, emissiveIntensity: 0.7, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  vacuumBeam = new THREE.Mesh(geo, mat);
  vacuumBeam.visible = false;
  world.scene.add(vacuumBeam);
  return vacuumBeam;
}

function update(dt) {
  state.time += dt;
  state.frames++;
  state.fpsT += dt;
  if (state.fpsT >= 0.5) { state.fps = state.frames / state.fpsT; state.frames = 0; state.fpsT = 0; }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt; p.vy -= 4.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.2; p.life -= 0.2; }
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.fallers.length - 1; i >= 0; i--) {
    const p = state.fallers[i];
    p.life -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.vr * dt;
    if (p.y < 0.06) { p.y = 0.06; p.vy *= -0.25; p.vx *= 0.6; p.vz *= 0.6; if (Math.abs(p.vy) < 0.4) p.life -= 0.5; }
    if (p.life <= 0) state.fallers.splice(i, 1);
  }

  const beam = ensureVacuumBeam();
  if (state.vacuum) {
    state.vacuum.t += dt;
    const v = state.vacuum, k = 1 - v.t / v.life;
    beam.visible = k > 0;
    beam.position.set(v.x, 0.7, v.z);
    const sc = v.radius * (0.6 + Math.sin(v.t * 10) * 0.1);
    beam.scale.set(sc, 1.6, sc);
    beam.material.opacity = 0.35 * k;
    if (v.t < 1.4) cleanAllInRadius(v.x, v.z, v.radius, 25 * dt);
    if (v.t >= v.life) { state.vacuum = null; beam.visible = false; }
  } else beam.visible = false;

  for (const r of state.robots) {
    if (r.bubbleT > 0) { r.bubbleT -= dt; r.bubbleAge += dt; }
    if (r.hop) r.hop = Math.max(0, r.hop - dt * 1.6);
    updateAI(r, dt);
  }
  updatePets(dt);

  if (state.combo.t > 0) state.combo.t -= dt;
  else state.combo.n = 0;

  state.round.t -= dt;
  if (state.round.t <= 0) endRound();

  if (state.autoDemo) {
    state.demoAcc += dt;
    if (state.demoAcc > 2.2) { state.demoAcc = 0; demoTick(); }
  }

  syncProps(dt);
  syncHumans();
  syncParticles();
  updateCamera(dt);
  syncHud();
}

function endRound() {
  let mvp = null, best = -1;
  for (const v of state.viewers.values()) {
    const s = v.roundGifts * 2 + v.roundLikes + v.roundComments * 2;
    if (s > best) { best = s; mvp = v; }
  }
  state.round.n += 1;
  state.round.t = ROUND_SEC;
  for (const v of state.viewers.values()) { v.roundGifts = 0; v.roundLikes = 0; v.roundComments = 0; }
  if (mvp && best > 0) {
    showBanner(`🏆 Raunt MVP: @${mvp.name}`);
    sfx.fanfare();
    const r = state.robots.find((o) => o.name.toLowerCase() === mvp.name.toLowerCase());
    if (r) { for (let i = 0; i < 8; i++) spawnParticles(r.x, 1.2, r.z, 6, 0xffd000, 2.2); }
    celebrate();
  } else showBanner(`Yeni raunt başladı`);
}

function updateCamera(dt) {
  const t = state.time;
  state.camShake = Math.max(0, state.camShake - dt * 1.4);
  state.zoomKick = Math.max(0, state.zoomKick - dt * 0.25);
  const sh = state.camShake;
  const cam = world.camera, base = world.camBase;
  cam.position.set(
    base.x + Math.sin(t * 0.18) * 0.22 + (Math.random() - 0.5) * sh * 0.22,
    base.y + Math.sin(t * 0.15) * 0.06,
    base.z + Math.cos(t * 0.16) * 0.18 + state.zoomKick * 1.2
  );
  world.look.copy(world.camTarget);
  world.look.x += Math.sin(t * 0.12) * 0.18;
  cam.lookAt(world.look);
}

function topList(key, n = 3) {
  return [...state.viewers.values()].sort((a, b) => b[key] - a[key]).filter((v) => v[key] > 0).slice(0, n);
}
function renderList(elList, rows, key) {
  elList.innerHTML = rows.length
    ? rows.map((v, i) => `<li>${i === 0 ? "👑 " : ""}${escapeHtml(v.name)} <span class="n">${v[key]}</span></li>`).join("")
    : `<li class="n">—</li>`;
}

function syncHud() {
  el.levelVal.textContent = String(state.level);
  el.scoreVal.textContent = String(state.score | 0);
  const c = Math.round(state.cleanliness);
  el.cleanVal.textContent = c + "%";
  el.cleanBar.style.transform = `scaleX(${clamp(c / 100, 0, 1)})`;
  const sec = Math.max(0, Math.ceil(state.round.t));
  el.roundChip.textContent = `Raunt ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  renderList(el.listGifts, topList("diamonds"), "diamonds");
  renderList(el.listLikes, topList("likes"), "likes");
  renderList(el.listChats, topList("comments"), "comments");

  state.guideT += 1 / 60;
  // use wall clock via state.time
  const page = Math.floor(state.time / 4);
  el.guideLeftBody.innerHTML = ACTION_PAGES[page % ACTION_PAGES.length];
  el.guideRightBody.innerHTML = GIFT_PAGES[page % GIFT_PAGES.length];

  const tops = topList("diamonds", 2);
  if (tops.length >= 2) {
    const need = tops[0].diamonds - tops[1].diamonds + 1;
    el.motivator.hidden = false;
    el.motivator.textContent = `@${tops[1].name}, kralı geçmek için ${need} elmas daha!`;
  } else if (tops.length === 1) {
    el.motivator.hidden = false;
    el.motivator.textContent = `@${tops[0].name} kral — tahtı kap!`;
  } else el.motivator.hidden = true;
}

function setStatus(text) { el.statusLine.textContent = text; }

function demoTick() {
  const names = ["zeyd", "elif", "mert", "ayşe", "can", "nisa", "emre", "lara"];
  const inGame = names.filter((n) => findRobot(n));
  const outGame = names.filter((n) => !findRobot(n));
  const chats = ["selam!", "helal olsun", "temizle", "süper", "ben kralım"];
  const gifts = [
    { giftName: "Rose", value: 1 },
    { giftName: "Buket", value: 20 },
    { giftName: "Donat", value: 30 },
    { giftName: "Çay", value: 50 },
    { giftName: "Hand Hearts", value: 100 },
    { giftName: "Corgi", value: 299 },
    { giftName: "Swan", value: 699 },
    { giftName: "Money Gun", value: 500 },
  ];
  const roll = Math.random();
  if (roll < 0.12 && outGame.length) onChat({ user: pick(outGame), comment: pick(["katıl", "Katıl!", "katılıyorum"]) });
  else if (roll < 0.28 && inGame.length) onChat({ user: pick(inGame), comment: pick(chats) });
  else if (roll < 0.38 && inGame.length) onChat({ user: pick(inGame), comment: pick(["saldır", "saldir"]) });
  else if (roll < 0.55 && inGame.length) onLike({ user: pick(inGame), count: 3 + (Math.random() * 14) | 0 });
  else if (roll < 0.62 && inGame.length) onShare({ user: pick(inGame) });
  else if (roll < 0.68 && inGame.length) onFollow({ user: pick(inGame) });
  else onGift({ user: pick(inGame.length ? inGame : names), ...pick(gifts) });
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
  const spots = [
    { x: -2.2, z: 1.4 }, { x: 1.8, z: 0.6 }, { x: 0.2, z: -2.8 },
    { x: 2.6, z: -5.2 }, { x: -3.1, z: -4.0 },
  ];
  seeds.forEach((s, i) => {
    const r = spawnRobot(s.user, s.comment, { skipEnter: true, x: spots[i].x, z: spots[i].z });
    r.x = spots[i].x; r.z = spots[i].z;
    r.mode = "wander";
    const p = randomArenaPoint(); r.tx = p.x; r.tz = p.z;
    r.rot = rand(0, 6);
  });
  viewerOf("zeyd").diamonds = 120; viewerOf("zeyd").score = 240; viewerOf("zeyd").likes = 18; viewerOf("zeyd").comments = 3;
  viewerOf("elif").diamonds = 80; viewerOf("elif").score = 160; viewerOf("elif").likes = 40; viewerOf("elif").comments = 6;
  viewerOf("mert").likes = 22; viewerOf("mert").comments = 4; viewerOf("mert").score = 30;
  updateKing();
  recomputeClean();
}

function loop() {
  if (!state.running) return;
  const dt = Math.min(0.05, world.clock.getDelta());
  update(dt);
  world.renderer.render(world.scene, world.camera);
  requestAnimationFrame(loop);
}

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
  else if (ev.type === "follow") onFollow(ev);
  else if (ev.type === "share") onShare(ev);
  else if (ev.type === "member") onMember(ev);
});
socket.on("connect-error", (e) => showSettingsMsg(e.message || "Bağlantı hatası"));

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
    if (s.autoDemo) { el.autoDemo.checked = true; state.autoDemo = true; setStatus("Oto-Demo açık"); }
  } catch {}
}
function saveFields() {
  try {
    localStorage.setItem("mt-settings", JSON.stringify({ platform: el.platform.value, handle: el.handle.value, autoDemo: el.autoDemo.checked }));
  } catch {}
}
function bindUi() {
  el.settingsBtn.addEventListener("click", () => { el.settings.hidden = false; sfx.click(); });
  el.closeSettings.addEventListener("click", () => { el.settings.hidden = true; });
  el.connectBtn.addEventListener("click", () => {
    saveFields();
    socket.emit("connect-platform", { platform: el.platform.value, handle: el.handle.value });
    showSettingsMsg("Bağlanılıyor…", true); sfx.click();
  });
  el.disconnectBtn.addEventListener("click", () => { socket.emit("disconnect-platform"); showSettingsMsg("Bağlantı kesildi.", true); });
  el.autoDemo.addEventListener("change", () => {
    state.autoDemo = el.autoDemo.checked; saveFields();
    setStatus(state.autoDemo ? "Oto-Demo açık" : "Hazır — bağlan veya Oto-Demo");
  });
  const testGrid = document.getElementById("testGrid");
  if (testGrid) {
    testGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-test]");
      if (!btn) return;
      const kind = btn.getAttribute("data-test");
      sfx.click();
      if (kind === "buket") onGift({ user: "zeyd", giftName: "Buket", value: 20 });
      else if (kind === "donat") onGift({ user: "elif", giftName: "Donat", value: 30 });
      else if (kind === "cay") onGift({ user: "mert", giftName: "Çay", value: 50 });
      else if (kind === "kugu") onGift({ user: "ayşe", giftName: "Swan", value: 699, giftId: 5897 });
      else if (kind === "katil") onChat({ user: pick(["nisa", "emre", "lara"]), comment: "katıl" });
      else if (kind === "saldir") onChat({ user: "zeyd", comment: "saldır" });
      else if (kind === "like") onLike({ user: "elif", count: 12 });
      showSettingsMsg("Test gönderildi.", true);
    });
  }
  const unlock = () => { sfx.unlock(); };
  el.soundPill.addEventListener("click", (e) => { e.stopPropagation(); unlock(); });
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("touchstart", unlock, { passive: true });
  window.addEventListener("keydown", unlock);
  updateSoundPill();
}

initThree();
loadFields();
bindUi();
seedPreview();
world.clock.getDelta();
requestAnimationFrame(loop);

window.MarketGame = {
  state, world, STORE, spawnRobot, spawnMess, onLike, onChat, onGift, onShare, onFollow,
  startAttack, performHit, showBubble, sfx, resolveGift, startTeaBreak, floodFloor, onChat, foldTr,
};

