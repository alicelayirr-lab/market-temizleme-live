import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { HayriGame } from "./hayri.js";

const canvas = document.getElementById("game");
const el = {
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
  settingsMsg: document.getElementById("settingsMsg"),
  settingsStatus: document.getElementById("settingsStatus"),
  soundPill: document.getElementById("soundPill"),
  guideMain: document.getElementById("guideMain"),
  guideMainBody: document.getElementById("guideMainBody"),
  boardTitle: document.getElementById("boardTitle"),
  listBoard: document.getElementById("listBoard"),
  motivator: document.getElementById("motivator"),
  roundChip: document.getElementById("roundChip"),
  comboPop: document.getElementById("comboPop"),
  dirtVal: document.getElementById("dirtVal"),
  dirtBar: document.getElementById("dirtBar"),
  blueScore: document.getElementById("blueScore"),
  redScore: document.getElementById("redScore"),
  likeProg: document.getElementById("likeProg"),
  rescueHud: document.getElementById("rescueHud"),
  rescueTime: document.getElementById("rescueTime"),
  rescueBy: document.getElementById("rescueBy"),
  rescueHow: document.getElementById("rescueHow"),
  roulette: document.getElementById("roulette"),
  rouletteItem: document.getElementById("rouletteItem"),
  demoStartBtn: document.getElementById("demoStartBtn"),
  demoStopBtn: document.getElementById("demoStopBtn"),
  fsBtn: document.getElementById("fsBtn"),
  fsSettingsBtn: document.getElementById("fsSettingsBtn"),
};

const STORE = "Zeyd Süper Market";
const MAX_ROBOTS = 10;
const MAX_MESSES = 300;
const MAX_PARTICLES = 280;
const MAX_FALLERS = 70;
const MAX_PETS = 5;
const HW = 8.8;
const Z_BACK = -15.2;
const Z_FRONT = 8.4;
const CEIL_Y = 9.15;
const ENTRANCE = { x: 0, z: 1.15 };
const PLAY_Z0 = -7.2;
const PLAY_Z1 = 1.55;
const ROBOT_SEP = 1.15;
const ROUND_SEC = 240;

const LEFT_SHELF = { x: -6.35, z0: -11.2, z1: 3.2, halfW: 0.62 };
const RIGHT_SHELF = { x: 6.35, z0: -11.2, z1: 3.2, halfW: 0.62 };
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
  { keys: ["genius", "dahi", "tenzai", "tensai"], diamonds: 50, icon: "🧠", name: "Genius", effect: "Dans", kind: "dance", ids: [13523], nameOnly: true },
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
  disaster: { active: false, t: 0, kind: "", by: "" },
  totalLikes: 0,
  teamBlue: 0,
  teamRed: 0,
  nextTeam: "blue",
  closing: false,
  manager: { active: false, x: 0, z: 6.5, rot: 0, walkPhase: 0, catchCd: 0 },
  giftMap: [],
  playersDirty: false,
  saveAcc: 0,
  roulette: { active: false, t: 0, opts: [], pick: 0 },
  waveItemCap: 0,
  quality: "orta",
  autoQuality: true,
  lowFpsT: 0,
  mode: "market",
  marketReady: false,
};

const world = {
  renderer: null, scene: null, camera: null, clock: null, env: null,
  tmpM: new THREE.Matrix4(), tmpP: new THREE.Vector3(), tmpQ: new THREE.Quaternion(),
  tmpS: new THREE.Vector3(), tmpE: new THREE.Euler(), tmpC: new THREE.Color(),
  camBase: new THREE.Vector3(0.0, 6.15, 11.15),
  camTarget: new THREE.Vector3(0.0, 0.5, -3.0),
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
  // Streamer gift map overrides (name match). Dance is never chosen by diamond alone.
  if (state.giftMap && state.giftMap.length && key) {
    const mapped = state.giftMap.find((e) => e.name && key.includes(foldTr(e.name)));
    if (mapped && mapped.kind) {
      const def = GIFT_CATALOG.find((g) => g.kind === mapped.kind) || {};
      return { ...def, kind: mapped.kind, name: giftName || mapped.name, diamonds: d || mapped.diamonds, icon: def.icon || "🎁", effect: def.effect || mapped.kind };
    }
  }
  const byId = id ? GIFT_CATALOG.find((g) => (g.ids || []).some((x) => String(x) === id)) : null;
  const byName = key ? GIFT_CATALOG.find((g) => g.keys.some((k) => key.includes(foldTr(k)))) : null;
  const named = byId || byName;
  if (named) {
    if (!(d > 0 && named.diamonds && named.diamonds !== d && !named.nameOnly)) return named;
  }
  const exact = GIFT_CATALOG.find((g) => g.special && !g.nameOnly && g.diamonds === d);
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
    v = { name: key, likes: 0, comments: 0, diamonds: 0, shares: 0, follows: 0, score: 0, roundGifts: 0, roundLikes: 0, roundComments: 0, contrib: 0, title: "Çırak", tool: 0, team: "", rescues: 0, kills: 0 };
    state.viewers.set(key.toLowerCase(), v);
  }
  return v;
}

/* -------------------- v6 systems -------------------- */
const HP_MAX = 4;
const DISASTER_SEC = 40;
const LIKE_EVERY = 100;
const TOOL_TIERS = [
  { name: "Süpürge", radius: 1, speed: 1, power: 1 },
  { name: "Paspas", radius: 1.25, speed: 1.08, power: 1.15 },
  { name: "Elektrikli süpürge", radius: 1.5, speed: 1.16, power: 1.35 },
  { name: "Temizlik makinesi", radius: 1.85, speed: 1.22, power: 1.6 },
  { name: "Mega makine", radius: 2.3, speed: 1.3, power: 2 },
];
const TITLES = [
  { name: "Çırak", min: 0 },
  { name: "Kalfa", min: 80 },
  { name: "Usta", min: 250 },
  { name: "Uzman", min: 800 },
  { name: "Efsane", min: 2000 },
];
const EFFECT_DEFS = [
  { id: "broom", label: "Temizlik süpürgesi", defaultName: "Buket", defaultDiamonds: 20 },
  { id: "bleach", label: "Çamaşır suyu", defaultName: "Donat", defaultDiamonds: 30 },
  { id: "tea", label: "Çay molası", defaultName: "Çay", defaultDiamonds: 50 },
  { id: "dance", label: "Dans (Genius)", defaultName: "Genius", defaultDiamonds: 50 },
  { id: "corgi", label: "Corgi / kurtarma", defaultName: "Corgi", defaultDiamonds: 299 },
  { id: "swan-mess", label: "Felaket: Kuğu", defaultName: "Kuğu", defaultDiamonds: 699 },
  { id: "attack-boss", label: "Felaket: Galaxy / Boss", defaultName: "Galaxy", defaultDiamonds: 1000 },
  { id: "attack-mop", label: "Paspas saldırısı", defaultName: "Hand Hearts", defaultDiamonds: 100 },
  { id: "attack-cart", label: "Araba saldırısı", defaultName: "Money Gun", defaultDiamonds: 500 },
  { id: "attack-store", label: "Mağaza olayı", defaultName: "Diamond Gun", defaultDiamonds: 5000 },
  { id: "chaos", label: "Tam kaos", defaultName: "Lion", defaultDiamonds: 29999 },
  { id: "perfume", label: "Parfüm", defaultName: "Perfume", defaultDiamonds: 20 },
  { id: "spray", label: "Temizlik spreyi", defaultName: "Rose", defaultDiamonds: 1 },
  { id: "heal", label: "İyileştir (can)", defaultName: "Finger Heart", defaultDiamonds: 5 },
  { id: "rescue", label: "Ek kurtarma hediyesi", defaultName: "Corgi", defaultDiamonds: 299 },
];
const GUIDE_PAGES = [
  `<div class="row-g"><span class="ic">💬</span><span><b>katıl</b> = Karakterinle markete girersin</span></div>
   <div class="row-g"><span class="ic">👤</span><span><b>Takip</b> = Otomatik katıl + şapka</span></div>`,
  `<div class="row-g"><span class="ic">💬</span><span><b>saldır</b> = Yakındakine vur (1 can, 8 sn bekleme)</span></div>
   <div class="row-g"><span class="ic">💬</span><span><b>kirlet</b> = Yanına kir bırak (5 sn bekleme)</span></div>`,
  `<div class="row-g"><span class="ic">💬</span><span><b>mavi</b> / <b>kırmızı</b> = Takım seç. Mavi temizler, kırmızı kirletir.</span></div>
   <div class="row-g"><span class="ic">❤️</span><span><b>Beğeni</b> = Karakterin hızlanır; her 100 beğeni rulet</span></div>`,
  `<div class="row-g"><span class="ic">💐</span><span><b>Buket 20</b> = Büyük süpürge, geniş alan temizliği (felaketi kurtarır)</span></div>
   <div class="row-g"><span class="ic">🍩</span><span><b>Donat 30</b> = Çamaşır suyu, lekeleri siler (felaketi kurtarır)</span></div>`,
  `<div class="row-g"><span class="ic">🍵</span><span><b>Çay 50</b> = Mola: otur, 10 sn saldırı kalkanı</span></div>
   <div class="row-g"><span class="ic">🧠</span><span><b>Genius 50</b> = Dans (8 sn). Çay ile karışmaz — ad/ID ile eşleşir.</span></div>`,
  `<div class="row-g"><span class="ic">💛</span><span><b>Finger Heart 5</b> = 2 can yeniler (4 canlı bar)</span></div>
   <div class="row-g"><span class="ic">🐕</span><span><b>Corgi 299</b> = Köpek kirleri yer + felaketi KURTARIR</span></div>`,
  `<div class="row-g"><span class="ic">🦢</span><span><b>Kuğu 699</b> = Tüm zemin pislikle kaplanır (40 sn içinde Corgi, Buket, Donat veya 299+ elmas ile kurtar!)</span></div>
   <div class="row-g"><span class="ic">🌌</span><span><b>Galaxy 1000</b> = Market Bossu (aynı kurtarma süresi)</span></div>`,
  `<div class="row-g"><span class="ic">🫶</span><span><b>100+ elmas</b> = Diğer oyuncuya saldır (1 can). 4. vuruşta ELENDİ.</span></div>
   <div class="row-g"><span class="ic">🔁</span><span><b>Paylaş</b> = Temizlik güçlendirici · 👑 En çok hediye = Kral</span></div>`,
];

const avatarCache = new Map();

function isDirtyCmd(text) {
  const k = foldTr(text);
  return /(^|\s)kirlet(ir|iyor(um)?|tim)?(\s|$|[!.?,])/.test(" " + k + " ");
}
function isTeamCmd(text) {
  const k = foldTr(text);
  if (/(^|\s)(mavi|blue)(\s|$|[!.?,])/.test(" " + k + " ")) return "blue";
  if (/(^|\s)(kirmizi|kırmızı|red|kirmzi)(\s|$|[!.?,])/.test(" " + k + " ")) return "red";
  return null;
}

function titleFor(contrib) {
  let t = TITLES[0].name;
  for (const x of TITLES) if (contrib >= x.min) t = x.name;
  return t;
}
function toolFor(contrib) {
  if (contrib >= 2000) return 4;
  if (contrib >= 800) return 3;
  if (contrib >= 250) return 2;
  if (contrib >= 80) return 1;
  return 0;
}
function addContrib(v, n) {
  v.contrib = (v.contrib || 0) + n;
  v.title = titleFor(v.contrib);
  v.tool = toolFor(v.contrib);
  const r = findRobot(v.name);
  if (r) { r.tool = v.tool; r.title = v.title; }
  state.playersDirty = true;
}

function persistKey(name) { return normUser(name).toLowerCase(); }

function snapshotPlayers() {
  const out = {};
  for (const [k, v] of state.viewers) {
    out[k] = {
      name: v.name, diamonds: v.diamonds || 0, likes: v.likes || 0, comments: v.comments || 0,
      contrib: v.contrib || 0, rescues: v.rescues || 0, kills: v.kills || 0,
      title: v.title || "Çırak", tool: v.tool || 0, team: v.team || "", updated: Date.now(),
    };
  }
  return out;
}
function applyPlayerRecord(v, rec) {
  if (!rec) return;
  v.diamonds = Math.max(v.diamonds || 0, rec.diamonds || 0);
  v.likes = Math.max(v.likes || 0, rec.likes || 0);
  v.comments = Math.max(v.comments || 0, rec.comments || 0);
  v.contrib = Math.max(v.contrib || 0, rec.contrib || 0);
  v.rescues = Math.max(v.rescues || 0, rec.rescues || 0);
  v.kills = Math.max(v.kills || 0, rec.kills || 0);
  v.title = titleFor(v.contrib);
  v.tool = toolFor(v.contrib);
  if (rec.team && !v.team) v.team = rec.team;
}
async function loadPlayers() {
  try {
    const raw = localStorage.getItem("mt-players");
    if (raw) {
      const obj = JSON.parse(raw);
      for (const [k, rec] of Object.entries(obj || {})) applyPlayerRecord(viewerOf(rec.name || k), rec);
    }
  } catch {}
  try {
    const res = await fetch("/api/players");
    if (res.ok) {
      const obj = await res.json();
      for (const [k, rec] of Object.entries(obj || {})) applyPlayerRecord(viewerOf(rec.name || k), rec);
    }
  } catch {}
}
function savePlayersSoon() {
  state.playersDirty = true;
}
function flushPlayers() {
  if (!state.playersDirty) return;
  state.playersDirty = false;
  const snap = snapshotPlayers();
  try { localStorage.setItem("mt-players", JSON.stringify(snap)); } catch {}
  fetch("/api/players", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(snap) }).catch(() => {});
}

function defaultGiftMap() {
  return EFFECT_DEFS.map((d) => ({ kind: d.id, name: d.defaultName, diamonds: d.defaultDiamonds }));
}
function loadGiftMap() {
  try {
    const raw = localStorage.getItem("mt-giftmap");
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list) && list.length) { state.giftMap = list; return; }
    }
  } catch {}
  state.giftMap = defaultGiftMap();
  fetch("/api/giftmap").then((r) => r.ok ? r.json() : null).then((list) => {
    if (Array.isArray(list) && list.length) { state.giftMap = list; renderGiftMap(); }
  }).catch(() => {});
}
function saveGiftMap() {
  try { localStorage.setItem("mt-giftmap", JSON.stringify(state.giftMap)); } catch {}
  fetch("/api/giftmap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(state.giftMap) }).catch(() => {});
}

function initialsTexture(name) {
  const label = String(name || "?").replace(/^@/, "").slice(0, 2).toUpperCase() || "?";
  let hash = 0;
  for (let i = 0; i < label.length; i++) hash = (hash * 33 + label.charCodeAt(i)) | 0;
  const hue = Math.abs(hash) % 360;
  return canvasTex(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 60, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${hue}, 55%, 42%)`; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 52px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, w / 2, h / 2 + 3);
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}
function makeCircleTexFromImage(img) {
  return canvasTex(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 60, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
    ctx.drawImage(img, 0, 0, w, h);
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}
function applyAvatar(r, url) {
  if (!r) return;
  if (url) r.avatarUrl = url;
  if (r.avatarSprite && !r.avatarUrl) {
    const tex = initialsTexture(r.name);
    r.avatarSprite.material.map = tex;
    r.avatarSprite.material.needsUpdate = true;
    r.avatarReady = "initials";
    return;
  }
  if (!r.avatarUrl || !r.avatarSprite) return;
  const proxied = "/avatar?url=" + encodeURIComponent(r.avatarUrl);
  const applyTex = (tex) => {
    if (!r.avatarSprite) return;
    const prev = r.avatarSprite.material.map;
    r.avatarSprite.material.map = tex;
    r.avatarSprite.material.needsUpdate = true;
    r.avatarReady = "photo";
    if (prev && prev.userData && prev.userData.ephemeral) prev.dispose();
  };
  if (avatarCache.has(proxied)) { applyTex(avatarCache.get(proxied)); return; }
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const tex = makeCircleTexFromImage(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    avatarCache.set(proxied, tex);
    applyTex(tex);
  };
  img.onerror = () => applyTex(initialsTexture(r.name));
  img.src = proxied;
}
function makeHpTexture(hp) {
  return canvasTex(128, 32, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const n = HP_MAX, gap = 4, bw = (w - 8 - (n - 1) * gap) / n;
    for (let i = 0; i < n; i++) {
      const x = 4 + i * (bw + gap);
      ctx.fillStyle = i < hp ? "#e53935" : "rgba(20,20,20,0.7)";
      roundedRect(ctx, x, 6, bw, 20, 4); ctx.fill();
      if (i < hp) { ctx.fillStyle = "#ffcdd2"; ctx.fillRect(x + 2, 8, bw * 0.4, 6); }
    }
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

function assignTeam(r, forced) {
  const v = viewerOf(r.name);
  let team = forced || v.team || r.team;
  if (team !== "blue" && team !== "red") {
    team = state.nextTeam === "red" ? "red" : "blue";
    state.nextTeam = team === "blue" ? "red" : "blue";
  }
  r.team = team; v.team = team;
  return team;
}
function addTeamScore(team, n) {
  if (team === "red") state.teamRed += n;
  else if (team === "blue") state.teamBlue += n;
}

function startDisaster(r, kind) {
  if (state.disaster.active) {
    showBanner(`⚠️ Felaket zaten sürüyor — önce kurtarın!`);
    return;
  }
  state.disaster = { active: true, t: DISASTER_SEC, kind, by: r.name };
  state.camShake = 0.45;
  sfx.swan();
  const label = kind === "galaxy" ? "🌌 Galaxy — Market Bossu geliyor!" : "🦢 Kuğu — zemin pislikle kaplanacak!";
  showBanner(label);
  pushFeed(`<b>KURTAR!</b> ${DISASTER_SEC} sn · Corgi / Buket / Donat / 299+`);
}
function isRescueGift(info, diamonds) {
  if (!info) return false;
  if (info.kind === "broom" || info.kind === "bleach" || info.kind === "corgi" || info.kind === "rescue") return true;
  if ((diamonds || 0) >= 299 && info.kind !== "swan-mess" && info.kind !== "attack-boss" && info.kind !== "chaos") return true;
  return false;
}
function rescueDisaster(r, info) {
  state.disaster.active = false;
  const v = viewerOf(r.name);
  v.rescues = (v.rescues || 0) + 1;
  v.score += 80;
  addContrib(v, 60);
  addScore(80);
  sfx.fanfare();
  celebrate();
  showBanner(`🦸 @${r.name} felaketi kurtardı!`);
  pushFeed(`<b>@${r.name}</b> kurtardı ${info?.icon || "🎁"}`);
}
function finishDisaster() {
  const d = state.disaster;
  state.disaster.active = false;
  const r = findRobot(d.by) || { name: d.by, x: 0, z: 0 };
  if (d.kind === "galaxy") {
    startAttack(r.name && findRobot(r.name) ? findRobot(r.name) : spawnRobot(d.by), "boss");
    for (let i = 0; i < 10; i++) spawnMess(pick(["puddle", "trash", "can"]));
    showBanner(`🌌 Felaket! Market Bossu — @${d.by}`);
  } else {
    floodFloor(r);
  }
}

function startRoulette() {
  const opts = [
    { id: "clean", label: "🧹 Temizlik dalgası" },
    { id: "speed", label: "⚡ Herkes hızlandı" },
    { id: "dirt", label: "🌧️ Kir yağmuru" },
    { id: "coins", label: "🪙 Para yağmuru" },
  ];
  state.roulette = { active: true, t: 2.2, opts, pick: 0, done: false };
  if (el.roulette) el.roulette.hidden = false;
  sfx.chime();
}
function finishRoulette() {
  const ro = state.roulette;
  ro.active = false;
  if (el.roulette) el.roulette.hidden = true;
  const pick = ro.opts[ro.pick] || ro.opts[0];
  if (pick.id === "clean") {
    for (const m of [...state.messes]) cleanMess(m, 40);
    showBanner("🧹 Beğeni ruleti: temizlik dalgası!");
  } else if (pick.id === "speed") {
    for (const r of state.robots) r.boostT = Math.max(r.boostT, 8);
    showBanner("⚡ Beğeni ruleti: herkes hızlandı!");
  } else if (pick.id === "dirt") {
    for (let i = 0; i < 10; i++) spawnMess();
    showBanner("🌧️ Beğeni ruleti: kir yağmuru!");
  } else {
    for (const r of state.robots) for (let i = 0; i < 8; i++) spawnFaller(r.x, r.z, 0xffd000);
    addScore(50);
    showBanner("🪙 Beğeni ruleti: para yağmuru!");
  }
  sfx.fanfare();
}

function startDance(r) {
  r.danceT = 8;
  r.mode = "dance";
  r.moving = false;
  sfx.dance();
  spawnParticles(r.x, 1.2, r.z, 24, 0xffd000, 1.4, 3);
  showBanner(`💃 @${r.name} dans ediyor!`);
  for (const o of state.robots) {
    if (o === r || o.dead) continue;
    if (Math.hypot(o.x - r.x, o.z - r.z) < 2.6) {
      o.danceT = Math.max(o.danceT || 0, 5);
      o.mode = "dance";
    }
  }
}

function applyDamage(victim, attacker, source) {
  if (!victim || victim.dead) return false;
  if (isShielded(victim)) {
    sfx.tea();
    spawnParticles(victim.x, 1.2, victim.z, 10, 0xffe082, 1.3, 3);
    showBanner(`🍵 @${victim.name} molada korunuyor!`);
    return false;
  }
  victim.hp = Math.max(0, (victim.hp ?? HP_MAX) - 1);
  victim.hpDirty = true;
  victim.danceT = 0;
  victim.stun = 0.6;
  victim.mode = "stunned";
  victim.hop = 0.2;
  sfx.hit();
  if (victim.hp > 0) {
    showBanner(`💔 @${victim.name} ${victim.hp}/${HP_MAX} can`);
    return true;
  }
  eliminate(victim, attacker, source);
  return true;
}
function eliminate(victim, attacker, source) {
  victim.dead = true;
  victim.deadT = 1.6;
  victim.hp = 0;
  victim.hpDirty = true;
  victim.mode = "dead";
  victim.moving = false;
  const killer = attacker && attacker.name ? attacker.name : "market";
  if (attacker && attacker !== victim) {
    const av = viewerOf(attacker.name);
    av.kills = (av.kills || 0) + 1;
    av.score += 40;
    addContrib(av, 25);
    addTeamScore(attacker.team, 8);
  }
  sfx.hit();
  state.camShake = Math.max(state.camShake, 0.4);
  showBanner(`ELENDİ! @${victim.name} bayıldı` + (attacker && attacker.name ? ` — @${killer} eledi` : ""));
  pushFeed(`<b>@${victim.name}</b> elendi` + (attacker && attacker.name ? ` · @${killer}` : ""));
  spawnParticles(victim.x, 1, victim.z, 18, 0xff6b6b, 1.6, 3);
  savePlayersSoon();
}
function removeDead(r) {
  const i = state.robots.indexOf(r);
  if (i >= 0) state.robots.splice(i, 1);
}
function healRobot(r, amount = 2) {
  if (!r || r.dead) return;
  r.hp = Math.min(HP_MAX, (r.hp ?? HP_MAX) + amount);
  r.hpDirty = true;
  spawnParticles(r.x, 1.2, r.z, 16, 0xff8aa0, 1.2);
  sfx.chime();
  showBanner(`💛 @${r.name} iyileşti (${r.hp}/${HP_MAX})`);
}

function dropDirtNear(r) {
  const p = nearestWalkable(r.x + rand(-0.8, 0.8), r.z + rand(-0.8, 0.8));
  const m = spawnMess(pick(["trash", "puddle", "can", "fruit"]), p);
  if (m) {
    addTeamScore("red", 2);
    spawnParticles(p.x, 0.2, p.z, 8, 0x6e6860, 1.1, 2);
    return true;
  }
  return false;
}

function buildManager() {
  const g = new THREE.Group();
  const suit = matStd({ color: 0x1a1a1a, roughness: 0.55, metalness: 0.08 });
  const skin = matStd({ color: 0xe0ac69, roughness: 0.55 });
  const hair = matStd({ color: 0x111111, roughness: 0.7 });
  const tie = matStd({ color: 0x8b0000, roughness: 0.4 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), skin);
  head.position.y = 1.52; g.add(head);
  const hr = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), hair);
  hr.position.y = 1.62; hr.scale.set(1, 0.7, 1); g.add(hr);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.22), suit);
  torso.position.y = 1.14; g.add(torso);
  const tp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.02), tie);
  tp.position.set(0, 1.18, 0.12); g.add(tp);
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.18), suit);
  pelvis.position.y = 0.86; g.add(pelvis);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), suit);
    arm.position.set(s * 0.22, 1.16, 0); g.add(arm);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.1), suit);
    leg.position.set(s * 0.09, 0.5, 0); g.add(leg);
  }
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.02), matStd({ color: 0xffd000, roughness: 0.3, metalness: 0.5, emissive: 0xc9a000, emissiveIntensity: 0.3 }));
  badge.position.set(0.1, 1.28, 0.12); g.add(badge);
  g.visible = false;
  world.scene.add(g);
  world.managerMesh = g;
  state.manager = { active: false, x: 0, z: 6.5, rot: Math.PI, walkPhase: 0, catchCd: 0 };
}
function startClosing() {
  if (state.closing) return;
  state.closing = true;
  state.manager.active = true;
  state.manager.x = 0; state.manager.z = 7.2; state.manager.catchCd = 0;
  if (world.managerMesh) world.managerMesh.visible = true;
  world.renderer.toneMappingExposure = 0.46;
  showBanner("🌙 KAPANIŞ SAATİ! Müdür geliyor…");
  sfx.swoosh();
}
function stopClosing() {
  state.closing = false;
  state.manager.active = false;
  if (world.managerMesh) world.managerMesh.visible = false;
  world.renderer.toneMappingExposure = world.exposureBase || 0.74;
}
function updateManager(dt) {
  const m = state.manager;
  if (!m.active) return;
  let target = null, bd = 1e9;
  for (const r of state.robots) {
    if (r.dead || r.mode === "tea") continue;
    const d = Math.hypot(r.x - m.x, r.z - m.z);
    if (d < bd) { bd = d; target = r; }
  }
  if (target) {
    const dx = target.x - m.x, dz = target.z - m.z, dist = Math.hypot(dx, dz) || 0.001;
    const sp = 2.35 * dt;
    m.x += (dx / dist) * Math.min(sp, dist);
    m.z += (dz / dist) * Math.min(sp, dist);
    m.rot = Math.atan2(dx, dz);
    m.walkPhase += dt * 10;
    m.catchCd -= dt;
    if (dist < 0.75 && m.catchCd <= 0 && !isShielded(target)) {
      m.catchCd = 1.6;
      const v = viewerOf(target.name);
      v.roundGifts = 0; v.roundLikes = 0; v.roundComments = 0;
      v.score = Math.max(0, (v.score || 0) - 20);
      target.stun = 0.8;
      target.mode = "stunned";
      const ent = nearestWalkable(ENTRANCE.x + rand(-0.8, 0.8), ENTRANCE.z);
      target.x = ent.x; target.z = ent.z;
      showBanner(`KOVULDUN! @${target.name}`);
      pushFeed(`<b>@${target.name}</b> müdür tarafından kovuldu`);
      sfx.hit();
    }
  }
  if (world.managerMesh) {
    world.managerMesh.visible = true;
    world.managerMesh.position.set(m.x, 0, m.z);
    world.managerMesh.rotation.y = m.rot;
  }
}

function renderGiftMap() {
  const box = document.getElementById("giftMap");
  if (!box) return;
  if (!state.giftMap || !state.giftMap.length) state.giftMap = defaultGiftMap();
  box.innerHTML = EFFECT_DEFS.map((d, i) => {
    const row = state.giftMap.find((x) => x.kind === d.id) || { name: d.defaultName, diamonds: d.defaultDiamonds };
    return `<div class="gift-row" data-kind="${d.id}">
      <label>${state.mode === "hayri" && HayriGame.effectLabels[d.id] ? HayriGame.effectLabels[d.id] : d.label}</label>
      <input data-f="name" value="${escapeHtml(row.name || "")}" placeholder="hediye adı" />
      <input data-f="diamonds" type="number" min="0" value="${row.diamonds ?? d.defaultDiamonds}" />
      <button type="button" class="test-btn" data-map-test="${d.id}">Dene</button>
    </div>`;
  }).join("");
}
function readGiftMapFromDom() {
  const box = document.getElementById("giftMap");
  if (!box) return;
  const list = [];
  box.querySelectorAll(".gift-row").forEach((row) => {
    list.push({
      kind: row.getAttribute("data-kind"),
      name: row.querySelector('[data-f="name"]').value.trim(),
      diamonds: Number(row.querySelector('[data-f="diamonds"]').value) || 0,
    });
  });
  state.giftMap = list;
  saveGiftMap();
}

function startDemo() {
  if (state.mode === "hayri") {
    HayriGame.startDemo();
    setStatus("Demo açık");
    showSettingsMsg("Demo başladı.", true);
    return;
  }
  if (state.autoDemo) return;
  state.autoDemo = true;
  if (!state.robots.length) seedPreview();
  setStatus("Demo açık");
  showSettingsMsg("Demo başladı.", true);
  showBanner("🎬 Demo başladı");
}
function stopDemo() {
  if (state.mode === "hayri") {
    HayriGame.stopDemo();
    setStatus("Demo durdu");
    showSettingsMsg("Demo durdu.", true);
    return;
  }
  state.autoDemo = false;
  setStatus("Demo durdu");
  showSettingsMsg("Demo durdu.", true);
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
  dance() {
    const t0 = this.tNow();
    const notes = [262, 330, 392, 523, 392, 330, 349, 440, 523, 659];
    notes.forEach((f, i) => this.tone(f, 0.14, i % 2 ? "triangle" : "square", 0.05, null, t0 + i * 0.11));
    this.noise(0.3, 0.03, 1800, t0);
  },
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


/* -------------------- v7 assets, quality, rigged characters -------------------- */
const CHAR_KINDS = ["Casual_Male", "Casual_Female", "Casual2_Male", "Worker_Male"];
const CHAR_SCALE = 0.52;
const CHAR_YAW_OFF = Math.PI;
const MAX_MESSES_HI = 300;
const QUALITY_PRESETS = {
  dusuk: { id: "dusuk", pr: 1, shadows: false, shadowSize: 512, bloom: false, hdri: false, lights: 0.7, maxMess: 160, exposure: 0.88 },
  orta: { id: "orta", pr: 1.5, shadows: true, shadowSize: 1024, bloom: false, hdri: true, lights: 1, maxMess: 240, exposure: 0.92 },
  yuksek: { id: "yuksek", pr: 2, shadows: true, shadowSize: 2048, bloom: true, hdri: true, lights: 1, maxMess: 300, exposure: 0.86 },
};

function currentQuality() {
  return QUALITY_PRESETS[state.quality] || QUALITY_PRESETS.orta;
}
function maxMessCap() {
  return currentQuality().maxMess || MAX_MESSES_HI;
}

function texRepeat(tex, sx, sy, colorSpace) {
  if (!tex) return tex;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(sx, sy);
  tex.anisotropy = 4;
  tex.colorSpace = colorSpace || THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

async function loadGameAssets() {
  world.assets = { ok: false, libs: {} };
  const loadTex = (url, space) => new Promise((resolve) => {
    const l = new THREE.TextureLoader();
    l.load(url, (t) => { t.colorSpace = space || THREE.NoColorSpace; resolve(t); }, undefined, () => resolve(null));
  });
  const loadGlb = (url) => new Promise((resolve) => {
    const l = new GLTFLoader();
    l.load(url, resolve, undefined, () => resolve(null));
  });
  const loadHdr = (url) => new Promise((resolve) => {
    const l = new RGBELoader();
    l.load(url, resolve, undefined, () => resolve(null));
  });
  try {
    const [chars, store, props, mess, hdr, floorC, floorN, floorR, wallC, wallN, wallR, ceilC, ceilN] = await Promise.all([
      loadGlb("/assets/characters.glb"),
      loadGlb("/assets/store.glb"),
      loadGlb("/assets/props.glb"),
      loadGlb("/assets/mess.glb"),
      loadHdr("/assets/env.hdr"),
      loadTex("/assets/tex/floor-color.jpg", THREE.SRGBColorSpace),
      loadTex("/assets/tex/floor-normal.jpg"),
      loadTex("/assets/tex/floor-rough.jpg"),
      loadTex("/assets/tex/wall-color.jpg", THREE.SRGBColorSpace),
      loadTex("/assets/tex/wall-normal.jpg"),
      loadTex("/assets/tex/wall-rough.jpg"),
      loadTex("/assets/tex/ceil-color.jpg", THREE.SRGBColorSpace),
      loadTex("/assets/tex/ceil-normal.jpg"),
    ]);
    const indexLib = (gltf) => {
      if (!gltf) return null;
      const groups = new Map();
      const scene = gltf.scene || gltf.scenes?.[0];
      if (!scene) return null;
      scene.updateMatrixWorld(true);
      for (const ch of [...scene.children]) {
        const key = libKeyFromName(ch.name);
        if (!groups.has(key)) {
          const g = new THREE.Group();
          g.name = key;
          scene.add(g);
          groups.set(key, g);
        }
        groups.get(key).add(ch);
      }
      return { scene, map: groups, animations: gltf.animations || [] };
    };
    world.libs = {
      chars: indexLib(chars),
      store: indexLib(store),
      props: indexLib(props),
      mess: indexLib(mess),
    };
    if (world.libs.chars) world.libs.chars.animations = chars?.animations || [];
    world.pbr = { floorC, floorN, floorR, wallC, wallN, wallR, ceilC, ceilN };
    world.hdrEquirect = hdr;
    world.assets.ok = !!(world.libs.store && world.libs.mess);
    console.log("[v7] assets", {
      chars: !!world.libs.chars, store: !!world.libs.store,
      props: !!world.libs.props, mess: !!world.libs.mess, hdr: !!hdr,
    });
  } catch (e) {
    console.warn("[v7] asset load failed, using procedural fallback", e);
    world.assets = { ok: false, libs: {} };
  }
}

function libKeyFromName(name) {
  const n = String(name || "");
  if (n.includes("/")) return n.split("/")[0];
  const m = n.match(/^(Casual_Male|Casual_Female|Casual2_Male|Casual2_Female|Worker_Male|Worker_Female)/);
  if (m) return m[1];
  return n;
}
function findLibRoot(lib, name) {
  if (!lib?.map) return null;
  if (lib.map.has(name)) return lib.map.get(name);
  for (const [k, v] of lib.map) {
    if (k === name || k.startsWith(name) || libKeyFromName(k) === name) return v;
  }
  return null;
}
function cloneLib(lib, name) {
  if (!lib?.map) return null;
  const src = findLibRoot(lib, name);
  if (!src) return null;
  const c = src.clone(true);
  c.name = name;
  c.traverse((o) => { if (o.isMesh) addShadow(o, true, true); });
  return c;
}

function placeLib(lib, name, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) {
  const m = cloneLib(lib, name);
  if (!m) return null;
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.y = ry;
  world.scene.add(m);
  return m;
}

function bakeRootGeometry(root) {
  const tmp = root.clone(true);
  tmp.position.set(0, 0, 0);
  tmp.rotation.set(0, 0, 0);
  tmp.scale.set(1, 1, 1);
  tmp.updateMatrixWorld(true);
  const geos = [];
  let mat = null;
  tmp.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    geos.push(g);
    if (!mat) mat = Array.isArray(o.material) ? o.material[0].clone() : o.material.clone();
  });
  if (!geos.length) return null;
  const geometry = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
  if (!mat) mat = matStd({ color: 0x888888, roughness: 0.6 });
  return { geometry, material: mat };
}

function applyPbrSurfaces() {
  const p = world.pbr;
  if (!p?.floorC) return;
  texRepeat(p.floorC, 28, 40, THREE.SRGBColorSpace);
  texRepeat(p.floorN, 28, 40);
  texRepeat(p.floorR, 28, 40);
  texRepeat(p.wallC, 5, 2.4, THREE.SRGBColorSpace);
  texRepeat(p.wallN, 5, 2.4);
  texRepeat(p.wallR, 5, 2.4);
  texRepeat(p.ceilC, 8, 12, THREE.SRGBColorSpace);
  texRepeat(p.ceilN, 8, 12);
  world.pbrReady = true;
}

function pbrFloorMat() {
  const p = world.pbr || {};
  if (!p.floorC) return matStd({ color: 0xb8895a, roughness: 0.72, metalness: 0.02, envMapIntensity: 0.12 });
  return matStd({
    map: p.floorC, normalMap: p.floorN, roughnessMap: p.floorR,
    roughness: 0.78, metalness: 0.02, envMapIntensity: 0.1, color: 0xffffff,
  });
}
function pbrWallMat() {
  const p = world.pbr || {};
  if (!p.wallC) return matStd({ color: 0xc4b29a, roughness: 0.9, metalness: 0.02, envMapIntensity: 0.1 });
  return matStd({
    map: p.wallC, normalMap: p.wallN, roughnessMap: p.wallR,
    roughness: 0.9, metalness: 0.02, envMapIntensity: 0.08, color: 0xe8d8c4,
  });
}
function pbrCeilMat() {
  const p = world.pbr || {};
  if (!p.ceilC) return matStd({ color: 0x3f464c, roughness: 0.92, metalness: 0.02 });
  return matStd({
    map: p.ceilC, normalMap: p.ceilN,
    roughness: 0.92, metalness: 0.04, envMapIntensity: 0.06, color: 0x6a7076,
  });
}

function dressKenneyStore() {
  const lib = world.libs?.store;
  if (!lib) return;
  const aisle = ["shelf-boxes", "shelf-bags", "display-cans", "shelf-boxes", "display-fruit", "shelf-end",
    "shelf-boxes", "display-bread", "shelf-bags", "display-cans", "shelf-boxes", "display-small",
    "shelf-boxes", "shelf-bags", "display-cans", "shelf-boxes"];
  const spacing = 0.98;
  const sy = 2.2, sxz = 1.18;
  const placeAisle = (x, z0, z1, ry) => {
    let z = z0 + 0.48, i = 0;
    while (z < z1 - 0.35 && i < aisle.length) {
      placeLib(lib, aisle[i % aisle.length], x, 0, z, sxz, sy, sxz, ry);
      z += spacing; i++;
    }
  };
  placeAisle(LEFT_SHELF.x, LEFT_SHELF.z0, LEFT_SHELF.z1, Math.PI / 2);
  placeAisle(RIGHT_SHELF.x, RIGHT_SHELF.z0, RIGHT_SHELF.z1, -Math.PI / 2);

  // back coolers + produce
  const backZ = Z_BACK + 0.85;
  for (const x of [-5.6, -4.0, 4.0, 5.6]) placeLib(lib, "freezers-standing", x, 0, backZ, 1.35, 1.55, 1.35, 0);
  for (const x of [-2.4, 2.4]) placeLib(lib, "freezer", x, 0, backZ, 1.4, 1.5, 1.4, 0);
  placeLib(lib, "display-fruit", -1.15, 0, backZ + 0.15, 1.4, 1.35, 1.4, 0);
  placeLib(lib, "display-flowers", 1.15, 0, backZ + 0.15, 1.35, 1.35, 1.35, 0);

  // compact side checkouts — never a giant slab in the foreground center
  for (const x of [-4.85, 4.85]) {
    placeLib(lib, "cash-register", x, 0, 2.55, 1.15, 1.15, 1.15, Math.PI);
  }
  placeLib(lib, "cash-register-self", 4.85, 0, 3.25, 1.05, 1.05, 1.05, Math.PI);
  placeLib(lib, "shopping-cart", -4.15, 0, 3.15, 1.55, 1.55, 1.55, 0.35);
  placeLib(lib, "shopping-cart", 4.15, 0, 3.35, 1.55, 1.55, 1.55, -0.3);
  placeLib(lib, "shopping-basket", -3.55, 0, 3.0, 1.45, 1.45, 1.45, -0.4);
  placeLib(lib, "hand-truck", 6.2, 0, 3.8, 1.4, 1.4, 1.4, -0.5);
  placeLib(lib, "bottle-return", -6.3, 0, 3.6, 1.35, 1.35, 1.35, Math.PI / 2);
  placeLib(lib, "gacha-machine", 6.35, 0, -10.4, 1.3, 1.3, 1.3, -Math.PI / 2);
  placeLib(lib, "column", -6.6, 0, -3.5, 1.2, 1.35, 1.2, 0);
  placeLib(lib, "column", 6.6, 0, -3.5, 1.2, 1.35, 1.2, 0);

  stockShelfProps();
}

function stockShelfProps() {
  const props = world.libs?.props;
  if (!props) return;
  const baked = {};
  for (const [name, root] of props.map) {
    const b = bakeRootGeometry(root);
    if (!b) continue;
    if (b.material) b.material.envMapIntensity = 0.2;
    baked[name] = b;
  }
  const names = Object.keys(baked);
  if (!names.length) return;
  const placements = {};
  let k = 0;
  for (const left of [true, false]) {
    const ax = left ? LEFT_SHELF.x : RIGHT_SHELF.x;
    const inward = left ? 0.48 : -0.48;
    for (let row = 0; row < 5; row++) {
      const y = 0.36 + row * 0.39;
      for (let col = 0; col < 20; col++) {
        const z = lerp(LEFT_SHELF.z0 + 0.4, LEFT_SHELF.z1 - 0.4, col / 19);
        for (let d = 0; d < 2; d++) {
          const kind = names[(k++) % names.length];
          const x = ax + inward + (left ? -0.12 : 0.12) * d;
          const sc = 2.85 + (k % 4) * 0.08;
          (placements[kind] ||= []).push({ x, y, z: z + (d ? 0.07 : 0), sc, ry: (k % 7) * 0.6 });
        }
      }
    }
  }
  for (const kind of names) {
    const list = placements[kind] || [];
    if (!list.length) continue;
    const mesh = instanced(baked[kind].geometry, baked[kind].material, list.length, "shelfprop-" + kind);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    list.forEach((p, i) => setInst(mesh, i, p.x, p.y, p.z, p.sc, p.sc, p.sc, 0, p.ry, 0));
    commitInst(mesh, list.length);
  }
}

function buildMessInstances() {
  world.messInst = {};
  const lib = world.libs?.mess;
  const types = lib ? [...lib.map.keys(), "puddle"] : ["puddle", "can", "box", "fruit", "trash"];
  const cap = MAX_MESSES_HI;
  if (lib) {
    for (const [name, root] of lib.map) {
      const baked = bakeRootGeometry(root);
      if (!baked) continue;
      const mesh = instanced(baked.geometry, baked.material, cap, "mess-" + name);
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.count = 0;
      world.messInst[name] = mesh;
    }
  }
  const puddleMat = matStd({ color: 0x5aa8cc, roughness: 0.18, metalness: 0.12, transparent: true, opacity: 0.78, envMapIntensity: 0.55, depthWrite: false });
  const puddle = instanced(new THREE.CircleGeometry(0.32, 16), puddleMat, cap, "mess-puddle");
  puddle.castShadow = false;
  puddle.count = 0;
  world.messInst.puddle = puddle;
  world.messInst.milk = puddle;
  world.messInst.juice = puddle;
  world.messTypes = Object.keys(world.messInst);
}

function foldKey(name) {
  let n = String(name || "");
  if (n.length % 2 === 0 && n.length > 2 && n.slice(0, n.length / 2) === n.slice(n.length / 2)) n = n.slice(0, n.length / 2);
  return n.replace(/_\d+$/, "");
}
function pickMessType() {
  const skip = new Set(["bag-flat"]); // thin baked card
  const solid = (world.libs?.mess ? [...world.libs.mess.map.keys()].filter((k) => !skip.has(foldKey(k))) : ["can", "box", "fruit", "trash"]);
  if (Math.random() < 0.2) return pick(["puddle", "milk", "juice"]);
  return pick(solid);
}
function messVisualScale(type) {
  const k = foldKey(type);
  const target = {
    "pizza-box": 0.55, "bag-flat": 0.4, bag: 0.62, carton: 0.68, "carton-small": 0.52,
    banana: 0.52, "soda-can": 0.4, "soda-can-crushed": 0.36, "can-open": 0.44, "soda-bottle": 0.68,
    "apple-half": 0.3, "fish-bones": 0.48, "candy-bar-wrapper": 0.34, "chocolate-wrapper": 0.34,
    puddle: 1.05, milk: 0.95, juice: 1.0,
  }[k] ?? 0.5;
  const native = {
    "pizza-box": 0.95, "bag-flat": 0.65, bag: 0.6, carton: 0.59, "carton-small": 0.39,
    banana: 0.63, "soda-can": 0.35, "soda-can-crushed": 0.25, "can-open": 0.41, "soda-bottle": 0.58,
    "apple-half": 0.2, "fish-bones": 0.64, "candy-bar-wrapper": 0.29, "chocolate-wrapper": 0.29,
    puddle: 0.64, milk: 0.64, juice: 0.64,
  }[k] ?? 0.4;
  return (target / native) * rand(0.88, 1.14);
}

function syncMessInstances() {
  if (!world.messInst) return;
  const counts = Object.create(null);
  const puddleMesh = world.messInst.puddle;
  for (const m of state.messes) {
    const isPuddle = m.type === "puddle" || m.type === "milk" || m.type === "juice";
    const typ = isPuddle ? "puddle" : (world.messInst[m.type] ? m.type : Object.keys(world.messInst).find((k) => k !== "milk" && k !== "juice") || "puddle");
    const mesh = isPuddle ? puddleMesh : world.messInst[typ];
    if (!mesh) continue;
    const key = mesh === puddleMesh ? "puddle" : typ;
    const i = counts[key] || 0;
    const k = clamp((m.dirt || 5) / (m.maxDirt || 5), 0.2, 1) * (m.visualScale || 1);
    const col = m.type === "juice" ? 0xe08a14 : m.type === "milk" ? 0xe8e4dc : m.type === "puddle" ? 0x5aa8cc : null;
    if (isPuddle) setInst(mesh, i, m.x, 0.014, m.z, k, k, k, -Math.PI / 2, m.rot || 0, 0, col);
    else setInst(mesh, i, m.x, 0, m.z, k, k, k, 0, m.rot || 0, m.rz || 0, col);
    counts[key] = i + 1;
    m.instType = key; m.instIndex = i;
  }
  const seen = new Set();
  for (const [typ, mesh] of Object.entries(world.messInst)) {
    if (!mesh || seen.has(mesh)) continue;
    seen.add(mesh);
    const key = mesh === puddleMesh ? "puddle" : typ;
    commitInst(mesh, counts[key] || 0);
  }
}

function findBone(root, hint) {
  let found = null;
  const h = hint.toLowerCase();
  root.traverse((o) => {
    const n = String(o.name || "").toLowerCase();
    if (!found && (n.endsWith("/" + h) || n.endsWith(h) || n.split("/").pop() === h)) found = o;
  });
  return found;
}

function tintCharacter(root, team, outfit) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const mat of mats) {
      if (!mat || !mat.color) continue;
      const nm = String(mat.name || o.name || "").toLowerCase();
      if (nm.includes("shirt") || nm.includes("torso") || nm.includes("sweater")) {
        if (team === "red") mat.color.lerp(new THREE.Color(0xc62828), 0.4);
        else if (team === "blue") mat.color.lerp(new THREE.Color(0x1565c0), 0.4);
        else if (outfit?.top) mat.color.lerp(new THREE.Color(outfit.top), 0.25);
      }
    }
  });
}

function makeToolMesh(kind) {
  if (kind === "broom") return new THREE.Mesh(makeBroomGeo(), matStd({ color: 0x8d6e3c, roughness: 0.55 }));
  if (kind === "mop") return new THREE.Mesh(makeMopGeo(), matStd({ color: 0xc4a36a, roughness: 0.5 }));
  if (kind === "vac") return new THREE.Mesh(makeVacGeo(), matStd({ color: 0x37474f, roughness: 0.4, metalness: 0.25 }));
  if (kind === "machine") return new THREE.Mesh(makeMachineGeo(), matStd({ color: 0x1565c0, roughness: 0.4, metalness: 0.2 }));
  if (kind === "mega") return new THREE.Mesh(makeMegaGeo(), matStd({ color: 0xff8f00, roughness: 0.35, metalness: 0.3, emissive: 0xff6f00, emissiveIntensity: 0.15 }));
  if (kind === "cup") return new THREE.Mesh(makeCupGeo(), matStd({ color: 0xf2efe8, roughness: 0.35 }));
  return null;
}

function buildCharacterPool() {
  world.charPool = [];
  const lib = world.libs?.chars;
  if (!lib) return;
  for (let i = 0; i < MAX_ROBOTS; i++) {
    const kind = CHAR_KINDS[i % CHAR_KINDS.length];
    const src = findLibRoot(lib, kind);
    if (!src) { console.warn("[v7] missing character", kind, [...lib.map.keys()]); continue; }
    let arm = null;
    src.traverse((o) => {
      const n = String(o.name || "");
      if (!arm && /armature/i.test(n)) arm = o;
    });
    const root = SkeletonUtils.clone(arm || src);
    root.scale.setScalar(CHAR_SCALE);
    root.visible = false;
    root.traverse((o) => {
      if (o.isMesh) {
        addShadow(o, true, currentQuality().shadows);
        if (o.material) {
          o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const mat of mats) {
            if (!mat) continue;
            mat.envMapIntensity = 0.16;
            if (mat.metalness != null) mat.metalness = Math.min(Number(mat.metalness) || 0, 0.1);
            if (mat.color) mat.color.offsetHSL(0, -0.02, 0.12);
          }
        }
      }
    });
    const mixer = new THREE.AnimationMixer(root);
    const clips = {};
    const alias = { idle: "Idle", walk: "Walk", run: "Run", attack: "Punch", hit: "RecieveHit", death: "Death", dance: "Victory", sit: "SitDown", stand: "StandUp", sweep: "PickUp" };
    for (const [k, name] of Object.entries(alias)) {
      const clip = lib.animations.find((a) => a.name === `${kind}/${name}` || a.name.endsWith("/" + name));
      if (clip) clips[k] = clip;
    }
    const hand = findBone(root, "fist.r") || findBone(root, "hand.r");
    const head = findBone(root, "head");
    const tools = {};
    const handParent = hand || root;
    for (const k of ["broom", "mop", "vac", "machine", "mega", "cup"]) {
      const mesh = makeToolMesh(k);
      if (!mesh) continue;
      mesh.visible = false;
      mesh.castShadow = true;
      if (k === "machine" || k === "mega") {
        mesh.position.set(0.15, 0.05, 0.2);
      } else if (k === "cup") {
        mesh.position.set(0, 0.02, 0.04);
      } else {
        mesh.rotation.set(-0.4, 0, 0.2);
        mesh.position.set(0, -0.02, 0.05);
        mesh.scale.setScalar(1 / CHAR_SCALE * 0.95);
      }
      handParent.add(mesh);
      tools[k] = mesh;
    }
    const crown = world.crowns ? new THREE.Mesh(world.crowns.geometry, world.crowns.material.clone()) : null;
    const hat = world.hats ? new THREE.Mesh(world.hats.geometry, world.hats.material.clone()) : null;
    if (crown) { crown.visible = false; crown.position.set(0, 0.22, 0); crown.scale.setScalar(1 / CHAR_SCALE); (head || root).add(crown); }
    if (hat) { hat.visible = false; hat.position.set(0, 0.16, 0); hat.scale.setScalar(1 / CHAR_SCALE); (head || root).add(hat); }
    world.scene.add(root);
    world.charPool.push({ root, mixer, clips, kind, hand, head, tools, crown, hat, action: null, anim: "", used: false });
  }
}

function playCharAnim(slot, name, { once = false, restart = false } = {}) {
  if (!slot || !slot.clips[name]) {
    if (name !== "idle" && slot?.clips.idle) return playCharAnim(slot, "idle", { once, restart });
    return;
  }
  if (slot.anim === name && !restart && slot.action && !once) return;
  const clip = slot.clips[name];
  const next = slot.mixer.clipAction(clip);
  next.reset();
  next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
  next.clampWhenFinished = !!once;
  next.enabled = true;
  if (slot.action && slot.action !== next) slot.action.fadeOut(0.18);
  next.reset().fadeIn(0.18).play();
  slot.action = next;
  slot.anim = name;
}

function chooseCharAnim(r) {
  if (r.dead) return { name: "death", once: true };
  if (r.stun > 0) return { name: "hit", once: true };
  if (r.mode === "dance" || (r.danceT || 0) > 0) return { name: "dance" };
  if (r.mode === "tea" || (r.teaT || 0) > 0) return { name: "sit", once: true };
  if (r.mode === "attack") return { name: "attack" };
  if ((r.cleaning || 0) > 0 || (r.broomT || 0) > 0) return { name: "sweep" };
  if (r.moving && (r.boostT || 0) > 0) return { name: "run" };
  if (r.moving) return { name: "walk" };
  return { name: "idle" };
}

function setLoader(text, done) {
  const elL = document.getElementById("bootLoader");
  const elT = document.getElementById("bootLoaderText");
  if (elT && text) elT.textContent = text;
  if (elL && done) elL.hidden = true;
}

function applyQuality(qId, { persist = true, reason } = {}) {
  if (qId && QUALITY_PRESETS[qId]) state.quality = qId;
  const q = currentQuality();
  const r = world.renderer;
  if (r) {
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pr));
    r.shadowMap.enabled = !!q.shadows;
    r.toneMappingExposure = q.exposure;
    if (world.sun) {
      world.sun.castShadow = !!q.shadows;
      world.sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
      if (world.sun.shadow.map) { world.sun.shadow.map.dispose(); world.sun.shadow.map = null; }
    }
    if (world.scene) {
      if (q.hdri && world.envHdr) world.scene.environment = world.envHdr;
      else if (world.envRoom) world.scene.environment = world.envRoom;
      if ("environmentIntensity" in world.scene) world.scene.environmentIntensity = 0.32;
    }
  }
  setupBloom(q.bloom);
  const sel = document.getElementById("quality");
  if (sel && sel.value !== state.quality) sel.value = state.quality;
  if (persist) {
    try {
      const raw = JSON.parse(localStorage.getItem("mt-settings") || "{}");
      raw.quality = state.quality;
      localStorage.setItem("mt-settings", JSON.stringify(raw));
    } catch {}
  }
  if (reason) console.log("[v7] quality", state.quality, reason);
  if (state.mode === "hayri") HayriGame.applyQuality();
}

function setupBloom(on) {
  if (!world.renderer || !world.scene || !world.camera) return;
  if (!on) { world.composer = null; return; }
  if (world.composer) return;
  const composer = new EffectComposer(world.renderer);
  composer.addPass(new RenderPass(world.scene, world.camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.22, 0.7, 0.85);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  world.composer = composer;
  world.bloomPass = bloom;
}

function tickAutoQuality(dt) {
  if (!state.autoQuality) return;
  state.lowFpsT = (state.lowFpsT || 0) + (state.fps < 26 ? dt : -dt * 0.5);
  if (state.lowFpsT > 2.5) {
    state.lowFpsT = 0;
    if (state.quality === "yuksek") applyQuality("orta", { reason: "auto-downgrade fps" });
    else if (state.quality === "orta") applyQuality("dusuk", { reason: "auto-downgrade fps" });
  }
}


function createSharedRenderer() {
  if (world.renderer) return world.renderer;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
  const q0 = currentQuality();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q0.pr));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = q0.exposure;
  renderer.shadowMap.enabled = !!q0.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  world.renderer = renderer;
  world.exposureBase = q0.exposure;
  if (!world._ctxBound) {
    world._ctxBound = true;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      console.warn("[webgl] context lost");
    });
    canvas.addEventListener("webglcontextrestored", () => {
      console.warn("[webgl] context restored — reapplying quality");
      try { applyQuality(currentQuality().id, { force: true }); } catch (err) { console.warn(err); }
    });
  }
  if (!world.clock) {
    world.clock = { _t: performance.now(), getDelta() { const n = performance.now(); const d = Math.min(0.1, (n - this._t) / 1000); this._t = n; return d; } };
  }
  if (!world._resizeBound) {
    world._resizeBound = true;
    window.addEventListener("resize", onResize, { passive: true });
  }
  return renderer;
}

function initThree() {
  const renderer = createSharedRenderer();
  const q0 = currentQuality();
  renderer.toneMappingExposure = q0.exposure;
  world.exposureBase = q0.exposure;
  renderer.shadowMap.enabled = !!q0.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x3a3f42, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x3a3f42);
  scene.fog = new THREE.Fog(0x4a4540, 32, 70);

  const camera = new THREE.PerspectiveCamera(74, window.innerWidth / Math.max(1, window.innerHeight), 0.12, 90);
  camera.position.copy(world.camBase);
  camera.lookAt(world.camTarget);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRoom = pmrem.fromScene(new RoomEnvironment(), 0.08).texture;
  let env = envRoom;
  if (world.hdrEquirect && q0.hdri) {
    env = pmrem.fromEquirectangular(world.hdrEquirect).texture;
    world.hdrEquirect.dispose();
    world.envHdr = env;
  }
  scene.environment = env;
  if ("environmentIntensity" in scene) scene.environmentIntensity = 0.32;
  pmrem.dispose();
  world.envRoom = envRoom;

  world.renderer = renderer; world.scene = scene; world.camera = camera; world.env = env;
  world.clock = { _t: performance.now(), getDelta() { const n = performance.now(); const d = Math.min(0.1, (n - this._t) / 1000); this._t = n; return d; } };

  applyPbrSurfaces();
  buildStore();
  buildHumans();
  buildCharacterPool();
  buildMessInstances();
  buildParticles();
  buildManager();
  applyQuality(state.quality, { persist: false });
  if (!world._resizeBound) {
    world._resizeBound = true;
    window.addEventListener("resize", onResize, { passive: true });
  }
  onResize();
  state.marketReady = true;
}
function onResize() {
  if (!world.renderer) return;
  const w = window.innerWidth, h = Math.max(1, window.innerHeight);
  world.renderer.setSize(w, h, false);
  world.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, currentQuality().pr));
  if (state.mode === "hayri") { HayriGame.resize(); return; }
  if (!world.camera) return;
  world.camera.aspect = w / h;
  world.camera.updateProjectionMatrix();
  if (world.composer) world.composer.setSize(w, h);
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

  scene.add(new THREE.AmbientLight(0xffe6c8, 0.11));
  scene.add(new THREE.HemisphereLight(0xe8d8c0, 0x5a4a38, 0.2));
  const sun = new THREE.DirectionalLight(0xffe0b8, 0.62);
  sun.position.set(5, 11, -14);
  sun.target.position.set(0, 0, -1);
  scene.add(sun.target);
  sun.castShadow = currentQuality().shadows;
  sun.shadow.mapSize.set(currentQuality().shadowSize, currentQuality().shadowSize);
  world.sun = sun;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 46;
  sun.shadow.camera.left = -18; sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
  sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.035;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xb8c4d0, 0.12);
  fill.position.set(-8, 7, 10);
  scene.add(fill);

  const floor = addShadow(new THREE.Mesh(
    new THREE.PlaneGeometry(HW * 2 + 2, 32),
    world.pbrReady ? pbrFloorMat() : matStd({ map: floorTex.map, roughnessMap: floorTex.rough, roughness: 0.58, metalness: 0.03, envMapIntensity: 0.1, color: 0xc49a6a })
  ), true, false);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -2);
  scene.add(floor);

  const wallMat = world.pbrReady ? pbrWallMat() : matStd({ color: 0xc4bbb0, roughness: 0.9, metalness: 0.02, envMapIntensity: 0.1 });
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
  const tealMat = matStd({ color: 0x1b6b68, roughness: 0.55, metalness: 0.08, envMapIntensity: 0.12 });
  const woodTrim = matStd({ color: 0x8a5a32, roughness: 0.62, metalness: 0.04, envMapIntensity: 0.1 });
  for (const x of [-HW + 0.1, HW - 0.1]) {
    const wain = addShadow(new THREE.Mesh(new THREE.BoxGeometry((Z_FRONT - Z_BACK) * 0.92, 1.15, 0.05), tealMat), true, false);
    wain.position.set(x, 0.72, (Z_FRONT + Z_BACK) / 2);
    wain.rotation.y = Math.PI / 2;
    scene.add(wain);
    const rail = addShadow(new THREE.Mesh(new THREE.BoxGeometry((Z_FRONT - Z_BACK) * 0.92, 0.1, 0.07), woodTrim), true, false);
    rail.position.set(x, 1.32, (Z_FRONT + Z_BACK) / 2);
    rail.rotation.y = Math.PI / 2;
    scene.add(rail);
    const base = addShadow(new THREE.Mesh(new THREE.BoxGeometry((Z_FRONT - Z_BACK) * 0.92, 0.14, 0.08), woodTrim), true, false);
    base.position.set(x, 0.08, (Z_FRONT + Z_BACK) / 2);
    base.rotation.y = Math.PI / 2;
    scene.add(base);
  }

  buildStorefront(cityTex, signTex);
  buildCeiling();
  if (world.libs?.store) {
    dressKenneyStore();
  } else {
    buildSideShelves(metalTex, tagTex);
    buildBackCoolers();
    buildBackProduce(woodTex);
    buildCheckout(woodTex, metalTex);
  }

  // collision blocks
  addBlock(LEFT_SHELF.x - LEFT_SHELF.halfW, LEFT_SHELF.x + LEFT_SHELF.halfW, LEFT_SHELF.z0, LEFT_SHELF.z1);
  addBlock(RIGHT_SHELF.x - RIGHT_SHELF.halfW, RIGHT_SHELF.x + RIGHT_SHELF.halfW, RIGHT_SHELF.z0, RIGHT_SHELF.z1);
  addBlock(-5.5, -4.0, 2.05, 3.7);
  addBlock(4.0, 5.5, 2.05, 3.9);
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
  const backWallTop = addShadow(new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 0.4, transomH, 0.22), matStd({ color: 0xb8a890, roughness: 0.86 })), true, true);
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
    world.pbrReady ? pbrCeilMat() : matStd({ color: 0xe6e8eb, roughness: 0.92, metalness: 0.02 })
  ), true, false);
  ceil.position.set(0, CEIL_Y, (Z_FRONT + Z_BACK) / 2);
  scene.add(ceil);
  const ledMat = matStd({ color: 0xfff3d6, emissive: 0xffe0a0, emissiveIntensity: 1.55, roughness: 0.35, metalness: 0.08 });
  const hous = matStd({ color: 0x2a2e32, roughness: 0.7, metalness: 0.15 });
  const leds = instanced(new THREE.BoxGeometry(2.1, 0.04, 0.46), ledMat, 48, "leds");
  const boxes = instanced(new THREE.BoxGeometry(2.2, 0.08, 0.56), hous, 48, "ledHous");
  let li = 0;
  for (const x of [-6.0, -2.0, 2.0, 6.0]) {
    for (let z = Z_BACK + 2; z < Z_FRONT - 1.2; z += 2.8) {
      setInst(leds, li, x, CEIL_Y - 0.22, z);
      setInst(boxes, li, x, CEIL_Y - 0.16, z);
      li++;
    }
  }
  commitInst(leds, li); commitInst(boxes, li);
  leds.castShadow = false;
  boxes.castShadow = false;
  // Soft aisle lights only — no bright floor blob near the camera.
  for (const [x, z] of [[-4.5, -5], [4.5, -5], [0, -2.5]]) {
    const p = new THREE.PointLight(0xffe6c0, 0.55, 8, 2);
    p.position.set(x, 5.3, z);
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
    ctx.fillStyle = "#fff"; ctx.font = "bold 22px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, w / 2, 33);
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const spr = new THREE.Sprite(mat);
  spr.scale.set(0.52, 0.13, 1);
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
function makeVacGeo() {
  const body = new THREE.BoxGeometry(0.22, 0.28, 0.22);
  body.translate(0, -0.55, 0.06);
  const stick = new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6);
  stick.translate(0, -0.1, 0);
  const head = new THREE.BoxGeometry(0.28, 0.06, 0.16);
  head.translate(0, -0.72, 0.02);
  return mergeGeometries([body, stick, head], false);
}
function makeMachineGeo() {
  const body = new THREE.BoxGeometry(0.34, 0.32, 0.3);
  body.translate(0, 0.22, 0);
  const pad = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10);
  pad.translate(0, 0.04, 0);
  const handle = new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5);
  handle.translate(0, 0.55, -0.08);
  return mergeGeometries([body, pad, handle], false);
}
function makeMegaGeo() {
  const body = new THREE.BoxGeometry(0.5, 0.42, 0.4);
  body.translate(0, 0.28, 0);
  const pad = new THREE.CylinderGeometry(0.28, 0.28, 0.1, 10);
  pad.translate(0, 0.05, 0);
  const mast = new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6);
  mast.translate(0, 0.62, 0);
  return mergeGeometries([body, pad, mast], false);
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
    vac: instanced(makeVacGeo(), matStd({ color: 0x37474f, roughness: 0.4, metalness: 0.25 }), MAX_ROBOTS, "vac"),
    machine: instanced(makeMachineGeo(), matStd({ color: 0x1565c0, roughness: 0.4, metalness: 0.2 }), MAX_ROBOTS, "machine"),
    mega: instanced(makeMegaGeo(), matStd({ color: 0xff8f00, roughness: 0.35, metalness: 0.3, emissive: 0xff6f00, emissiveIntensity: 0.15 }), MAX_ROBOTS, "mega"),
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

  world.avatarSprites = []; world.hpSprites = [];
  for (let i = 0; i < MAX_ROBOTS; i++) {
    const name = makeNameSprite("izleyici");
    name.visible = false; world.scene.add(name); world.nameSprites[i] = name;
    const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, opacity: 0 }));
    bubble.scale.set(0.7, 0.26, 1); bubble.visible = false;
    world.scene.add(bubble); world.bubbleSprites[i] = bubble;
    const av = new THREE.Sprite(new THREE.SpriteMaterial({ map: initialsTexture("?"), transparent: true, depthWrite: false }));
    av.scale.set(0.26, 0.26, 1); av.visible = false; world.scene.add(av); world.avatarSprites[i] = av;
    const hp = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeHpTexture(HP_MAX), transparent: true, depthWrite: false }));
    hp.scale.set(0.38, 0.09, 1); hp.visible = false; world.scene.add(hp); world.hpSprites[i] = hp;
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
function inPlayBand(z) { return z >= PLAY_Z0 && z <= PLAY_Z1; }
function randomArenaPoint() {
  for (let i = 0; i < 50; i++) {
    const x = rand(-4.9, 4.9);
    const z = rand(PLAY_Z0, PLAY_Z1);
    if (walkable(x, z, 0.35)) return { x, z };
  }
  return { x: rand(-2, 2), z: rand(PLAY_Z0 + 1, PLAY_Z1 - 0.4) };
}
function randomMessPoint() {
  for (let i = 0; i < 50; i++) {
    const x = rand(-4.9, 4.9);
    const z = rand(PLAY_Z0, 1.15);
    if (walkable(x, z, 0.15)) return { x, z };
  }
  return randomArenaPoint();
}
function spawnSlotPoint(index, total) {
  const col = index % 3;
  const depths = [0.08, 0.48, 0.82, 0.28, 0.68, 0.18, 0.58, 0.9];
  const t = depths[index % depths.length];
  const x = -2.55 + col * 2.55 + rand(-0.28, 0.28);
  const z = lerp(PLAY_Z0 + 0.55, PLAY_Z1 - 0.15, t) + rand(-0.18, 0.18);
  return nearestWalkable(x, z);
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
      if ((o.x - nx) ** 2 + (o.z - nz) ** 2 < ROBOT_SEP * ROBOT_SEP) {
        const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz) || 0.001;
        const px = o.x + (dx / d) * (ROBOT_SEP + 0.05), pz = o.z + (dz / d) * (ROBOT_SEP + 0.05);
        if (walkable(px, pz, 0.28) && inPlayBand(pz)) { r.x = px; r.z = pz; return true; }
        return false;
      }
    }
    if (!inPlayBand(nz) && inPlayBand(r.z)) return false;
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
  if (r.dead) {
    r.deadT -= dt;
    r.moving = false;
    r.sitY = Math.min(0.72, (r.sitY || 0) + dt * 1.4);
    if (r.deadT <= 0) removeDead(r);
    return;
  }
  if (r.dirtCd > 0) r.dirtCd -= dt;
  if (r.team === "red" && r.mode !== "tea") {
    r.redAcc = (r.redAcc || 0) + dt;
    if (r.redAcc > 2.8) { r.redAcc = 0; if (r.moving) dropDirtNear(r); }
  }
  if (r.broomT > 0) {
    r.broomT -= dt;
    const tl = TOOL_TIERS[r.tool || 0];
    if (state.messes.length && Math.random() < 0.2) cleanAllInRadius(r.x, r.z, 2.2 * tl.radius, 10 * tl.power);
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
  if (r.danceT > 0) {
    r.danceT -= dt;
    r.moving = false;
    r.mode = "dance";
    r.hop = 0.06 + Math.abs(Math.sin(state.time * 11)) * 0.12;
    r.rot += dt * 2.4;
    if (Math.random() < 0.22) spawnParticles(r.x, 1.3, r.z, 2, 0xffd000, 0.8, 2);
    if (r.danceT <= 0) { r.mode = "wander"; r.hop = 0; const p = randomArenaPoint(); r.tx = p.x; r.tz = p.z; }
    return;
  }
  if (r.boostT > 0) r.boostT -= dt;
  const likeMul = 1 + Math.min(1.1, (r.likeStack || 0) * 0.16);
  const toolSp = (TOOL_TIERS[r.tool || 0] || TOOL_TIERS[0]).speed;
  const spd = (r.speed || 1.45) * (r.boostT > 0 ? 1.55 : 1) * likeMul * toolSp * (r.mode === "flee" || r.mode === "attack" ? 1.55 : 1);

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
  if (H.vac) H.vac.count = n;
  if (H.machine) H.machine.count = n;
  if (H.mega) H.mega.count = n;
  if (H.cup) H.cup.count = n;
  if (H.shield) H.shield.count = n;
  for (let i = 0; i < n; i++) {
    const r = state.robots[i];
    const o = r.outfit;
    const sitting = r.mode === "tea" || (r.teaT || 0) > 0;
    const dancing = r.mode === "dance" || (r.danceT || 0) > 0;
    const downed = r.dead || (r.stun > 0 && (r.hp ?? HP_MAX) < HP_MAX);
    const hasBroom = (r.broomT || 0) > 0;
    const walking = r.moving && !sitting && !dancing && !downed ? 1 : 0;
    const swing = Math.sin(r.walkPhase) * 0.95 * walking;
    const swingO = sitting ? 1.15 : (dancing ? -2.1 + Math.sin(state.time * 10) * 0.5 : -swing);
    const bob = Math.abs(Math.sin(r.walkPhase)) * 0.045 * walking + (dancing ? Math.abs(Math.sin(state.time * 11)) * 0.05 : 0);
    const yaw = r.rot || 0;
    const bodyRx = r.dead ? 1.2 : (r.stun > 0 ? 0.55 : 0);
    const x = r.x, z = r.z, y = bob + (r.hop || 0) - (r.sitY || 0) - (r.dead ? 0.15 : 0);
    const cleaning = r.cleaning > 0 || r.mode === "attack" || hasBroom;
    const mopAngle = cleaning ? -0.95 + Math.sin(state.time * (hasBroom ? 8 : 10)) * 0.4 : -0.55;
    const armR = sitting ? -0.35 : (dancing ? -2.2 + Math.sin(state.time * 10 + 1) * 0.5 : (r.mode === "attack" ? -1.25 + Math.sin(state.time * 16) * 0.5 : (cleaning ? mopAngle : swingO)));
    const yawOff = (lx, ly, lz) => {
      const ca = Math.cos(yaw), sa = Math.sin(yaw);
      return [x + lx * ca - lz * sa, y + ly, z + lx * sa + lz * ca];
    };
    const limbEnd = (lx, ly, lz, rotX, length) => yawOff(lx, ly - length * Math.cos(rotX), lz - length * Math.sin(rotX));
    const topCol = (() => { const c = new THREE.Color(o.top); if (r.team === "red") c.lerp(new THREE.Color(0xc62828), 0.4); else if (r.team === "blue") c.lerp(new THREE.Color(0x1565c0), 0.4); return c.getHex(); })();
    setInst(H.head, i, x, y + 1.48, z, 1, 1, 1, bodyRx, yaw, 0, o.skin);
    setInst(H.hair, i, x, y + 1.58, z, 1.05, 1, 1.05, bodyRx, yaw, 0, o.hair);
    setInst(H.torso, i, x, y + 1.16, z, 1, 1, 1, bodyRx, yaw, 0, topCol);
    setInst(H.pelvis, i, x, y + 0.92, z, 1, o.shorts ? 0.8 : 1, 1, bodyRx, yaw, 0, o.bottom);
    let p = yawOff(-0.21, 1.32, 0);
    const armL = dancing ? -2.1 + Math.sin(state.time * 10) * 0.5 : swing;
    setInst(H.armL, i, p[0], p[1], p[2], 1, 1, 1, armL, yaw, 0, topCol);
    p = limbEnd(-0.21, 1.32, 0, armL, 0.36);
    setInst(H.handL, i, p[0], p[1], p[2], 1, 1, 1, 0, yaw, 0, o.skin);
    p = yawOff(0.21, 1.32, 0);
    setInst(H.armR, i, p[0], p[1], p[2], 1, 1, 1, armR, yaw, 0, topCol);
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
    const hide = (mesh, col) => { if (mesh) setInst(mesh, i, 0, -10, 0, 0.001, 0.001, 0.001, 0, 0, 0, col); };
    hide(H.mop, 0xc4a36a); hide(H.broom, 0x8d6e3c); hide(H.vac, 0x37474f); hide(H.machine, 0x1565c0); hide(H.mega, 0xff8f00);
    const tier = r.tool || 0;
    const showTool = !sitting && !dancing && !r.dead;
    if (showTool) {
      if (hasBroom || tier <= 0) setInst(H.broom, i, mopP[0], mopP[1], mopP[2], hasBroom ? 1.15 : 1, hasBroom ? 1.15 : 1, hasBroom ? 1.15 : 1, armR + 0.2, yaw, 0.08, 0x8d6e3c);
      else if (tier === 1) setInst(H.mop, i, mopP[0], mopP[1], mopP[2], 1.35, 1.2, 1.35, armR + 0.15, yaw, 0.08, 0xc4a36a);
      else if (tier === 2) setInst(H.vac, i, mopP[0], mopP[1], mopP[2], 1, 1, 1, armR + 0.1, yaw, 0, 0x37474f);
      else if (tier === 3) setInst(H.machine, i, x, y, z, 1, 1, 1, 0, yaw, 0, 0x1565c0);
      else setInst(H.mega, i, x, y, z, 1, 1, 1, 0, yaw, 0, 0xff8f00);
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

    const headLift = isKing ? 0.16 : 0;
    const stag = ((i % 3) - 1) * 0.2;
    const side = (i % 2 ? 0.16 : -0.16);
    const av = world.avatarSprites[i];
    r.avatarSprite = av;
    if (av) {
      av.visible = !r.dead;
      av.position.set(x + side, 1.68 + y + headLift + stag, z);
      if (!r.avatarReady) applyAvatar(r, r.avatarUrl);
    }
    const hpS = world.hpSprites[i];
    if (hpS) {
      hpS.visible = !r.dead;
      hpS.position.set(x, 1.84 + y + headLift + stag, z);
      const hv = r.hp ?? HP_MAX;
      if (r.hpDirty || hpS.userData.hp !== hv) {
        const tex = makeHpTexture(hv);
        const prev = hpS.material.map;
        hpS.material.map = tex; hpS.material.needsUpdate = true;
        hpS.userData.hp = hv; r.hpDirty = false;
        if (prev && prev !== tex) prev.dispose();
      }
    }
    const spr = world.nameSprites[i];
    spr.visible = true;
    spr.position.set(x, 1.96 + y + headLift + stag, z);
    const want = "@" + r.name.replace(/^@/, "").slice(0, 16) + (r.team ? (r.team === "red" ? " 🔴" : " 🔵") : "");
    if (spr.userData.label !== want) {
      const neu = makeNameSprite(r.name);
      spr.material.map.dispose();
      spr.material.map = neu.material.map;
      spr.material.needsUpdate = true;
      spr.userData.label = want;
      neu.material.dispose();
    }
    const bub = world.bubbleSprites[i];
    r.bubble = bub;
    applyBubble(r);
    if (r.bubbleT > 0) {
      bub.visible = true;
      bub.position.set(x + side * 0.4, 2.14 + y + stag, z);
      bub.material.opacity = Math.min(clamp(r.bubbleAge / 0.25, 0, 1), clamp(r.bubbleT / 0.45, 0, 1));
    } else { bub.visible = false; bub.material.opacity = 0; }
  }
  for (let i = n; i < MAX_ROBOTS; i++) {
    if (world.nameSprites[i]) world.nameSprites[i].visible = false;
    if (world.bubbleSprites[i]) world.bubbleSprites[i].visible = false;
    if (world.avatarSprites && world.avatarSprites[i]) world.avatarSprites[i].visible = false;
    if (world.hpSprites && world.hpSprites[i]) world.hpSprites[i].visible = false;
  }
  for (const mesh of Object.values(H)) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  world.crowns.instanceMatrix.needsUpdate = true;
  if (world.crowns.instanceColor) world.crowns.instanceColor.needsUpdate = true;
  world.hats.instanceMatrix.needsUpdate = true;
  if (world.hats.instanceColor) world.hats.instanceColor.needsUpdate = true;
  syncRiggedHumans();
}

function syncRiggedHumans() {
  const pool = world.charPool;
  if (!pool || !pool.length) return;
  const n = state.robots.length;
  // Hide procedural body instancing when rigs are active
  const H = world.humans;
  if (H) {
    for (const key of ["head", "hair", "torso", "pelvis", "armL", "armR", "handL", "handR", "legL", "legR", "shoeL", "shoeR"]) {
      if (H[key]) H[key].count = 0;
    }
    // tools/hats/crowns are attached to bones
    for (const key of ["mop", "broom", "vac", "machine", "mega", "cup", "shield"]) {
      if (H[key]) H[key].count = 0;
    }
    if (world.crowns) world.crowns.count = 0;
    if (world.hats) world.hats.count = 0;
  }
  const king = state.kingName;
  for (let i = 0; i < pool.length; i++) {
    const slot = pool[i];
    const r = state.robots[i];
    if (!r) {
      slot.root.visible = false;
      continue;
    }
    slot.root.visible = !r.dead || (r.deadT || 0) > 0;
    slot.root.position.set(r.x, (r.hop || 0) - (r.sitY || 0) * 0.35, r.z);
    slot.root.rotation.set(r.dead ? 0 : (r.stun > 0 ? 0.08 : 0), (r.rot || 0) + CHAR_YAW_OFF, 0);
    const want = chooseCharAnim(r);
    playCharAnim(slot, want.name, { once: !!want.once });
    const tier = r.tool || 0;
    const sitting = r.mode === "tea" || (r.teaT || 0) > 0;
    const dancing = r.mode === "dance" || (r.danceT || 0) > 0;
    const showTool = !sitting && !dancing && !r.dead;
    const active = (r.broomT || 0) > 0 || tier <= 0 ? "broom" : tier === 1 ? "mop" : tier === 2 ? "vac" : tier === 3 ? "machine" : "mega";
    for (const [k, mesh] of Object.entries(slot.tools || {})) {
      if (k === "cup") mesh.visible = !!sitting;
      else mesh.visible = !!(showTool && k === active);
    }
    const isKing = king && r.name.toLowerCase() === king.toLowerCase();
    if (slot.crown) slot.crown.visible = !!isKing && !r.dead;
    if (slot.hat) {
      slot.hat.visible = !!r.hasHat && !isKing && !r.dead;
      if (slot.hat.material && r.hatColor) slot.hat.material.color.setHex(r.hatColor);
    }
    if (r._tintTeam !== r.team) {
      tintCharacter(slot.root, r.team, r.outfit);
      r._tintTeam = r.team;
    }
  }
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
  if (state.messes.length >= maxMessCap()) return null;
  const type = kind || pickMessType();
  const p = at || randomArenaPoint();
  const dirt = type === "puddle" || type === "milk" || type === "juice" ? 8 : 5;
  const mess = { type, x: p.x, z: p.z, mesh: null, dirt, maxDirt: dirt, rot: rand(0, Math.PI * 2), rz: rand(-0.35, 0.35), visualScale: messVisualScale(type) };
  if (!world.messInst || !world.messInst[type] && !world.libs?.mess) {
    const mesh = makeMessMesh(type);
    mesh.position.x = p.x; mesh.position.z = p.z;
    world.scene.add(mesh);
    mess.mesh = mesh;
  }
  state.messes.push(mess);
  state.waveItemCap = Math.max(state.waveItemCap || 0, state.messes.length);
  if (world.messInst) syncMessInstances();
  recomputeClean();
  return mess;
}
function removeMess(mess) {
  const i = state.messes.indexOf(mess);
  if (i >= 0) state.messes.splice(i, 1);
  if (mess.mesh) { world.scene.remove(mess.mesh); mess.mesh.geometry.dispose(); if (mess.mesh.material) mess.mesh.material.dispose(); mess.mesh = null; }
  if (world.messInst) syncMessInstances();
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
  const cap = maxMessCap();
  const n = Math.min(cap, 160 + state.level * 24);
  const piles = Math.max(10, Math.ceil(n / 14));
  for (let p = 0; p < piles; p++) {
    const c = randomMessPoint();
    const count = 8 + ((p * 3) % 10);
    for (let i = 0; i < count && state.messes.length < n; i++) {
      const at = { x: c.x + rand(-0.85, 0.85), z: c.z + rand(-0.85, 0.85) };
      if (!walkable(at.x, at.z, 0.15)) {
        const w = nearestWalkable(at.x, at.z);
        at.x = w.x; at.z = w.z;
      }
      spawnMess(null, at);
    }
  }
  while (state.messes.length < n) spawnMess(null, randomMessPoint());
  state.waveItemCap = Math.max(state.waveItemCap || 0, state.messes.length);
  state.waveDirt = Math.max(totalDirt() * 1.15, 40);
  if (world.messInst) syncMessInstances();
  recomputeClean();
}
function cleanMess(mess, power = 5, cleaner) {
  if (!mess) return false;
  mess.maxDirt = mess.maxDirt || mess.dirt || 5;
  mess.dirt -= power;
  spawnParticles(mess.x, 0.22, mess.z, 8, 0xc8f4ff, 1.2, 2.2);
  spawnParticles(mess.x, 0.16, mess.z, 6, 0xf5f5f0, 0.7, 2.6); // foam
  const k = clamp(mess.dirt / mess.maxDirt, 0.18, 1);
  mess.visualScale = (mess.visualScale || 1) * 0.92;
  if (mess.mesh) mess.mesh.scale.setScalar(k);
  if (world.messInst) syncMessInstances();
  spawnParticles(mess.x, 0.2, mess.z, 4, 0xe8f6ff, 1.6, 1.4); // vacuum motes
  if (cleaner && cleaner.team === "blue") addTeamScore("blue", 1);
  if (mess.dirt <= 0) {
    spawnParticles(mess.x, 0.25, mess.z, 14, 0xfff4a8, 1.6, 2.4);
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
  const v = viewerOf(key);
  let r = state.robots.find((o) => o.name.toLowerCase() === key.toLowerCase());
  if (r) {
    r.last = state.time;
    if (r.dead) {
      r.dead = false; r.deadT = 0; r.hp = HP_MAX; r.hpDirty = true;
      r.stun = 0; r.mode = "enter";
      const slot = spawnSlotPoint(state.robots.indexOf(r), state.robots.length);
      r.x = slot.x; r.z = slot.z;
      const dest = randomArenaPoint(); r.tx = dest.x; r.tz = dest.z;
    }
    if (opts.avatar) applyAvatar(r, opts.avatar);
    if (comment) showBubble(r, comment);
    return r;
  }
  if (state.robots.length >= MAX_ROBOTS) {
    r = state.robots.slice().sort((a, b) => a.last - b.last)[0];
    r.name = key; r.outfit = outfitFor(key); r.last = state.time;
    r.dead = false; r.hp = HP_MAX; r.hpDirty = true; r.danceT = 0;
    assignTeam(r, opts.team || v.team);
    r.tool = v.tool || 0; r.title = v.title || "Çırak";
    if (opts.avatar) applyAvatar(r, opts.avatar); else applyAvatar(r, null);
    if (comment) showBubble(r, comment);
    return r;
  }
  const slot = spawnSlotPoint(state.robots.length, MAX_ROBOTS);
  const enter = !opts.skipEnter;
  r = {
    name: key, x: enter ? slot.x : (opts.x ?? slot.x), z: enter ? slot.z : (opts.z ?? slot.z),
    rot: rand(0, 6), tx: 0, tz: -2, moving: true, walkPhase: rand(0, 8),
    speed: rand(1.35, 1.65), cleaning: 0, last: state.time, outfit: outfitFor(key),
    bubbleT: 0, bubbleAge: 0, bubble: null, target: null, mode: enter ? "enter" : "wander",
    idleT: 0, stun: 0, kx: 0, kz: 0, boostT: 0, hasHat: false, hatColor: 0x1565c0,
    targetR: null, attackKind: null, fleeT: 0, hop: 0,
    teaT: 0, shieldT: 0, broomT: 0, atkCd: 0, likeStack: 0, sitY: 0,
    hp: HP_MAX, hpDirty: true, dead: false, deadT: 0, danceT: 0, dirtCd: 0,
    team: "", tool: v.tool || 0, title: v.title || "Çırak", avatarUrl: opts.avatar || "",
  };
  assignTeam(r, opts.team || v.team);
  const dest = randomArenaPoint();
  r.tx = dest.x; r.tz = dest.z;
  r.mode = "wander";
  state.robots.push(r);
  applyAvatar(r, opts.avatar || null);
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
  if (!victim || victim.dead) return;
  state.camShake = kind === "boss" || kind === "store" ? 0.7 : 0.35;
  const hit = applyDamage(victim, attacker, kind || "mop");
  if (!hit) return;
  if (!victim.dead) {
    const took = stealPoints(attacker, victim, kind === "boss" ? 80 : kind === "cart" ? 45 : 22);
    knockback(victim, attacker, kind === "boss" ? 8 : kind === "cart" ? 6 : 4.2);
    showBanner(`@${attacker.name}, @${victim.name}'ye saldırdı!  (−${took})  ${victim.hp}/${HP_MAX}`, true);
    pushFeed(`<b>@${attacker.name}</b> saldırdı → @${victim.name} (−${took})`);
  }
  attacker.cleaning = 0.25;
  if (attacker.team === "red") dropDirtNear(victim);
  if (kind === "cart") {
    for (const o of state.robots) {
      if (o === attacker || o === victim || o.dead) continue;
      if (Math.hypot(o.x - attacker.x, o.z - attacker.z) < 3.2) {
        applyDamage(o, attacker, "cart");
        if (!o.dead) { knockback(o, attacker, 4); stealPoints(attacker, o, 15); }
      }
    }
  }
}

function startAttack(attacker, kind) {
  if (attacker) { attacker.danceT = 0; attacker.teaT = 0; attacker.shieldT = 0; attacker.sitY = 0; }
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
      applyDamage(o, attacker, kind);
      if (o.dead) continue;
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
  const guests = state.robots.filter((o) => o !== host && !o.dead && Math.hypot(o.x - host.x, o.z - host.z) < 3.3);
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
      healRobot(r, 2);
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
      startDisaster(r, "swan");
      break;
    case "dance":
      startDance(r);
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
      startDisaster(r, "galaxy");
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
  while (el.feed.children.length > 3) el.feed.lastChild.remove();
}
function showBanner(text, attack) {
  // During KURTAR / rulet the shared guide slot is already in use — keep text in the feed only.
  if (state.disaster.active || state.roulette.active) return;
  if (!el.eventBanner) return;
  el.eventBanner.hidden = false;
  el.eventBanner.classList.remove("wrap");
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

function avatarFrom(data) {
  return data?.avatar || data?.profilePictureUrl || data?.profileImageUrl || null;
}

function onLike(data) {
  if (state.mode === "hayri") return HayriGame.onLike(data);
  const user = data.user || data.nickname || "izleyici";
  const count = Math.max(1, Number(data.count || data.likeCount || data.likeCountChange || 1) || 1);
  const v = viewerOf(user);
  v.likes += count; v.roundLikes += count; v.score += count;
  addContrib(v, count * 0.5);
  addScore(count);
  state.totalLikes += count;
  const r = spawnRobot(user, "", { avatar: avatarFrom(data) });
  r.boostT = Math.min(12, (r.boostT || 0) + 1.2 + Math.min(count, 10) * 0.35);
  r.likeStack = Math.min(8, (r.likeStack || 0) + 1);
  const tool = TOOL_TIERS[r.tool || 0];
  const times = Math.min(4, 1 + Math.floor(count / 8));
  for (let i = 0; i < times; i++) cleanNearest(r.x, r.z, 3.2 * tool.radius, 7 * tool.power, r);
  sfx.sparkle();
  pushFeed(`<b>@${normUser(user)}</b> ${count} beğeni · hızlandı`);
  while (state.totalLikes >= LIKE_EVERY) {
    state.totalLikes -= LIKE_EVERY;
    startRoulette();
  }
  savePlayersSoon();
}
function onChat(data) {
  if (state.mode === "hayri") return HayriGame.onChat(data);
  const user = data.user || data.nickname || "izleyici";
  const comment = data.comment || data.msg || "";
  const v = viewerOf(user);
  v.comments += 1; v.roundComments += 1; v.score += 2;
  addContrib(v, 2);
  const who = normUser(user);
  const av = avatarFrom(data);
  if (isJoinCmd(comment)) {
    const r = spawnRobot(user, "Katıldım!", { avatar: av });
    sfx.join();
    showBanner(`👋 @${who} katıldı! (${r.team === "red" ? "🔴 Kırmızı" : "🔵 Mavi"})`);
    pushFeed(`<b>@${who}</b> oyuna katıldı`);
    savePlayersSoon();
    return;
  }
  const team = isTeamCmd(comment);
  if (team) {
    const r = findRobot(user);
    if (!r) { pushFeed(`<b>@${who}</b> takım — önce <b>katıl</b> yaz`); return; }
    assignTeam(r, team);
    showBubble(r, team === "red" ? "Kırmızı!" : "Mavi!");
    showBanner((team === "red" ? "🔴 " : "🔵 ") + `@${who} ${team === "red" ? "kırmızı" : "mavi"} takıma geçti`);
    savePlayersSoon();
    return;
  }
  if (isDirtyCmd(comment)) {
    const r = findRobot(user);
    if (!r || r.dead) { pushFeed(`<b>@${who}</b> kirlet — önce <b>katıl</b> yaz`); return; }
    if ((r.dirtCd || 0) > 0) { showBubble(r, "Biraz bekle…"); return; }
    r.dirtCd = 5;
    dropDirtNear(r);
    showBubble(r, "Kirlettim!");
    showBanner(`💩 @${who} etrafa kir bıraktı`);
    pushFeed(`<b>@${who}</b> kirletti`);
    return;
  }
  if (isAttackCmd(comment)) {
    const r = findRobot(user);
    if (!r || r.dead) {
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
    r.danceT = 0;
    r.teaT = 0;
    r.shieldT = 0;
    r.sitY = 0;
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
    if (/temiz|supur|sil|vakum/i.test(foldTr(comment))) { existing.mode = "clean"; cleanNearest(existing.x, existing.z, 3.5, 8, existing); }
  }
  pushFeed(`<b>@${who}</b> ${escapeHtml(comment)}`);
}
function onShare(data) {
  if (state.mode === "hayri") return HayriGame.onShare(data);
  const user = data.user || data.nickname || "izleyici";
  const v = viewerOf(user);
  v.shares += 1; v.score += 12;
  addContrib(v, 8);
  const r = spawnRobot(user, "", { avatar: avatarFrom(data) });
  r.boostT = 10;
  cleanAllInRadius(r.x, r.z, 3.5, 12);
  sfx.vacuum();
  showBanner(`🔁 @${normUser(user)} paylaştı — temizlik güçlendirici!`);
  pushFeed(`<b>@${normUser(user)}</b> paylaştı`);
}
function onFollow(data) {
  if (state.mode === "hayri") return HayriGame.onFollow(data);
  const user = data.user || data.nickname || "izleyici";
  const v = viewerOf(user);
  v.follows += 1; v.score += 8;
  addContrib(v, 6);
  const r = spawnRobot(user, "Takip ettim!", { avatar: avatarFrom(data) });
  r.hasHat = true;
  r.hatColor = pick([0x1565c0, 0xc62828, 0x2e7d32, 0x6a1b9a, 0xf9a825]);
  sfx.crown();
  showBanner(`👤 @${normUser(user)} takip etti — katıldı ve şapka kazandı!`);
  pushFeed(`<b>@${normUser(user)}</b> takip etti`);
  savePlayersSoon();
}
function onMember(data) {
  if (state.mode === "hayri") return HayriGame.onMember(data);
  const user = data.user || data.nickname || "izleyici";
  pushFeed(`<b>@${normUser(user)}</b> geldi — katıl yazarak gir`);
}
function onGift(data) {
  if (state.mode === "hayri") return HayriGame.onGift(data);
  const user = data.user || data.nickname || "izleyici";
  const diamonds = Math.max(1, Number(data.value || data.diamondCount || 1) || 1);
  const name = data.giftName || "hediye";
  const v = viewerOf(user);
  v.diamonds += diamonds; v.roundGifts += diamonds; v.score += diamonds * 2;
  addContrib(v, diamonds);
  const r = spawnRobot(user, data.comment, { avatar: avatarFrom(data) });
  addScore(20 + diamonds);
  if (state.combo.user === v.name.toLowerCase() && state.combo.t > 0) state.combo.n += 1;
  else { state.combo.user = v.name.toLowerCase(); state.combo.n = 1; }
  state.combo.t = 6;
  showCombo(state.combo.n, v.name);
  const info = resolveGift(name, diamonds, data.giftId);
  if (state.disaster.active && isRescueGift(info, diamonds)) {
    rescueDisaster(r, info);
    if (info.kind === "broom" || info.kind === "bleach" || info.kind === "corgi") applyGiftEffect(r, info, diamonds);
  } else {
    applyGiftEffect(r, info, diamonds);
  }
  updateKing();
  pushFeed(`<b>@${v.name}</b> ${info.icon || "🎁"} ${escapeHtml(info.name || name)} (${diamonds})`);
  savePlayersSoon();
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
  if (state.fpsT >= 0.5) { state.fps = state.frames / state.fpsT; state.frames = 0; state.fpsT = 0; tickAutoQuality(0.5); }
  if (world.charPool) for (const slot of world.charPool) if (slot.root.visible) slot.mixer.update(dt);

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

  for (let i = state.robots.length - 1; i >= 0; i--) {
    const r = state.robots[i];
    if (r.bubbleT > 0) { r.bubbleT -= dt; r.bubbleAge += dt; }
    if (r.hop) r.hop = Math.max(0, r.hop - dt * 1.6);
    updateAI(r, dt);
  }
  for (let i = state.robots.length - 1; i >= 0; i--) {
    if (state.robots[i].dead && (state.robots[i].deadT || 0) <= 0) removeDead(state.robots[i]);
  }
  updatePets(dt);

  if (state.combo.t > 0) state.combo.t -= dt;
  else state.combo.n = 0;

  state.round.t -= dt;
  if (state.round.t <= 30 && state.round.t > 0) startClosing();
  if (state.round.t <= 0) endRound();

  if (state.autoDemo) {
    state.demoAcc += dt;
    if (state.demoAcc > 2.2) { state.demoAcc = 0; demoTick(); }
  }

  if (state.disaster.active) {
    state.disaster.t -= dt;
    if (state.disaster.t <= 0) finishDisaster();
  }
  if (state.roulette.active) {
    state.roulette.t -= dt;
    const n = state.roulette.opts.length || 1;
    state.roulette.pick = Math.floor(state.time * 9) % n;
    if (el.rouletteItem && state.roulette.opts[state.roulette.pick]) el.rouletteItem.textContent = state.roulette.opts[state.roulette.pick].label;
    if (state.roulette.t <= 0) finishRoulette();
  }
  updateManager(dt);
  state.saveAcc += dt;
  if (state.saveAcc > 5) { state.saveAcc = 0; flushPlayers(); }

  syncProps(dt);
  syncHumans();
  syncParticles();
  updateCamera(dt);
  if (state.bannerT > 0) {
    state.bannerT -= dt;
    if (state.bannerT <= 0) {
      state.bannerT = 0;
      if (el.eventBanner) el.eventBanner.hidden = true;
    }
  }
  syncHud();
}

function endRound() {
  stopClosing();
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
  el.roundChip.textContent = (state.closing ? "Kapanış " : "Raunt ") + `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  const BOARD_PAGES = [
    { title: "👑 Top Hediye", key: "diamonds" },
    { title: "❤️ Top Beğeni", key: "likes" },
    { title: "💬 Top Yorum", key: "comments" },
    { title: "⚔️ Top Eleyen", key: "kills" },
  ];
  const bp = BOARD_PAGES[Math.floor(state.time / 5) % BOARD_PAGES.length];
  if (el.boardTitle) el.boardTitle.textContent = bp.title;
  if (el.listBoard) renderList(el.listBoard, topList(bp.key), bp.key);

  const dirtN = state.messes.length;
  const capItems = Math.max(state.waveItemCap || 0, dirtN, 1);
  if (el.dirtVal) el.dirtVal.textContent = `${dirtN} / ${capItems}`;
  if (el.dirtBar) {
    el.dirtBar.style.transform = `scaleX(${clamp(1 - dirtN / capItems, 0, 1)})`;
  }
  if (el.blueScore) el.blueScore.textContent = String(state.teamBlue | 0);
  if (el.redScore) el.redScore.textContent = String(state.teamRed | 0);
  if (el.likeProg) el.likeProg.textContent = String(state.totalLikes | 0);

  const slotBusy = !!(state.disaster.active || state.roulette.active);
  if (el.guideMain) el.guideMain.hidden = slotBusy;
  if (el.rescueHud) {
    el.rescueHud.hidden = !state.disaster.active;
    if (state.disaster.active) {
      const s = Math.max(0, Math.ceil(state.disaster.t));
      el.rescueTime.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      el.rescueBy.textContent = state.disaster.kind === "galaxy" ? `🌌 @${state.disaster.by} Galaxy gönderdi` : `🦢 @${state.disaster.by} Kuğu gönderdi`;
      if (el.eventBanner) el.eventBanner.hidden = true;
    }
  }
  if (el.roulette && state.roulette.active && el.eventBanner) el.eventBanner.hidden = true;

  const page = Math.floor(state.time / 5);
  if (el.guideMainBody && !slotBusy) el.guideMainBody.innerHTML = GUIDE_PAGES[page % GUIDE_PAGES.length];

  if (el.motivator) el.motivator.hidden = true;
}

function setStatus(text) {
  if (el.settingsStatus) {
    el.settingsStatus.textContent = text;
    el.settingsStatus.classList.toggle("on", !!(state.connected || state.autoDemo));
  }
}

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
    { giftName: "Genius", value: 50, giftId: 13523 },
    { giftName: "Finger Heart", value: 5 },
    { giftName: "Hand Hearts", value: 100 },
    { giftName: "Corgi", value: 299 },
    { giftName: "Swan", value: 699 },
    { giftName: "Money Gun", value: 500 },
  ];
  const roll = Math.random();
  if (roll < 0.12 && outGame.length) onChat({ user: pick(outGame), comment: pick(["katıl", "Katıl!", "katılıyorum"]) });
  else if (roll < 0.2 && inGame.length) onChat({ user: pick(inGame), comment: pick(chats) });
  else if (roll < 0.28 && inGame.length) onChat({ user: pick(inGame), comment: pick(["saldır", "saldir"]) });
  else if (roll < 0.34 && inGame.length) onChat({ user: pick(inGame), comment: "kirlet" });
  else if (roll < 0.4 && inGame.length) onChat({ user: pick(inGame), comment: pick(["mavi", "kırmızı"]) });
  else if (roll < 0.55 && inGame.length) onLike({ user: pick(inGame), count: 3 + (Math.random() * 14) | 0 });
  else if (roll < 0.62 && inGame.length) onShare({ user: pick(inGame) });
  else if (roll < 0.68 && inGame.length) onFollow({ user: pick(outGame.length ? outGame : inGame) });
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
  requestAnimationFrame(loop);
  if (!world.clock) return;
  const dt = Math.min(0.05, world.clock.getDelta());
  try {
    if (state.mode === "hayri") {
      state.frames = (state.frames || 0) + 1;
      state.fpsT = (state.fpsT || 0) + dt;
      if (state.fpsT >= 0.5) {
        state.fps = state.frames / state.fpsT;
        state.frames = 0;
        state.fpsT = 0;
        tickAutoQuality(0.5);
      }
      HayriGame.update(dt);
    } else if (world.scene && world.camera) {
      update(dt);
      if (world.composer && currentQuality().bloom) world.composer.render();
      else world.renderer.render(world.scene, world.camera);
    }
  } catch (err) {
    console.warn("[loop]", err);
  }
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
  else if (state.autoDemo) setStatus("Demo açık");
  else setStatus("Bağlı değil");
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
    if (raw) {
      const s = JSON.parse(raw);
      if (s.platform) el.platform.value = s.platform;
      if (s.handle) el.handle.value = s.handle;
      if (s.quality && QUALITY_PRESETS[s.quality]) state.quality = s.quality;
      const sel = document.getElementById("quality");
      if (sel) sel.value = state.quality;
      if (s.oyun === "hayri" || s.oyun === "market") state.mode = s.oyun;
      // autoDemo is never restored — demo starts only via Demoya Başla
    }
  } catch {}
  try {
    const q = new URLSearchParams(location.search).get("oyun") || new URLSearchParams(location.search).get("mode");
    if (q && /hayri|pittik|pittik/i.test(q)) state.mode = "hayri";
    else if (q && /market|zeyd/i.test(q)) state.mode = "market";
  } catch {}
  const modeSel = document.getElementById("gameMode");
  if (modeSel) modeSel.value = state.mode === "hayri" ? "hayri" : "market";
}
function saveFields() {
  try {
    localStorage.setItem("mt-settings", JSON.stringify({
      platform: el.platform.value,
      handle: el.handle.value,
      quality: state.quality,
      oyun: state.mode,
    }));
  } catch {}
}

/* -------------------- fullscreen -------------------- */
function installWebManifest() {
  if (document.querySelector('link[rel="manifest"]')) return;
  const manifest = {
    name: "Zeyd Süper Market",
    short_name: "Zeyd Market",
    display: "fullscreen",
    orientation: "portrait",
    start_url: ".",
    background_color: "#1a1612",
    theme_color: "#1a1612",
    icons: [{ src: "favicon.svg", sizes: "any", type: "image/svg+xml" }],
  };
  const link = document.createElement("link");
  link.rel = "manifest";
  link.href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: "application/manifest+json" }));
  document.head.appendChild(link);
}
function isStandaloneApp() {
  return window.navigator.standalone === true
    || (window.matchMedia && (matchMedia("(display-mode: fullscreen)").matches || matchMedia("(display-mode: standalone)").matches));
}
function fullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement || null;
}
function canRequestFullscreen() {
  const n = document.documentElement;
  return typeof (n.requestFullscreen || n.webkitRequestFullscreen || n.webkitRequestFullScreen) === "function";
}
function isIOSFamily() {
  const ua = navigator.userAgent || "";
  return /iP(hone|od|ad)/.test(ua) || (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);
}
function lockPortraitSilent() {
  try {
    const p = screen.orientation?.lock?.("portrait");
    if (p && typeof p.catch === "function") p.catch(() => {});
  } catch {}
}
function requestFullscreenSafe() {
  const n = document.documentElement;
  const fn = n.requestFullscreen || n.webkitRequestFullscreen || n.webkitRequestFullScreen;
  if (!fn) return Promise.reject(new Error("no-fs"));
  try {
    return Promise.resolve(fn.call(n, { navigationUI: "hide" })).then(() => { lockPortraitSilent(); });
  } catch (err) {
    return Promise.reject(err);
  }
}
function exitFullscreenSafe() {
  const fn = document.exitFullscreen || document.webkitExitFullscreen || document.webkitCancelFullScreen;
  if (!fn) return Promise.resolve();
  try { return Promise.resolve(fn.call(document)); } catch { return Promise.resolve(); }
}
function showIosFullscreenHint() {
  showBanner("iPhone'da Paylaş > Ana Ekrana Ekle ile tam ekran aç");
  if (el.eventBanner) el.eventBanner.classList.add("wrap");
  try { window.scrollTo(0, 1); } catch {}
}
let fsHideTimer = 0;
function syncFsButtons() {
  const on = !!fullscreenElement() || isStandaloneApp();
  const inElFs = !!fullscreenElement();
  const label = inElFs ? "✕ Çık" : "⛶ Tam Ekran";
  if (el.fsBtn) {
    el.fsBtn.textContent = label;
    el.fsBtn.setAttribute("aria-label", inElFs ? "Tam ekrandan çık" : "Tam ekran");
    el.fsBtn.classList.toggle("on", inElFs);
    if (!inElFs) el.fsBtn.classList.remove("dim-hide");
  }
  if (el.fsSettingsBtn) el.fsSettingsBtn.textContent = inElFs ? "✕ Tam Ekrandan Çık" : "⛶ Tam Ekran";
  document.documentElement.classList.toggle("is-fs", inElFs);
  if (inElFs) bumpFsIdle();
  else clearTimeout(fsHideTimer);
}
function bumpFsIdle() {
  if (!fullscreenElement() || !el.fsBtn) return;
  el.fsBtn.classList.remove("dim-hide");
  clearTimeout(fsHideTimer);
  fsHideTimer = setTimeout(() => {
    if (fullscreenElement() && el.fsBtn) el.fsBtn.classList.add("dim-hide");
  }, 5000);
}
function toggleFullscreen() {
  if (fullscreenElement()) return exitFullscreenSafe();
  if (isStandaloneApp() && !canRequestFullscreen()) {
    lockPortraitSilent();
    showSettingsMsg("Zaten tam ekran.", true);
    return Promise.resolve();
  }
  if (!canRequestFullscreen() || (isIOSFamily() && !document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen)) {
    showIosFullscreenHint();
    return Promise.resolve();
  }
  return requestFullscreenSafe().catch(() => {
    if (isIOSFamily()) showIosFullscreenHint();
    else showBanner("Tam ekran bu tarayıcıda açılamadı");
  });
}
function bindFullscreen() {
  installWebManifest();
  const go = (e) => { e?.preventDefault?.(); e?.stopPropagation?.(); sfx.click(); toggleFullscreen(); };
  if (el.fsBtn) el.fsBtn.addEventListener("click", go);
  if (el.fsSettingsBtn) el.fsSettingsBtn.addEventListener("click", go);
  document.addEventListener("fullscreenchange", () => { syncFsButtons(); window.dispatchEvent(new Event("resize")); });
  document.addEventListener("webkitfullscreenchange", () => { syncFsButtons(); window.dispatchEvent(new Event("resize")); });
  const bump = () => bumpFsIdle();
  window.addEventListener("pointerdown", (e) => {
    if (!fullscreenElement()) return;
    if (el.fsBtn?.classList.contains("dim-hide")) {
      bumpFsIdle();
      if (e.target === el.fsBtn) return;
    } else bump();
  }, { passive: true });
  window.addEventListener("touchstart", bump, { passive: true });
  window.addEventListener("keydown", bump);
  syncFsButtons();
}


function refreshSpellSettings() {
  const wrap = document.getElementById("hpSpellSoundsWrap");
  const box = document.getElementById("hpSpellSounds");
  if (wrap) wrap.hidden = state.mode !== "hayri";
  if (state.mode === "hayri" && box && HayriGame.renderSpellSettings) {
    HayriGame.renderSpellSettings(box);
  }
}

async function setGameMode(mode, { persist = true } = {}) {
  if (mode !== "hayri") mode = "market";
  const modeSel = document.getElementById("gameMode");
  if (modeSel) modeSel.value = mode;
  state.mode = mode;
  if (persist) saveFields();
  const hayriHud = document.getElementById("hayriHud");
  const marketHud = document.getElementById("marketHud");
  if (mode === "hayri") {
    setLoader("Avlu yükleniyor…");
    if (hayriHud) hayriHud.hidden = false;
    const r = createSharedRenderer();
    await HayriGame.init({
      getQuality() {
        const q = currentQuality();
        return { ...q, exposure: 0.82, bloom: q.id !== "dusuk" };
      },
      sfx,
      resolveGift,
    });
    await HayriGame.ensure(r);
    HayriGame.start();
    if (marketHud) marketHud.hidden = true;
    setLoader("Hazır", true);
    renderGiftMap();
    refreshSpellSettings();
    onResize();
  } else {
    HayriGame.stop();
    if (hayriHud) hayriHud.hidden = true;
    if (marketHud) marketHud.hidden = false;
    document.body.classList.add("mode-market");
    if (!state.marketReady) {
      setLoader("Modeller yükleniyor…");
      try { await loadGameAssets(); } catch (e) { console.warn(e); }
      setLoader("Mağaza kuruluyor…");
      initThree();
      startWave();
      setLoader("Hazır", true);
    } else {
      applyQuality(state.quality, { persist: false });
      onResize();
    }
    renderGiftMap();
    refreshSpellSettings();
  }
}

function bindUi() {
  bindFullscreen();
  const hpSet = document.getElementById("hpSettingsBtn");
  if (hpSet) hpSet.addEventListener("click", () => { el.settings.hidden = false; renderGiftMap(); refreshSpellSettings(); sfx.click(); });
  const hpFs = document.getElementById("hpFsBtn");
  if (hpFs) hpFs.addEventListener("click", () => { sfx.click(); toggleFullscreen(); });

  el.settingsBtn.addEventListener("click", () => { el.settings.hidden = false; renderGiftMap(); refreshSpellSettings(); sfx.click(); });
  el.closeSettings.addEventListener("click", () => { readGiftMapFromDom(); el.settings.hidden = true; });
  el.connectBtn.addEventListener("click", () => {
    saveFields();
    socket.emit("connect-platform", { platform: el.platform.value, handle: el.handle.value });
    showSettingsMsg("Bağlanılıyor…", true); sfx.click();
  });
  el.disconnectBtn.addEventListener("click", () => { socket.emit("disconnect-platform"); showSettingsMsg("Bağlantı kesildi.", true); });
  if (el.demoStartBtn) el.demoStartBtn.addEventListener("click", () => { startDemo(); sfx.click(); });
  if (el.demoStopBtn) el.demoStopBtn.addEventListener("click", () => { stopDemo(); sfx.click(); });
  const qualitySel = document.getElementById("quality");
  if (qualitySel) {
    qualitySel.value = state.quality || "orta";
    qualitySel.addEventListener("change", () => {
      state.autoQuality = false;
      applyQuality(qualitySel.value, { persist: true, reason: "user" });
      saveFields();
      sfx.click();
    });
  }
  const modeSel = document.getElementById("gameMode");
  if (modeSel) {
    modeSel.value = state.mode === "hayri" ? "hayri" : "market";
    modeSel.addEventListener("change", () => {
      sfx.click();
      setGameMode(modeSel.value, { persist: true });
    });
  }
  const mapBox = document.getElementById("giftMap");
  if (mapBox) {
    mapBox.addEventListener("change", () => readGiftMapFromDom());
    mapBox.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-map-test]");
      if (!btn) return;
      readGiftMapFromDom();
      const kind = btn.getAttribute("data-map-test");
      const row = state.giftMap.find((x) => x.kind === kind) || {};
      onGift({ user: "zeyd", giftName: row.name || kind, value: row.diamonds || 1, giftId: kind === "dance" ? 13523 : undefined });
      showSettingsMsg("Efekt denendi.", true);
    });
  }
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
      else if (kind === "genius") onGift({ user: "zeyd", giftName: "Genius", value: 50, giftId: 13523 });
      else if (kind === "corgi") onGift({ user: "can", giftName: "Corgi", value: 299 });
      else if (kind === "kugu") onGift({ user: "ayşe", giftName: "Swan", value: 699, giftId: 5897 });
      else if (kind === "galaxy") onGift({ user: "mert", giftName: "Galaxy", value: 1000 });
      else if (kind === "katil") onChat({ user: pick(["nisa", "emre", "lara"]), comment: state.mode === "hayri" ? "hayri" : "katıl" });
      else if (kind === "hayri") onChat({ user: pick(["zeyd", "nisa", "lara"]), comment: "hayri" });
      else if (kind === "voldis") onChat({ user: pick(["elif", "mert", "can"]), comment: "voldiş" });
      else if (kind === "saldir") onChat({ user: "zeyd", comment: "saldır" });
      else if (kind === "kirlet") onChat({ user: "elif", comment: "kirlet" });
      else if (kind === "mavi") onChat({ user: "zeyd", comment: "mavi" });
      else if (kind === "kirmizi") onChat({ user: "elif", comment: "kırmızı" });
      else if (kind === "like") onLike({ user: "elif", count: 12, likeCount: 12 });
      else if (kind === "follow") onFollow({ user: pick(["nisa", "emre"]) });
      else if (kind === "share") onShare({ user: "can" });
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

async function boot() {
  setLoader("Yükleniyor…");
  loadFields();
  bindUi();
  loadGiftMap();
  if (state.mode === "hayri") {
    await setGameMode("hayri", { persist: false });
  } else {
    setLoader("Modeller yükleniyor…");
    try { await loadGameAssets(); } catch (e) { console.warn(e); }
    setLoader("Mağaza kuruluyor…");
    initThree();
    startWave();
    document.body.classList.add("mode-market");
  }
  loadPlayers();
  setStatus("Bağlı değil");
  setLoader("Hazır", true);
  if (!world.clock) createSharedRenderer();
  world.clock.getDelta();
  requestAnimationFrame(loop);
}
boot();

window.MarketGame = {
  state, world, STORE, spawnRobot, spawnMess, onLike, onChat, onGift, onShare, onFollow,
  startAttack, performHit, showBubble, sfx, resolveGift, startTeaBreak, floodFloor, foldTr,
  startDemo, stopDemo, startDisaster, startDance, applyDamage, startRoulette,
  toggleFullscreen, fullscreenElement, applyQuality, setGameMode, HayriGame,
};

