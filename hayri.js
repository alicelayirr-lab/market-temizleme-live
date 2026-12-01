/* Hayri Pıttık — 1.9.0  (parody duel, no third-party franchise assets) */
import * as THREE from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const ROUND_SEC = 180;
const MAX_SUP = 24;
const WIN_AT = 0.9;
const HAYRI = "hayri";
const VOLDIS = "voldis";
const HERO_X = 3.35;

function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function foldTr(s) {
  return String(s || "").toLowerCase()
    .replace(/ı/g, "i").replace(/İ/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u")
    .replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function normUser(n) { return String(n || "izleyici").replace(/^@/, "").trim() || "izleyici"; }
function escapeHtml(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const GUIDE = [
  `<div class="row-g"><span class="ic">💬</span><span><b>hayri</b> / <b>voldiş</b> yaz = takıma katıl</span></div>`,
  `<div class="row-g"><span class="ic">💬</span><span><b>saldır</b> = küçük büyü at</span></div>`,
  `<div class="row-g"><span class="ic">❤️</span><span><b>Beğeni</b> = kendi takımını iter</span></div>`,
  `<div class="row-g"><span class="ic">🎁</span><span>İlk beğeni/hediye küçük takıma yazar</span></div>`,
  `<div class="row-g"><span class="ic">🌹</span><span><b>Rose</b> = hafif itiş</span></div>`,
  `<div class="row-g"><span class="ic">💛</span><span><b>Finger Heart</b> = kalkan açar</span></div>`,
  `<div class="row-g"><span class="ic">💐</span><span><b>Buket</b> = güçlü itiş</span></div>`,
  `<div class="row-g"><span class="ic">🍩</span><span><b>Donat</b> = rakibi kör eder</span></div>`,
  `<div class="row-g"><span class="ic">🍵</span><span><b>Çay</b> = dayanıklılık verir</span></div>`,
  `<div class="row-g"><span class="ic">🧠</span><span><b>Genius</b> = takım dansı</span></div>`,
  `<div class="row-g"><span class="ic">🐉</span><span><b>100+</b> = yaratık çağırır</span></div>`,
  `<div class="row-g"><span class="ic">🐕</span><span><b>Corgi</b> = ışık ruhu hücumu</span></div>`,
  `<div class="row-g"><span class="ic">☄️</span><span><b>Money Gun</b> = meteor yağmuru</span></div>`,
  `<div class="row-g"><span class="ic">🦢</span><span><b>Kuğu</b> = Dev Dalga</span></div>`,
  `<div class="row-g"><span class="ic">🌌</span><span><b>Galaxy</b> = nihai büyü</span></div>`,
  `<div class="row-g"><span class="ic">💎</span><span><b>5000+</b> yakın zafer · <b>Lion</b> anında raunt</span></div>`,
];

const HAYRI_EFFECT_LABELS = {
  spray: "Hafif itiş (Rose)",
  heal: "Kalkan (Finger Heart)",
  broom: "Ekspelliyarmus (Buket)",
  bleach: "Körlük (Donat)",
  tea: "Dayanıklılık (Çay)",
  dance: "Dans (Genius)",
  "attack-mop": "Yaratık çağır (100+)",
  corgi: "Işık ruhu (Corgi)",
  "attack-cart": "Meteor yağmuru (Money Gun)",
  "swan-mess": "Dev Dalga (Kuğu)",
  "attack-boss": "Nihai büyü (Galaxy)",
  "attack-store": "Yakın zafer (5000+)",
  chaos: "Anında raunt (Lion)",
  perfume: "Hafif itiş",
  rescue: "Işık ruhu",
};

const _st = {
  ready: false,
  active: false,
  loading: null,
  t: 0,
  roundT: ROUND_SEC,
  roundN: 1,
  wins: { hayri: 0, voldis: 0 },
  clash: 0,
  vel: 0,
  power: { hayri: 0, voldis: 0 },
  shieldT: { hayri: 0, voldis: 0 },
  blindT: { hayri: 0, voldis: 0 },
  danceT: 0,
  ko: null, // { team, mvp, t }
  shake: 0,
  slow: 1,
  flash: 0,
  autoDemo: false,
  demoT: 0,
  guideI: 0,
  guideT: 0,
  humStarted: false,
  supporters: [], // { name, team, slot, power, lastAtk, avatar }
  viewers: new Map(),
};

const _w = {
  renderer: null,
  scene: null,
  camera: null,
  composer: null,
  bloom: null,
  clock: null,
  env: null,
  tex: {},
  heroes: { hayri: null, voldis: null },
  wands: { hayri: null, voldis: null },
  beams: { hayri: null, voldis: null },
  clashOrb: null,
  clashLight: null,
  sparks: null,
  sparkCount: 0,
  supporters: { hayri: null, voldis: null },
  labels: [],
  fx: [],
  floats: [],
  mountains: null,
  camBase: new THREE.Vector3(0.0, 4.7, 19.6),
  camTarget: new THREE.Vector3(0.0, 2.4, -1.4),
  tmpP: new THREE.Vector3(),
  tmpQ: new THREE.Quaternion(),
  tmpS: new THREE.Vector3(),
  tmpE: new THREE.Euler(),
  tmpM: new THREE.Matrix4(),
  tmpC: new THREE.Color(),
};

let _hooks = { getQuality: () => ({ id: "orta", pr: 1.5, shadows: true, bloom: true, hdri: true, exposure: 0.78 }), sfx: null, resolveGift: null };

function matStd(p) { return new THREE.MeshStandardMaterial(p); }
function addShadow(m, rec = true, cast = true) { m.receiveShadow = rec; m.castShadow = cast; return m; }

function texRepeat(tex, x, y, space) {
  if (!tex) return tex;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(x, y);
  tex.anisotropy = 4;
  if (space) tex.colorSpace = space;
  return tex;
}

async function loadTex(url, space) {
  return new Promise((res) => {
    const l = new THREE.TextureLoader();
    l.load(url, (t) => { if (space) t.colorSpace = space; res(t); }, undefined, () => res(null));
  });
}

async function loadHdr(url, renderer) {
  return new Promise((res) => {
    new RGBELoader().load(url, (tex) => {
      const pm = new THREE.PMREMGenerator(renderer);
      const env = pm.fromEquirectangular(tex).texture;
      tex.dispose(); pm.dispose();
      res(env);
    }, undefined, () => res(null));
  });
}

/* -------------------- stylized heroes -------------------- */
function makeLimb(mat, w, h, d, seg = 6) {
  return addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(w, h, seg, seg * 2), mat));
}


function findBone(root, hint) {
  let found = null;
  const h = String(hint || "").toLowerCase().replace(/[._/]/g, "");
  root.traverse((o) => {
    if (found || !o.isBone) return;
    const n = String(o.name || "").toLowerCase().replace(/[._/]/g, "");
    if (n.endsWith(h) || n.includes(h)) found = o;
  });
  return found;
}

function cloneChar(kind) {
  const gltf = _w.charLib;
  if (!gltf) return null;
  let arm = null;
  const want = String(kind) + "/CharacterArmature";
  const want2 = String(kind) + "CharacterArmature";
  gltf.scene.traverse((o) => {
    if (arm) return;
    const n = String(o.name || "");
    if (n === want || n.replace(/\//g, "") === want2 || (n.includes(kind) && /armature/i.test(n))) arm = o;
  });
  if (!arm) return null;
  const root = SkeletonUtils.clone(arm);
  root.traverse((o) => {
    if (!o.isMesh) return;
    addShadow(o, true, true);
    if (o.material) {
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const mat of mats) {
        if (!mat) continue;
        mat.envMapIntensity = 0.28;
        if (mat.metalness != null) mat.metalness = Math.min(Number(mat.metalness) || 0, 0.08);
      }
    }
  });
  return root;
}

function findClip(kind, names, clips) {
  clips = clips || _w.charLib?.animations || [];
  const list = Array.isArray(names) ? names : [names];
  for (const name of list) {
    const hit = clips.find((a) => a.name === name)
      || clips.find((a) => a.name === kind + "/" + name)
      || clips.find((a) => a.name.endsWith("/" + name))
      || clips.find((a) => a.name.includes(name));
    if (hit) return hit;
  }
  return null;
}

function makeAnimator(root, kind, clips) {
  const mixer = new THREE.AnimationMixer(root);
  const actions = {};
  const map = { idle: ["Idle"], punch: ["Punch"], hit: ["RecieveHit", "ReceiveHit"], death: ["Death"], victory: ["Victory"] };
  for (const [key, names] of Object.entries(map)) {
    const clip = findClip(kind, names, clips);
    if (!clip) continue;
    const act = mixer.clipAction(clip);
    act.enabled = true;
    act.setEffectiveWeight(0);
    if (key === "idle") {
      act.setLoop(THREE.LoopRepeat, Infinity);
      act.play();
      act.setEffectiveWeight(1);
    } else {
      act.setLoop(THREE.LoopOnce, 1);
      act.clampWhenFinished = true;
    }
    actions[key] = act;
  }
  const ctl = {
    mixer, actions, current: "idle", kind,
    play(name, fade = 0.12) {
      const next = actions[name];
      if (!next) return;
      const cur = actions[this.current];
      if (this.current === name && next.isRunning() && name !== "idle") {
        next.reset().play();
        return;
      }
      if (name === "idle") {
        next.reset().play();
        next.setEffectiveWeight(1);
        if (cur && cur !== next) cur.fadeOut(fade);
        this.current = "idle";
        return;
      }
      next.reset();
      next.setEffectiveWeight(1);
      next.fadeIn(fade * 0.5);
      next.play();
      if (cur && cur !== next) cur.crossFadeTo(next, fade, false);
      this.current = name;
      const dur = (next.getClip()?.duration || 0.6);
      clearTimeout(this._back);
      this._back = setTimeout(() => {
        if (this.current === name && name !== "death" && name !== "victory") this.play("idle", 0.2);
      }, Math.max(200, dur * 1000 * 0.92));
    },
    update(dt) { try { mixer.update(dt); } catch {} },
  };
  mixer.addEventListener("finished", (e) => {
    const nm = Object.keys(actions).find((k) => actions[k] === e.action);
    if (nm && nm !== "idle" && nm !== "death" && nm !== "victory") ctl.play("idle", 0.18);
  });
  return ctl;
}

function playHero(team, anim, fade) {
  const h = _w.heroes[team];
  const body = h?.userData?.body || h;
  body?.userData?.anim?.play(anim, fade);
}

function tintByName(root, rules) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const mat of mats) {
      if (!mat) continue;
      const nm = String(mat.name || o.name || "").toLowerCase();
      for (const [key, val] of rules) {
        if (!nm.includes(key)) continue;
        if (val === "hide") { o.visible = false; }
        else if (mat.color) mat.color.set(val);
      }
    }
  });
}

function applyCastPose(root, kind, t = 0.18) {
  const clips = _w.charLib?.animations || [];
  const clip = clips.find((a) => a.name === kind + "/Punch") || clips.find((a) => a.name.endsWith("/Punch"));
  if (!clip) return;
  const mixer = new THREE.AnimationMixer(root);
  const act = mixer.clipAction(clip);
  act.play();
  mixer.update(t);
  act.paused = true;
  root.updateMatrixWorld(true);
  root.userData.mixer = mixer;
}

function pickForwardFist(root) {
  const l = findBone(root, "fistl");
  const r = findBone(root, "fistr");
  if (!l) return r;
  if (!r) return l;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  l.getWorldPosition(a); r.getWorldPosition(b);
  // prefer the higher, more forward fist
  const score = (p) => p.z * 2 + p.y;
  return score(a) >= score(b) ? l : r;
}

function attachWand(fist, color) {
  const wand = makeWand(color);
  wand.position.set(0, 0.06, 0.02);
  wand.rotation.set(-1.15, 0, 0);
  wand.scale.setScalar(1.35);
  (fist || new THREE.Group()).add(wand);
  return wand;
}

function addHayriDress(root) {
  const head = findBone(root, "head");
  const neck = findBone(root, "neck");
  const parent = head || neck || root;
  const acc = new THREE.Group();
  // chunky rectangular glasses (not round)
  const frame = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.28, metalness: 0.72 });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x87a8c8, transparent: true, opacity: 0.28, roughness: 0.06, metalness: 0.15, transmission: 0.35, thickness: 0.02 });
  for (const sx of [-0.09, 0.09]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.028), frame);
    rim.position.set(sx, 0.08, 0.20); acc.add(rim);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.01), lensMat);
    hole.position.set(sx, 0.08, 0.216); acc.add(hole);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, 0.02), frame);
  bridge.position.set(0, 0.09, 0.20); acc.add(bridge);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.018, 0.018), frame);
    arm.position.set(sx * 0.18, 0.085, 0.12); arm.rotation.y = -sx * 0.45; acc.add(arm);
  }
  acc.position.set(0.02, 0.1, 0.02);
  parent.add(acc);

  // red-white striped scarf (not red-gold)
  const scarfTex = document.createElement("canvas");
  scarfTex.width = 64; scarfTex.height = 16;
  const sctx = scarfTex.getContext("2d");
  for (let i = 0; i < 8; i++) {
    sctx.fillStyle = i % 2 ? "#f2ece4" : "#b41e24";
    sctx.fillRect(i * 8, 0, 8, 16);
  }
  const sMap = new THREE.CanvasTexture(scarfTex);
  sMap.wrapS = sMap.wrapT = THREE.RepeatWrapping;
  sMap.repeat.set(3, 1);
  sMap.colorSpace = THREE.SRGBColorSpace;
  const scarfMat = matStd({ map: sMap, roughness: 0.62, metalness: 0.04 });
  const scarfHost = neck || parent;
  const scarfM = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 8, 16, Math.PI * 1.6), scarfMat));
  scarfM.rotation.x = Math.PI / 2; scarfM.position.set(0.02, 0.02, 0.04);
  scarfHost.add(scarfM);
  const tail = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.05), scarfMat));
  tail.position.set(0.18, -0.28, 0.12); tail.rotation.z = -0.35;
  scarfHost.add(tail);
  root.userData.scarfTail = tail;
  // teal robe trim on a short cape (distinct from gold house trim)
  const robe = matStd({ color: 0x15222a, roughness: 0.7, metalness: 0.05 });
  const trim = matStd({ color: 0x1f6b66, roughness: 0.5, metalness: 0.08 });
  const cape = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.15, 10, 1, true), robe));
  cape.position.set(0, 0.85, -0.12); cape.rotation.x = 0.18;
  root.add(cape);
  const collar = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 16), trim));
  collar.rotation.x = Math.PI / 2;
  const torso = findBone(root, "torso") || findBone(root, "neck") || root;
  if (torso.isBone) { collar.position.set(0, 0.38, 0.02); torso.add(collar); }
  else { collar.position.set(0, 1.5, 0); root.add(collar); }
  root.userData.cape = cape;
}

function addVoldisDress(root) {
  const head = findBone(root, "head");
  const robe = matStd({ color: 0x0d0e12, roughness: 0.62, metalness: 0.08 });
  const lining = matStd({ color: 0x1a0c0c, roughness: 0.7 });
  const skin = matStd({ color: 0xc9c3b4, roughness: 0.72, metalness: 0.02 });
  // long robe skirt in character space (hips)
  const skirt = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.85, 16), robe));
  skirt.position.set(0, 0.92, 0.05); root.add(skirt);
  const panels = [];
  for (const [x, z, ry] of [[-0.32, -0.18, 0.25], [0.34, -0.22, -0.3], [0.04, -0.36, 0.05]]) {
    const pan = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.25, 0.045), robe));
    pan.position.set(x, 0.7, z); pan.rotation.y = ry; pan.rotation.x = 0.12;
    root.add(pan); panels.push(pan);
  }
  root.userData.robePanels = panels;
  const collar = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 16), lining));
  collar.rotation.x = Math.PI / 2;
  const torso = findBone(root, "torso") || findBone(root, "neck") || root;
  if (torso.isBone) { collar.position.set(0, 0.42, 0.02); torso.add(collar); }
  else { collar.position.set(0, 1.52, 0); root.add(collar); }

  if (head) {
    const hood = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), robe));
    hood.position.set(0.02, 0.16, -0.04); hood.rotation.x = 0.4; head.add(hood);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2211 });
    for (const sx of [-0.06, 0.06]) {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), matStd({ color: 0x3a302c, roughness: 0.7 }));
      socket.position.set(sx, 0.1, 0.15); socket.scale.set(1, 0.7, 0.55); head.add(socket);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeMat);
      eye.position.set(sx, 0.1, 0.175); head.add(eye);
    }
  }
}

function addHayriUserDress(root) {
  // Model already has the parody robe / red-white trim. Hide stock round glasses
  // and add chunky rectangular frames so the face is clearly not a film likeness.
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some((m) => /glass/i.test(String(m?.name || o.name || "")))) o.visible = false;
    for (const mat of mats) {
      if (!mat) continue;
      mat.envMapIntensity = 0.28;
      if (mat.metalness != null) mat.metalness = Math.min(Number(mat.metalness) || 0, 0.12);
    }
  });
  const head = findBone(root, "head") || findBone(root, "neck") || root;
  const acc = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.28, metalness: 0.72 });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x87a8c8, transparent: true, opacity: 0.28, roughness: 0.06, metalness: 0.15, transmission: 0.35, thickness: 0.02 });
  for (const sx of [-0.09, 0.09]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.028), frame);
    rim.position.set(sx, 0.08, 0.20); acc.add(rim);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.01), lensMat);
    hole.position.set(sx, 0.08, 0.216); acc.add(hole);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, 0.02), frame);
  bridge.position.set(0, 0.09, 0.20); acc.add(bridge);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.018, 0.018), frame);
    arm.position.set(sx * 0.18, 0.085, 0.12); arm.rotation.y = -sx * 0.45; acc.add(arm);
  }
  acc.position.set(0.02, 0.08, 0.02);
  head.add(acc);
}

function buildHayriFromUser() {
  const gltf = _w.hayriLib;
  if (!gltf) return null;
  let arm = null;
  gltf.scene.traverse((o) => {
    if (arm) return;
    const n = String(o.name || "");
    if (/armature/i.test(n)) arm = o;
  });
  if (!arm) arm = gltf.scene;
  const body = SkeletonUtils.clone(arm);
  body.traverse((o) => {
    if (!o.isMesh) return;
    addShadow(o, true, true);
    if (o.material) {
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    }
  });
  addHayriUserDress(body);
  body.userData.anim = makeAnimator(body, "Casual_Male", gltf.animations);
  if (!body.userData.anim?.actions?.idle) {
    console.warn("[hayri] user hero loaded but clips missing, falling back");
    return null;
  }
  const fist = pickForwardFist(body);
  const wand = attachWand(fist, 0xff3a2a);
  const g = new THREE.Group();
  g.add(body);
  g.scale.setScalar(1.14);
  g.userData.body = body;
  g.userData.anim = body.userData.anim;
  g.userData.fromUserMesh = true;
  _w.wands.hayri = wand;
  return g;
}

function buildHayriFromLib() {

  const body = cloneChar("Casual_Male");
  if (!body) return null;
  tintByName(body, [
    ["hair", 0x7a3a1c],
    ["shirt", 0x2a1c14],
    ["pants", 0x1e2228],
    ["belt", 0x3a2a1c],
    ["face", 0xf6e2c8],
    ["skin", 0xe8c4a0],
  ]);
  body.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const mat of (Array.isArray(o.material) ? o.material : [o.material])) {
      const nm = String(mat.name || "").toLowerCase();
      if (nm.includes("skin") || nm.includes("face")) {
        mat.emissive = new THREE.Color(0x3a2214);
        mat.emissiveIntensity = 0.18;
      }
    }
  });
  addHayriDress(body);
  body.userData.anim = makeAnimator(body, "Casual_Male");
  const fist = pickForwardFist(body);
  const wand = attachWand(fist, 0xff3a2a);
  const g = new THREE.Group();
  g.add(body);
  g.scale.setScalar(1.14);
  g.userData.scarfTail = body.userData.scarfTail;
  g.userData.cape = body.userData.cape;
  g.userData.body = body;
  g.userData.anim = body.userData.anim;
  _w.wands.hayri = wand;
  return g;
}

function buildVoldisFromLib() {
  const body = cloneChar("Worker_Male");
  if (!body) return null;
  tintByName(body, [
    ["hat", "hide"],
    ["shirt", 0x0d0e12],
    ["vest", 0x111218],
    ["pants", 0x0c0d11],
    ["belt", 0x1a0c0c],
    ["face", 0xe8e2d4],
    ["skin", 0xd8d1c2],
    ["hair", "hide"],
  ]);
  addVoldisDress(body);
  body.userData.anim = makeAnimator(body, "Worker_Male");
  const fist = pickForwardFist(body);
  const wand = attachWand(fist, 0x2aff66);
  const g = new THREE.Group();
  g.add(body);
  g.scale.setScalar(1.2);
  g.userData.robePanels = body.userData.robePanels;
  g.userData.body = body;
  g.userData.anim = body.userData.anim;
  _w.wands.voldis = wand;
  return g;
}

function buildHayriProc() {
  const g = new THREE.Group();
  const skin = matStd({ color: 0xe8c4a0, roughness: 0.62, metalness: 0.02 });
  const hair = matStd({ color: 0x7a3a1c, roughness: 0.85, metalness: 0 });
  const coat = matStd({ color: 0x2a1c14, roughness: 0.7, metalness: 0.04 });
  const pants = matStd({ color: 0x2c3036, roughness: 0.75 });
  const scarf = matStd({ color: 0x8b1a1a, roughness: 0.55, metalness: 0.05 });
  const shirt = matStd({ color: 0xd8d2c6, roughness: 0.7 });

  const body = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.42, 6, 10), coat));
  body.position.y = 1.05; g.add(body);
  const torso = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.2, 6, 10), shirt));
  torso.position.y = 1.18; torso.scale.set(0.85, 0.7, 0.85); g.add(torso);

  const head = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), skin));
  head.position.y = 1.62; head.scale.set(0.95, 1.05, 0.95); g.add(head);

  // messy dark hair
  for (const [x, y, z, s] of [
    [0, 0.16, 0, 0.22], [0.08, 0.14, -0.04, 0.14], [-0.09, 0.13, -0.02, 0.13],
    [0.02, 0.2, 0.02, 0.12], [-0.05, 0.18, 0.06, 0.1], [0.1, 0.1, 0.07, 0.09],
    [-0.11, 0.08, 0.05, 0.09], [0, 0.06, -0.14, 0.12], [0.07, 0.08, -0.12, 0.1],
  ]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 7), hair);
    h.position.set(x, 1.62 + y, z); g.add(h);
  }

  // no forehead scar — parody look
  // chunky rectangular glasses
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.28, metalness: 0.72 });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x87a8c8, transparent: true, opacity: 0.28, roughness: 0.06, metalness: 0.15, transmission: 0.35, thickness: 0.02 });
  for (const sx of [-0.09, 0.09]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.028), glassMat);
    rim.position.set(sx, 1.65, 0.2); g.add(rim);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.01), lensMat);
    lens.position.set(sx, 1.65, 0.216); g.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, 0.02), glassMat);
  bridge.position.set(0, 1.66, 0.2); g.add(bridge);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.018, 0.018), glassMat);
    arm.position.set(sx * 0.18, 1.65, 0.14); arm.rotation.y = -sx * 0.45; g.add(arm);
  }

  const scarfCvs = document.createElement("canvas");
  scarfCvs.width = 64; scarfCvs.height = 16;
  const sctx = scarfCvs.getContext("2d");
  for (let i = 0; i < 8; i++) { sctx.fillStyle = i % 2 ? "#f2ece4" : "#b41e24"; sctx.fillRect(i * 8, 0, 8, 16); }
  const sMap = new THREE.CanvasTexture(scarfCvs);
  sMap.wrapS = sMap.wrapT = THREE.RepeatWrapping; sMap.repeat.set(3, 1);
  sMap.colorSpace = THREE.SRGBColorSpace;
  const scarfMat = matStd({ map: sMap, roughness: 0.62, metalness: 0.04 });
  const scarfM = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.065, 8, 16, Math.PI * 1.5), scarfMat));
  scarfM.rotation.x = Math.PI / 2; scarfM.position.set(0, 1.42, 0.04); g.add(scarfM);
  const tail = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.55, 0.05), scarfMat));
  tail.position.set(0.2, 1.12, 0.12); tail.rotation.z = -0.35; g.add(tail);
  g.userData.scarfTail = tail;
  const cape = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 10, 1, true), matStd({ color: 0x15222a, roughness: 0.7 })));
  cape.position.set(0, 1.05, -0.12); cape.rotation.x = 0.18; g.add(cape);
  g.userData.cape = cape;
  const collar = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 16), matStd({ color: 0x1f6b66, roughness: 0.5 })));
  collar.rotation.x = Math.PI / 2; collar.position.set(0, 1.38, 0); g.add(collar);

  // casting pose: forward arm thrusts the wand toward the opponent
  const armL = makeLimb(coat, 0.07, 0.38, 0.07);
  armL.position.set(-0.32, 1.14, 0); armL.rotation.z = -0.35; armL.rotation.x = -0.25; g.add(armL);
  const armR = makeLimb(coat, 0.07, 0.4, 0.07);
  armR.position.set(0.34, 1.2, 0.12); armR.rotation.z = 0.05; armR.rotation.x = -1.15; g.add(armR);
  for (const sx of [-1, 1]) {
    const leg = makeLimb(pants, 0.08, 0.46, 0.08);
    leg.position.set(sx * 0.11, 0.48, 0); g.add(leg);
  }
  const shoe = matStd({ color: 0x1a120c, roughness: 0.8 });
  for (const sx of [-1, 1]) {
    const s = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.2), shoe));
    s.position.set(sx * 0.11, 0.05, 0.03); g.add(s);
  }

  const wand = makeWand(0xff3a2a);
  wand.position.set(0.42, 1.52, 0.48);
  wand.rotation.set(-1.05, 0.15, -0.15);
  g.add(wand);
  _w.wands.hayri = wand;

  g.scale.setScalar(1.72);
  return g;
}

function buildVoldisProc() {
  const g = new THREE.Group();
  const skin = matStd({ color: 0xc9c3b4, roughness: 0.72, metalness: 0.02 });
  const robe = matStd({ color: 0x0d0e12, roughness: 0.62, metalness: 0.08 });
  const lining = matStd({ color: 0x1a0c0c, roughness: 0.7 });

  const skirt = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.55, 14), robe));
  skirt.position.y = 0.78; g.add(skirt);
  const body = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.55, 6, 10), robe));
  body.position.y = 1.32; g.add(body);
  // flowing robe panels
  const panels = [];
  for (const [x, z, ry] of [[-0.28, -0.15, 0.25], [0.3, -0.2, -0.3], [0.05, -0.32, 0.05]]) {
    const pan = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 0.04), robe));
    pan.position.set(x, 0.7, z); pan.rotation.y = ry; pan.rotation.x = 0.12;
    g.add(pan); panels.push(pan);
  }
  g.userData.robePanels = panels;

  const head = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), skin));
  head.position.y = 1.82; head.scale.set(0.85, 1.12, 0.9); g.add(head);
  // noseless look: a shallow vertical slit instead of a nose
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.07, 0.02), matStd({ color: 0x8a8478, roughness: 0.8 }));
  slit.position.set(0, 1.78, 0.175); g.add(slit);
  // sunken red eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2211 });
  for (const sx of [-0.06, 0.06]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), matStd({ color: 0x3a302c, roughness: 0.7 }));
    socket.position.set(sx, 1.85, 0.15); socket.scale.set(1, 0.7, 0.6); g.add(socket);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
    eye.position.set(sx, 1.85, 0.175); g.add(eye);
  }
  // thin mouth
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.01), matStd({ color: 0x4a3a38 }));
  mouth.position.set(0, 1.7, 0.175); g.add(mouth);

  const hood = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), robe));
  hood.position.set(0, 1.92, -0.04); hood.rotation.x = 0.35; g.add(hood);

  const collar = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 16), lining));
  collar.rotation.x = Math.PI / 2; collar.position.set(0, 1.52, 0); g.add(collar);

  const armL = makeLimb(robe, 0.065, 0.52, 0.065);
  armL.position.set(-0.34, 1.38, 0.14); armL.rotation.z = -0.08; armL.rotation.x = -1.2; g.add(armL);
  const armR = makeLimb(robe, 0.065, 0.48, 0.065);
  armR.position.set(0.34, 1.28, -0.02); armR.rotation.z = 0.4; armR.rotation.x = -0.2; g.add(armR);

  const wand = makeWand(0x2aff66);
  wand.position.set(-0.4, 1.62, 0.55);
  wand.rotation.set(-1.05, -0.12, 0.2);
  g.add(wand);
  _w.wands.voldis = wand;

  g.scale.setScalar(1.82);
  return g;
}


function buildHayri() {
  try {
    const g = buildHayriFromUser();
    if (g) return g;
  } catch (e) { console.warn("[hayri] user hero failed, falling back", e); }
  try {
    const g = buildHayriFromLib();
    if (g) return g;
  } catch (e) { console.warn("[hayri] Casual_Male hero failed", e); }
  return buildHayriProc();
}

function buildVoldis() {
  try {
    const g = buildVoldisFromLib();
    if (g) return g;
  } catch (e) { console.warn("[hayri] Worker_Male hero failed", e); }
  return buildVoldisProc();
}

function makeWand(tipColor) {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.7, 8), matStd({ color: 0x3a2a18, roughness: 0.7, metalness: 0.1 }));
  stick.position.y = 0.35; g.add(stick);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), new THREE.MeshStandardMaterial({
    color: tipColor, emissive: tipColor, emissiveIntensity: 2.2, roughness: 0.3,
  }));
  tip.position.y = 0.72; g.add(tip);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ color: tipColor, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(0.22, 0.22, 1); glow.position.y = 0.72; g.add(glow);
  g.userData.tip = tip;
  return g;
}

function buildSupporterTemplate(team) {
  const g = new THREE.Group();
  const robeCol = team === HAYRI ? 0x6a1818 : 0x16331c;
  const trim = team === HAYRI ? 0xd8d2c8 : 0x3d7a4a;
  const skin = matStd({ color: team === HAYRI ? 0xe2b896 : 0xd0c4b0, roughness: 0.7 });
  const robe = matStd({ color: robeCol, roughness: 0.68 });
  const cone = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 8), robe), true, false);
  cone.position.y = 0.45; g.add(cone);
  const head = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), skin), true, false);
  head.position.y = 0.95; g.add(head);
  const hood = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 8), matStd({ color: trim, roughness: 0.6 })), true, false);
  hood.position.y = 1.12; g.add(hood);
  const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 5), matStd({ color: 0x3a2a18 }));
  wand.position.set(0.22, 0.7, 0.12); wand.rotation.z = -0.6; wand.rotation.x = -0.5; g.add(wand);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshBasicMaterial({ color: team === HAYRI ? 0xff4422 : 0x33ff66 }));
  tip.position.set(0.32, 0.88, 0.22); g.add(tip);
  g.scale.setScalar(0.85);
  return g;
}

/* -------------------- courtyard -------------------- */
function instanced(geo, mat, n, name) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.count = 0; m.castShadow = true; m.receiveShadow = true; m.name = name;
  m.frustumCulled = false;
  _w.scene.add(m);
  return m;
}
function setInst(mesh, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  _w.tmpP.set(x, y, z); _w.tmpE.set(rx, ry, rz); _w.tmpQ.setFromEuler(_w.tmpE); _w.tmpS.set(sx, sy, sz);
  _w.tmpM.compose(_w.tmpP, _w.tmpQ, _w.tmpS);
  mesh.setMatrixAt(i, _w.tmpM);
}
function commitInst(mesh, n) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; }

function softTex(rgb = "220,220,220") {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.4, `rgba(${rgb},0.4)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function gothicBay(mat, span = 2.4, h = 6.4, depth = 0.8, glow = false) {
  const g = new THREE.Group();
  const pw = 0.62;
  const pL = addShadow(new THREE.Mesh(new THREE.BoxGeometry(pw, h, depth), mat));
  pL.position.set(-span / 2, h / 2, 0); g.add(pL);
  const pR = pL.clone(); pR.position.x = span / 2; g.add(pR);
  // pointed gothic cap (two sloped stones + keystone)
  const beamL = addShadow(new THREE.Mesh(new THREE.BoxGeometry(span * 0.78, 0.55, depth), mat));
  beamL.position.set(-span * 0.18, h + 0.15, 0); beamL.rotation.z = 0.78; g.add(beamL);
  const beamR = beamL.clone(); beamR.position.x = span * 0.18; beamR.rotation.z = -0.78; g.add(beamR);
  const key = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, depth * 1.08), mat));
  key.position.set(0, h + 1.35, 0); g.add(key);
  const cap = addShadow(new THREE.Mesh(new THREE.BoxGeometry(span + pw + 0.15, 0.42, depth * 1.05), mat));
  cap.position.set(0, h + 0.55, 0); g.add(cap);
  // dark pointed opening
  const hole = new THREE.Mesh(
    new THREE.PlaneGeometry(span - pw * 1.05, h * 0.78),
    new THREE.MeshBasicMaterial({ color: 0x07080b, transparent: true, opacity: 0.88 })
  );
  hole.position.set(0, h * 0.4, depth * 0.22); g.add(hole);
  if (glow) {
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(span * 0.32, h * 0.42),
      new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    win.position.set(0, h * 0.48, depth * 0.18); g.add(win);
    const tip = new THREE.Mesh(
      new THREE.CircleGeometry(span * 0.16, 3),
      new THREE.MeshBasicMaterial({ color: 0xffc878, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    tip.position.set(0, h * 0.72, depth * 0.19); tip.rotation.z = Math.PI; g.add(tip);
  }
  return g;
}

function buildCourtyard() {
  const scene = _w.scene;
  const t = _w.tex;
  const groundMat = matStd({
    map: texRepeat(t.groundC, 12, 16, THREE.SRGBColorSpace),
    normalMap: texRepeat(t.groundN, 12, 16),
    roughnessMap: texRepeat(t.groundR, 12, 16),
    roughness: 0.92, metalness: 0.03, color: 0x6e6960, envMapIntensity: 0.14,
  });
  const ground = addShadow(new THREE.Mesh(new THREE.PlaneGeometry(80, 90), groundMat), true, false);
  ground.rotation.x = -Math.PI / 2; scene.add(ground);

  const wallMat = matStd({
    map: texRepeat(t.wallC, 2.4, 2.2, THREE.SRGBColorSpace),
    normalMap: texRepeat(t.wallN, 2.4, 2.2),
    roughnessMap: texRepeat(t.wallR, 2.4, 2.2),
    roughness: 0.88, metalness: 0.05, color: 0x8a847a, envMapIntensity: 0.2,
  });
  const rockMat = matStd({
    map: texRepeat(t.rockC, 1.6, 1.6, THREE.SRGBColorSpace),
    normalMap: texRepeat(t.rockN, 1.6, 1.6),
    roughness: 0.92, metalness: 0.04, color: 0x3a3c40, envMapIntensity: 0.1,
  });

  function wall(w, h, d, x, y, z, ry = 0) {
    const m = addShadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
    return m;
  }

  // TALL back ruined wall — close enough to fill the band behind the duel
  const BZ = -8.2;
  wall(5.6, 12.0, 1.1, -7.2, 6.0, BZ);
  wall(5.2, 9.2, 1.1, 7.1, 4.6, BZ);
  wall(3.0, 5.4, 1.0, -3.6, 2.7, BZ + 0.1);
  wall(2.8, 6.2, 1.0, 3.6, 3.1, BZ + 0.08);
  for (const [x, hh] of [[-8.6, 11.2], [-5.2, 13.0], [5.2, 10.0], [8.4, 12.2]]) {
    wall(1.0, 2.0, 0.9, x, hh, BZ + 0.1);
  }

  // great ruined gothic arch, center back (visible in the clash gap)
  const great = gothicBay(wallMat, 5.6, 10.4, 1.3, true);
  great.position.set(0, 0, BZ); scene.add(great);
  wall(1.3, 2.6, 0.9, 2.2, 12.4, BZ);
  // broken upper vault ribs hanging over the courtyard
  for (const [x, y, z, rx, rz] of [
    [-1.6, 8.6, -6.2, 0.9, 0.15], [1.8, 9.0, -6.0, 0.85, -0.2],
    [0.2, 9.4, -6.6, 1.05, 0.05], [-3.2, 8.2, -5.6, 0.8, 0.2],
  ]) {
    const rib = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.0, 0.32), wallMat));
    rib.position.set(x, y, z); rib.rotation.set(rx, 0, rz); scene.add(rib);
  }

  // side walls with repeated gothic bays, framing the duel
  for (const [x, z0, ry] of [[-6.4, -5.4, Math.PI / 2], [6.4, -5.4, -Math.PI / 2]]) {
    for (let i = 0; i < 4; i++) {
      const bay = gothicBay(wallMat, 2.3, 7.4 + (i % 2) * 1.2, 0.88, i === 1 || i === 3);
      bay.position.set(x, 0, z0 + i * 2.2);
      bay.rotation.y = ry;
      scene.add(bay);
    }
  }
  // ruined wall wings toward the camera
  wall(7.2, 5.2, 0.8, -6.4, 2.6, 3.4, Math.PI / 2);
  wall(6.6, 4.4, 0.8, 6.4, 2.2, 3.6, Math.PI / 2);

  function tower(x, z, h, r = 1.2) {
    const t1 = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.12, h, 8), wallMat));
    t1.position.set(x, h / 2, z); scene.add(t1);
    const batt = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.18, r * 1.18, 0.5, 8), wallMat));
    batt.position.set(x, h + 0.1, z); scene.add(batt);
    for (let i = 0; i < 6; i++) {
      if (i % 2 === 0 && i !== 1) continue;
      const mer = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, 0.45), wallMat));
      const a = (i / 6) * Math.PI * 2 + 0.2;
      mer.position.set(x + Math.cos(a) * r * 1.02, h + 0.65, z + Math.sin(a) * r * 1.02);
      scene.add(mer);
    }
    // slit windows
    for (const yy of [h * 0.45, h * 0.7]) {
      const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.7), new THREE.MeshBasicMaterial({
        color: 0xffb060, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      sl.position.set(x, yy, z + r * 0.95); scene.add(sl);
    }
  }
  tower(-7.1, -8.05, 16.4, 1.65);
  tower(7.2, -8.15, 17.8, 1.75);
  tower(-6.4, 3.1, 10.2, 1.2);
  tower(6.45, 3.3, 11.0, 1.28);

  // tall broken facade in the upper-left of the frame
  wall(3.2, 11.4, 0.95, -5.1, 5.7, -5.4);
  const leftBay = gothicBay(wallMat, 2.4, 8.4, 0.9, true);
  leftBay.position.set(-5.1, 0, -5.4);
  leftBay.rotation.y = 0.35;
  scene.add(leftBay);
  wall(0.8, 2.2, 0.8, -4.3, 12.2, -5.3);


  // columns flanking the duel
  for (const [x, z, h] of [[-5.6, -4.6, 6.8], [5.7, -4.7, 7.0], [-5.8, 3.4, 5.2], [5.85, 3.6, 4.8]]) {
    const c = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, h, 8), wallMat));
    c.position.set(x, h / 2, z); scene.add(c);
    const capc = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.22, 0.78), wallMat));
    capc.position.set(x, h + 0.05, z); scene.add(capc);
  }
  // modest fallen stones in mid-foreground (not filling the bottom of the frame)
  const stoneMat = matStd({
    map: texRepeat(t.rockC, 1.6, 1.6, THREE.SRGBColorSpace),
    normalMap: texRepeat(t.rockN, 1.6, 1.6),
    roughness: 0.94, metalness: 0.03, color: 0x3a3c40, envMapIntensity: 0.1,
  });
  const fell = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.7, 8), stoneMat));
  fell.rotation.z = Math.PI / 2.08; fell.rotation.y = 0.45;
  fell.position.set(2.4, 0.16, 5.4); scene.add(fell);
  const fell2 = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.35, 8), stoneMat));
  fell2.rotation.z = Math.PI / 2.2; fell2.rotation.y = -0.7;
  fell2.position.set(-2.5, 0.14, 5.8); scene.add(fell2);
  const chunk = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.4), stoneMat));
  chunk.position.set(1.6, 0.16, 6.2); chunk.rotation.y = 0.5; chunk.rotation.z = 0.18; scene.add(chunk);
  const stub = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.45, 8), stoneMat));
  stub.position.set(-4.4, 0.22, 4.2); scene.add(stub);

  // rubble mounds — must sit in the camera frustum (center-low and sides)
  const rubble = instanced(new THREE.DodecahedronGeometry(0.28, 0), rockMat, 140, "rubble");
  let ri = 0;
  function mound(cx, cz, n, spread, scale = 1) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), d = rand(0, spread);
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * 0.85;
      const s = rand(0.28, 0.85) * scale;
      const y = s * 0.2 + Math.max(0, (spread - d) * 0.08 * scale);
      setInst(rubble, ri++, x, y, z, s, s * rand(0.45, 1.0), s, rand(0, 1.2), rand(0, 6), rand(0, 1.2));
    }
  }
  mound(4.2, 3.2, 10, 0.7, 0.7);
  mound(-4.2, 3.4, 10, 0.65, 0.65);
  mound(5.0, 1.2, 10, 0.7, 0.75);
  mound(-5.0, 1.3, 10, 0.7, 0.75);
  mound(-4.6, -2.8, 12, 0.95, 0.95);
  mound(4.7, -2.7, 12, 0.95, 0.95);
  mound(-3.2, -6.2, 10, 1.1, 1.05);
  mound(3.3, -6.1, 10, 1.1, 1.05);
  mound(0.0, 8.5, 8, 1.4, 0.7);
  mound(-5.5, 6.0, 8, 0.9, 0.8);
  mound(5.5, 6.2, 8, 0.9, 0.8);
  // a few small mid-ground stones, kept off the near camera
  for (let i = 0; i < 8; i++) {
    const x = rand(-2.0, 2.0); if (Math.abs(x) < 0.7) continue;
    const z = rand(2.4, 3.3);
    const s = rand(0.16, 0.38);
    setInst(rubble, ri++, x, s * 0.18, z, s, s * rand(0.4, 0.8), s, rand(0, 1), rand(0, 6), rand(0, 1));
  }
  commitInst(rubble, ri);

  // distant misty mountains
  const mtMat = matStd({ color: 0x4a5158, roughness: 1, metalness: 0, envMapIntensity: 0.08, flatShading: true });
  const mts = instanced(new THREE.ConeGeometry(5, 12, 5), mtMat, 14, "mts");
  mts.castShadow = false;
  let mi = 0;
  for (let i = 0; i < 14; i++) {
    const x = -20 + i * 3.3 + (i % 3) * 0.7;
    const z = -16 - (i % 4) * 2.0;
    const s = 1.5 + (i % 5) * 0.5;
    setInst(mts, mi++, x, 4.4 * s, z, s * 1.35, s * 1.85, s * 1.35, 0, i * 0.4, 0);
  }
  commitInst(mts, mi);

  // light fog / dust further back so the courtyard stays readable
  const mistMat = new THREE.MeshBasicMaterial({ color: 0x8a929a, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
  for (const [z, y, op] of [[-16, 4.2, 0.12], [-11, 3.0, 0.07]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(40, 7.5), mistMat.clone());
    p.material.opacity = op;
    p.position.set(0, y, z); scene.add(p);
  }

  buildAtmosphere(rockMat);
}

function buildAtmosphere() {
  const smokeTex = softTex("186,190,196");
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const smokes = [];
  for (let i = 0; i < 14; i++) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: smokeTex, color: 0xc4c8cc, transparent: true, opacity: 0.18,
      depthWrite: false, blending: THREE.NormalBlending,
    }));
    const side = i % 2 ? 1 : -1;
    spr.position.set(side * rand(1.6, 3.6), rand(0.6, 2.2), rand(-6, 3.4));
    spr.scale.set(rand(1.4, 2.6), rand(1.6, 3.0), 1);
    spr.userData = { ox: spr.position.x, oy: spr.position.y, oz: spr.position.z, ph: rand(0, 6), sp: rand(0.08, 0.18) };
    _w.scene.add(spr);
    smokes.push(spr);
  }
  _w.smokes = smokes;

  const embers = instanced(new THREE.SphereGeometry(0.03, 5, 5), emberMat, 90, "embers");
  embers.castShadow = false; embers.receiveShadow = false;
  _w.embers = embers;
  _w.emberData = Array.from({ length: 90 }, () => ({
    x: rand(-4, 4), y: rand(0.1, 2.5), z: rand(-6, 4),
    vy: rand(0.25, 0.85), life: rand(0, 3), s: rand(0.35, 1.1),
  }));
}

function buildBeams() {
  const ltex = makeLightningTex();
  const mk = (color) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color, map: ltex.clone(), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    if (mat.map) { mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping; mat.map.repeat.set(1, 3); }
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 14, 1, true), mat);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    g.add(glow); g.add(mid); g.add(core);
    g.frustumCulled = false;
    mid.frustumCulled = false; core.frustumCulled = false; glow.frustumCulled = false;
    _w.scene.add(g);
    return g;
  };
  _w.beams.hayri = mk(0xff2a1a);
  _w.beams.voldis = mk(0x1aff5a);

  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 20), new THREE.MeshBasicMaterial({ color: 0xfff4c8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  _w.scene.add(orb);
  const haloTex = softTex("255,245,210");
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.set(3.6, 3.6, 1); halo.material.opacity = 0.75; orb.add(halo);
  _w.clashOrb = orb;
  _w.clashHalo = halo;

  const light = new THREE.PointLight(0xfff0c0, 3.2, 7, 2);
  light.position.set(0, 2.0, 0);
  _w.scene.add(light);
  _w.clashLight = light;

  const gGlow = new THREE.Mesh(
    new THREE.CircleGeometry(0.7, 20),
    new THREE.MeshBasicMaterial({ map: haloTex, color: 0xffe0a0, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  gGlow.rotation.x = -Math.PI / 2; gGlow.position.y = 0.035;
  _w.scene.add(gGlow);
  _w.groundGlow = gGlow;
  const mkPuddle = (color) => {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 18),
      new THREE.MeshBasicMaterial({ map: haloTex, color, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    m.rotation.x = -Math.PI / 2; m.position.y = 0.03;
    _w.scene.add(m);
    return m;
  };
  _w.heroGlow = { hayri: mkPuddle(0xff5533), voldis: mkPuddle(0x44ff77) };

  const spark = instanced(new THREE.SphereGeometry(0.055, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }), 360, "sparks");
  spark.castShadow = false; spark.receiveShadow = false;
  _w.sparks = spark;
  _w.sparkData = Array.from({ length: 360 }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0.05 }));
}

function wandTipWorld(which) {
  const w = _w.wands[which];
  if (!w) return new THREE.Vector3(which === HAYRI ? -HERO_X : HERO_X, 2.4, 0);
  const p = new THREE.Vector3(0, 0.72, 0);
  w.updateWorldMatrix(true, false);
  w.localToWorld(p);
  return p;
}

function placeBeam(mesh, a, b, width) {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const len = Math.max(0.05, dir.length());
  mesh.position.copy(mid);
  mesh.scale.set(width, len, width);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
}

function emitSpark(x, y, z, vigor = 1) {
  const arr = _w.sparkData;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i].life <= 0) {
      arr[i].life = rand(0.25, 0.7);
      arr[i].x = x + rand(-0.1, 0.1); arr[i].y = y + rand(-0.1, 0.1); arr[i].z = z + rand(-0.1, 0.1);
      arr[i].vx = rand(-2, 2) * vigor; arr[i].vy = rand(0.4, 3.5) * vigor; arr[i].vz = rand(-2, 2) * vigor;
      arr[i].s = rand(0.03, 0.1) * vigor;
      return;
    }
  }
}

function makeLightningTex() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 64;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#120808"; ctx.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = i % 2 ? "rgba(255,230,180,0.95)" : "rgba(180,255,210,0.8)";
    ctx.lineWidth = 1.2 + (i % 3);
    ctx.beginPath();
    let y = 32 + (Math.random() * 10 - 5);
    ctx.moveTo(0, y);
    for (let x = 8; x <= 256; x += 8) {
      y += (Math.random() - 0.5) * 22;
      y = Math.max(4, Math.min(60, y));
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function ensureBattleFx() {
  if (_w.scorch) return;
  const burn = document.createElement("canvas");
  burn.width = burn.height = 64;
  const bctx = burn.getContext("2d");
  const bg = bctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  bg.addColorStop(0, "rgba(28,16,10,0.7)");
  bg.addColorStop(0.45, "rgba(18,10,8,0.45)");
  bg.addColorStop(1, "rgba(0,0,0,0)");
  bctx.fillStyle = bg; bctx.fillRect(0, 0, 64, 64);
  const burnTex = new THREE.CanvasTexture(burn);
  const scorchMat = new THREE.MeshBasicMaterial({ map: burnTex, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide });
  _w.scorch = instanced(new THREE.CircleGeometry(0.16, 12), scorchMat, 28, "scorch");
  _w.scorch.castShadow = false;
  _w.scorch.receiveShadow = false;
  _w.scorch.renderOrder = 1;
  _w.scorchData = [];
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xc8b090, transparent: true, opacity: 0.28, depthWrite: false });
  _w.dust = instanced(new THREE.SphereGeometry(0.08, 5, 5), dustMat, 80, "dust");
  _w.dust.castShadow = false;
  _w.dustData = Array.from({ length: 80 }, () => ({ life: 0, x: 0, y: 0, z: 0, s: 0.1, vy: 0.2 }));
  const debMat = matStd({ color: 0x4a453e, roughness: 0.9, metalness: 0.05 });
  _w.levi = instanced(new THREE.DodecahedronGeometry(0.07, 0), debMat, 36, "levi");
  _w.leviData = Array.from({ length: 36 }, (_, i) => ({
    a: rand(0, Math.PI * 2), r: rand(0.4, 1.8), y: rand(0.15, 1.4), s: rand(0.06, 0.16), sp: rand(0.6, 1.6),
  }));
  if (!_w.floats) _w.floats = [];
  // team beam lights already exist; extra ground fill lights
  if (!_w.beamLightH) {
    _w.beamLightH = new THREE.PointLight(0xff5533, 1.4, 4.2, 2);
    _w.beamLightV = new THREE.PointLight(0x44ff77, 1.4, 4.2, 2);
    _w.scene.add(_w.beamLightH, _w.beamLightV);
  }
  if (!_w.shieldMesh) {
    const sm = new THREE.MeshStandardMaterial({ color: 0x88ddff, transparent: true, opacity: 0.22, roughness: 0.2, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false });
    _w.shieldMesh = { hayri: new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 12), sm.clone()), voldis: new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 12), sm.clone()) };
    _w.shieldMesh.voldis.material.color.set(0x66ff99);
    for (const k of [HAYRI, VOLDIS]) { _w.shieldMesh[k].visible = false; _w.scene.add(_w.shieldMesh[k]); }
  }
  if (!_w.blindSmoke) {
    _w.blindSmoke = { hayri: [], voldis: [] };
    const mat = new THREE.MeshBasicMaterial({ color: 0x0a0a0c, transparent: true, opacity: 0.55, depthWrite: false });
    for (const k of [HAYRI, VOLDIS]) {
      for (let i = 0; i < 5; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), mat.clone());
        s.visible = false;
        _w.scene.add(s);
        _w.blindSmoke[k].push(s);
      }
    }
  }
}

function addScorch(x, z) {
  if (!_w.scorchData) return;
  if (_w.scorchData.length >= 28) _w.scorchData.shift();
  _w.scorchData.push({ x, z, s: rand(0.7, 1.25), a: rand(0, Math.PI) });
}

const FLOAT_FONT = '700 42px "Noto Sans","Source Sans Pro","DejaVu Sans","Liberation Sans",sans-serif';

function spawnFloat(text, x, y, z, color = "#ffe27a", life = 1.15) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 512, 128);
  ctx.font = FLOAT_FONT;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.lineJoin = "round"; ctx.miterLimit = 2;
  ctx.lineWidth = 10; ctx.strokeStyle = "rgba(0,0,0,0.8)";
  ctx.strokeText(text, 256, 64);
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  const tw = Math.max(80, ctx.measureText(text).width);
  const worldW = Math.min(2.15, 0.85 + tw / 280);
  spr.scale.set(worldW, worldW * 0.25, 1);
  spr.position.set(x, y, z);
  spr.renderOrder = 20;
  _w.scene.add(spr);
  if (!_w.floats) _w.floats = [];
  _w.floats.push({ mesh: spr, t: 0, life });
  if (_w.floats.length > 16) {
    const old = _w.floats.shift();
    _w.scene.remove(old.mesh);
    old.mesh.material.map?.dispose();
    old.mesh.material.dispose();
  }
}

function markCombo(team, amount) {
  _st.combo = _st.combo || { hayri: { n: 0, t: 0 }, voldis: { n: 0, t: 0 } };
  const c = _st.combo[team];
  if (_st.t - c.t < 1.6) c.n += 1; else c.n = 1;
  c.t = _st.t;
  const hx = (team === HAYRI ? -1 : 1) * (HERO_X - 0.2);
  const hy = 2.55, hz = 0.35;
  const label = amount >= 0.2 ? `+${Math.round(amount * 100)} İTİŞ` : (amount > 0 ? "+İTİŞ" : "");
  if (label) spawnFloat(label, hx, hy, hz, team === HAYRI ? "#ffb8a0" : "#b6ffc8", 1.05);
  if (c.n >= 3) spawnFloat("KOMBO x" + c.n, hx, hy + 0.32, hz, "#ffe27a", 1.15);
}

function spawnGiftProp(kind, team) {
  const g = new THREE.Group();
  const side = team === HAYRI ? -1 : 1;
  const col = team === HAYRI ? 0xff5533 : 0x44ff88;
  let mesh;
  if (kind === "rose") {
    mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: 0xcc2244, emissive: 0x880016, emissiveIntensity: 0.5 }));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 5), new THREE.MeshStandardMaterial({ color: 0x1e6b2a }));
    stem.position.y = -0.2; g.add(stem);
  } else if (kind === "heart") {
    mesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshStandardMaterial({ color: 0xff6699, emissive: 0xff2266, emissiveIntensity: 0.6 }));
  } else {
    mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.7 }));
  }
  g.add(mesh);
  g.position.set(side * (HERO_X + 1.4), 2.8, 0.6);
  _w.scene.add(g);
  _w.fx.push({ kind: "giftProp", mesh: g, t: 0, life: 0.7, team });
}

function spawnJoinPop(team, slot) {
  const p = slotPose(team, slot || 0);
  for (let i = 0; i < 10; i++) emitSpark(p.x, 0.8, p.z, 0.9);
  spawnFloat("KATILDI", p.x, 1.55, p.z, "#fff3b0", 0.95);
}

function startBattleMusic() {
  const rec = sfxReady();
  if (!rec || _st.musicOn) return;
  const { ctx, master } = rec;
  try {
    const g = ctx.createGain();
    g.gain.value = 0.035;
    g.connect(master);
    const notes = [110, 130.8, 146.8, 164.8];
    const oscs = [];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i % 2 ? "triangle" : "sawtooth";
      o.frequency.value = f;
      const og = ctx.createGain();
      og.gain.value = 0.2;
      const ftr = ctx.createBiquadFilter();
      ftr.type = "lowpass"; ftr.frequency.value = 420;
      o.connect(ftr); ftr.connect(og); og.connect(g);
      o.start();
      oscs.push({ o, og, ftr, base: f });
    });
    // slow pulse
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 1.5;
    lg.gain.value = 0.012;
    lfo.connect(lg); lg.connect(g.gain);
    lfo.start();
    _st.musicOn = true;
    _w.music = { g, oscs, lfo };
  } catch {}
}

function startCrackleLoop() {
  const rec = sfxReady();
  if (!rec || _st.crackleOn) return;
  const { ctx, master } = rec;
  try {
    const dur = 1.5;
    const n = (ctx.sampleRate * dur) | 0;
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (0.4 + 0.6 * Math.random());
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.value = 0.045;
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start();
    _st.crackleOn = true;
    _w.crackle = { src, g, bp };
  } catch {}
}


/* -------------------- lighting / camera -------------------- */
function setupLights() {
  const scene = _w.scene;
  scene.add(new THREE.AmbientLight(0x8b939c, 0.16));
  scene.add(new THREE.HemisphereLight(0xc5cdd4, 0x2a2420, 0.32));
  const sun = new THREE.DirectionalLight(0xf0e8dc, 0.72);
  sun.position.set(-6, 10, 8);
  sun.target.position.set(0, 1, 0);
  scene.add(sun.target);
  sun.castShadow = !!_hooks.getQuality().shadows;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 70;
  sun.shadow.camera.left = -28; sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 22; sun.shadow.camera.bottom = -14;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  _w.sun = sun;
  const fill = new THREE.DirectionalLight(0x8899aa, 0.16);
  fill.position.set(10, 6, -8); scene.add(fill);
  const rim = new THREE.PointLight(0x6688aa, 0.45, 22, 2);
  rim.position.set(0, 7, -8); scene.add(rim);
  const w1 = new THREE.PointLight(0xffb060, 0.8, 10, 2);
  w1.position.set(0, 4.6, -6.0); scene.add(w1);
  const w2 = new THREE.PointLight(0xff9a40, 0.5, 8, 2);
  w2.position.set(-4.3, 3.8, -2.2); scene.add(w2);
  // key + rim so faces and outfits stay readable against the beam
  const key = new THREE.DirectionalLight(0xffe6c8, 0.7);
  key.position.set(-3.5, 7.0, 14);
  key.target.position.set(0, 2.0, 0);
  scene.add(key.target); scene.add(key);
  const faceH = new THREE.PointLight(0xffefd2, 0.95, 3.6, 2);
  faceH.position.set(-HERO_X + 0.15, 2.35, 0.95); scene.add(faceH);
  const faceV = new THREE.PointLight(0xe4edf8, 0.75, 3.6, 2);
  faceV.position.set(HERO_X - 0.15, 2.45, 0.95); scene.add(faceV);
  const rimH = new THREE.PointLight(0xffd9a8, 1.7, 4.2, 2);
  rimH.position.set(-HERO_X, 2.5, -1.25); scene.add(rimH);
  const rimV = new THREE.PointLight(0xb8d4ff, 1.5, 4.2, 2);
  rimV.position.set(HERO_X, 2.55, -1.25); scene.add(rimV);
  _w.faceLights = { key, faceH, faceV, rimH, rimV };

}

function setupCamera() {
  const cam = new THREE.PerspectiveCamera(58, window.innerWidth / Math.max(1, window.innerHeight), 0.2, 160);
  cam.position.copy(_w.camBase);
  cam.lookAt(_w.camTarget);
  _w.camera = cam;
}

function setupBloom() {
  const q = _hooks.getQuality();
  const want = q.id !== "dusuk"; // orta + yüksek for beams
  if (!want) { _w.composer = null; return; }
  if (_w.composer) {
    _w.bloom.strength = q.id === "yuksek" ? 0.23 : 0.17;
    return;
  }
  const c = new EffectComposer(_w.renderer);
  c.addPass(new RenderPass(_w.scene, _w.camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), q.id === "yuksek" ? 0.23 : 0.17, 0.42, 0.64);
  c.addPass(bloom);
  c.addPass(new OutputPass());
  _w.composer = c; _w.bloom = bloom;
}

/* -------------------- supporters -------------------- */
function slotPose(team, slot) {
  const side = team === HAYRI ? -1 : 1;
  // tight cluster behind + beside each duelist, kept in the 576/390 frame
  const local = [
    [0.72, -0.95], [0.88, -1.35], [0.58, -1.65],
    [0.78, -1.90], [0.50, -1.20], [0.95, -1.55],
    [0.64, -2.10], [0.82, -1.10], [0.54, -1.80],
    [0.70, -2.25], [0.92, -1.75], [0.60, -1.40],
  ];
  const [dx, z] = local[slot % local.length];
  const x = side * (HERO_X + dx);
  const rot = team === HAYRI ? Math.PI / 2 : -Math.PI / 2;
  return { x, z, y: 0, rot };
}

function bakeTemplate(root) {
  const tmp = root.clone(true);
  tmp.position.set(0, 0, 0); tmp.rotation.set(0, 0, 0); tmp.scale.set(1, 1, 1);
  tmp.updateMatrixWorld(true);
  const geos = [], mats = [];
  tmp.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    geos.push(g);
    if (!mats.length) mats.push(Array.isArray(o.material) ? o.material[0] : o.material);
  });
  if (!geos.length) return null;
  let geometry = geos[0];
  if (geos.length > 1) {
    // merge if available
    try {
      geometry = geos[0];
      // keep first only if merge missing; we'll instance the group alternatively
    } catch {}
  }
  return { geometry: geos[0], material: mats[0] || matStd({ color: 0x444444 }) };
}

function buildSupporterPools() {
  // Use instanced simple robe bodies (one mesh from template first child cone+head is hard to merge without BufferGeometryUtils).
  // We'll instance a combined low-poly "pawn" geometry built here.
  function pawnGeo() {
    // unit pawn: cone robe + sphere head baked via merge of two geos with apply matrix — manual merge skip, use a cone only plus a second instanced head.
    return new THREE.ConeGeometry(0.38, 1.15, 8);
  }
  const hMat = matStd({ color: 0x7a1c1c, roughness: 0.66, envMapIntensity: 0.2 });
  const vMat = matStd({ color: 0x1a3d24, roughness: 0.66, envMapIntensity: 0.2 });
  _w.supporters.hayri = instanced(pawnGeo(), hMat, MAX_SUP / 2, "sup-h");
  _w.supporters.voldis = instanced(pawnGeo(), vMat, MAX_SUP / 2, "sup-v");
  const headMatH = matStd({ color: 0xe8be9c, roughness: 0.7 });
  const headMatV = matStd({ color: 0xd4c8b4, roughness: 0.7 });
  _w.supHeads = {
    hayri: instanced(new THREE.SphereGeometry(0.18, 8, 8), headMatH, MAX_SUP / 2, "suph-h"),
    voldis: instanced(new THREE.SphereGeometry(0.18, 8, 8), headMatV, MAX_SUP / 2, "suph-v"),
  };
  const hoodH = matStd({ color: 0xc9a227, roughness: 0.55 });
  const hoodV = matStd({ color: 0x3d7a4a, roughness: 0.55 });
  _w.supHoods = {
    hayri: instanced(new THREE.ConeGeometry(0.2, 0.32, 8), hoodH, MAX_SUP / 2, "suphood-h"),
    voldis: instanced(new THREE.ConeGeometry(0.2, 0.32, 8), hoodV, MAX_SUP / 2, "suphood-v"),
  };
  _w.supHeads.hayri.castShadow = false;
  _w.supHeads.voldis.castShadow = false;
}

function makeNameSprite(text, team) {
  const c = document.createElement("canvas");
  c.width = 192; c.height = 48;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 192, 48);
  ctx.fillStyle = team === HAYRI ? "rgba(80,16,12,0.82)" : "rgba(12,40,22,0.82)";
  ctx.beginPath(); ctx.roundRect(6, 10, 180, 28, 8); ctx.fill();
  ctx.strokeStyle = team === HAYRI ? "#ff8866" : "#66ee99";
  ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "bold 16px Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text.slice(0, 14), 96, 24, 168);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
  spr.scale.set(0.7, 0.175, 1);
  spr.renderOrder = 12;
  spr.userData.canvas = c;
  _w.scene.add(spr);
  return spr;
}

function refreshNameSprite(spr, text, team) {
  const c = spr.userData.canvas;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 192, 48);
  ctx.fillStyle = team === HAYRI ? "rgba(80,16,12,0.82)" : "rgba(12,40,22,0.82)";
  ctx.beginPath(); ctx.roundRect(6, 10, 180, 28, 8); ctx.fill();
  ctx.strokeStyle = team === HAYRI ? "#ff8866" : "#66ee99";
  ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "bold 16px Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text.slice(0, 14), 96, 24, 168);
  spr.material.map.needsUpdate = true;
}

function syncSupporters(dt) {
  const byTeam = { hayri: [], voldis: [] };
  for (const s of _st.supporters) byTeam[s.team]?.push(s);
  for (const team of [HAYRI, VOLDIS]) {
    const list = byTeam[team];
    const body = _w.supporters[team];
    const heads = _w.supHeads[team];
    const n = Math.min(list.length, MAX_SUP / 2);
    for (let i = 0; i < n; i++) {
      const s = list[i];
      s.slot = i;
      const p = slotPose(team, i);
      const dance = _st.danceT > 0 ? Math.sin(_st.t * 8 + i) * 0.25 : 0;
      const cheer = Math.sin(_st.t * 3.4 + i * 1.3) * 0.08 + (s.castT > 0 ? 0.14 : 0);
      const y = 0.38 + cheer * 0.45;
      const sc = 1.08;
      setInst(body, i, p.x, y, p.z, sc, sc * (1 + dance * 0.08), sc, 0.06 * dance, p.rot + dance * 0.2, 0);
      setInst(heads, i, p.x, y + 0.46 + Math.abs(dance) * 0.04, p.z, sc, sc, sc);
      const hoods = _w.supHoods?.[team];
      if (hoods) setInst(hoods, i, p.x, y + 0.64 + Math.abs(dance) * 0.04, p.z, sc, sc, sc);
      if (!s.sprite) s.sprite = makeNameSprite(s.name, team);
      s.sprite.visible = true;
      // stacked column just outside each duelist, never overlapping
      const side = team === HAYRI ? -1 : 1;
      s.sprite.position.set(side * (HERO_X + 0.85), 1.15 + i * 0.34, -1.35);
      s.sprite.scale.set(1.05, 0.26, 1);
      if (s.castT > 0) s.castT -= dt;
      // small sparks from supporters into the beam
      if (Math.random() < 0.08 + (s.castT > 0 ? 0.2 : 0)) {
        const tipX = p.x + (team === HAYRI ? 0.25 : -0.25);
        const tipY = y + 1.05, tipZ = p.z + 0.15;
        emitSpark(tipX, tipY, tipZ, 0.7);
      }
    }
    commitInst(body, n); commitInst(heads, n);
    if (_w.supHoods?.[team]) commitInst(_w.supHoods[team], n);
  }
  // hide unused sprites
  for (const s of _st.supporters) {
    const list = byTeam[s.team] || [];
    const vis = list.indexOf(s) < MAX_SUP / 2;
    if (s.sprite) s.sprite.visible = !!vis;
  }
}

/* -------------------- FX creatures / meteors -------------------- */
function spawnCreature(team) {
  // low-poly "creature" parody — dragon-like for hayri, serpent for voldis
  const isDragon = team === HAYRI;
  const g = new THREE.Group();
  const col = isDragon ? 0x883322 : 0x2a6633;
  const mat = matStd({ color: col, roughness: 0.55, metalness: 0.15, emissive: col, emissiveIntensity: 0.15 });
  if (isDragon) {
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.8, 6), mat);
    body.rotation.x = Math.PI / 2; g.add(body);
    const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 3), mat);
    wingL.rotation.z = 1.2; wingL.position.set(-0.5, 0.2, 0); g.add(wingL);
    const wingR = wingL.clone(); wingR.rotation.z = -1.2; wingR.position.x = 0.5; g.add(wingR);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), mat);
    head.position.z = 0.95; g.add(head);
  } else {
    for (let i = 0; i < 8; i++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.18 - i * 0.012, 8, 8), mat);
      seg.position.z = i * 0.28; g.add(seg);
    }
  }
  const from = team === HAYRI ? -8 : 8;
  g.position.set(from, isDragon ? 3.2 : 0.4, rand(-2, 2));
  _w.scene.add(g);
  _w.fx.push({ kind: "creature", team, mesh: g, t: 0, life: 3.8, isDragon });
  sfxPlay("crackle");
}

function spawnLightSpirit(team) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xc8f0ff, emissive: 0x88ddff, emissiveIntensity: 1.4, transparent: true, opacity: 0.85, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat); body.scale.set(1.3, 0.8, 0.9); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mat); head.position.set(0.32, 0.16, 0); g.add(head);
  for (const [x, z] of [[-0.18, 0.16], [0.1, 0.16], [-0.18, -0.16], [0.1, -0.16]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 6), mat);
    leg.position.set(x, -0.28, z); g.add(leg);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.4, 6), mat);
  tail.position.set(-0.4, 0.05, 0); tail.rotation.z = 1.2; g.add(tail);
  const from = team === HAYRI ? -7 : 7;
  g.position.set(from, 1.1, 0);
  _w.scene.add(g);
  _w.fx.push({ kind: "lightSpirit", team, mesh: g, t: 0, life: 3.1 });
  sfxPlay("sparkle");
}

function spawnMeteors(team) {
  const enemyX = team === HAYRI ? 6 : -6;
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), new THREE.MeshStandardMaterial({ color: 0xffaa33, emissive: 0xff6600, emissiveIntensity: 1.2, roughness: 0.5 }));
    m.position.set(enemyX + rand(-2.5, 2.5), 8 + rand(0, 3), rand(-3, 3));
    _w.scene.add(m);
    _w.fx.push({ kind: "meteor", team, mesh: m, t: 0, life: 2.4 + i * 0.1, vx: rand(-1, 1), vz: rand(-1, 1) });
  }
  sfxPlay("crackle");
}

function spawnWave(team) {
  const dir = team === HAYRI ? 1 : -1;
  const col = team === HAYRI ? 0xff5533 : 0x44ff88;
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.85, 28), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(dir * 0.6, 0.12, 0);
  _w.scene.add(mesh);
  _w.fx.push({ kind: "wave", team, mesh, t: 0, life: 1.15 });
  const x = team === HAYRI ? -1.4 : 1.4;
  for (let i = 0; i < 22; i++) emitSpark(x + rand(-0.5, 0.5), 0.4 + rand(0, 1.6), rand(-0.8, 0.8), 1.8);
}

function updateFx(dt) {
  const keep = [];
  for (const f of _w.fx) {
    f.t += dt;
    if (f.kind === "creature") {
      const dir = f.team === HAYRI ? 1 : -1;
      f.mesh.position.x += dir * dt * 7;
      f.mesh.position.y = (f.isDragon ? 3.2 : 0.45) + Math.sin(f.t * 8) * 0.4;
      f.mesh.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      if (f.isDragon) f.mesh.rotation.z = Math.sin(f.t * 10) * 0.2;
    } else if (f.kind === "lightSpirit") {
      const dir = f.team === HAYRI ? 1 : -1;
      f.mesh.position.x += dir * dt * 9;
      f.mesh.position.y = 1.1 + Math.sin(f.t * 10) * 0.15;
      f.mesh.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else if (f.kind === "meteor") {
      f.mesh.position.y -= dt * 10;
      f.mesh.position.x += (f.vx || 0) * dt;
      f.mesh.position.z += (f.vz || 0) * dt;
      f.mesh.rotation.x += dt * 4;
      if (f.mesh.position.y < 0.2) { f.mesh.position.y = 0.2; emitSpark(f.mesh.position.x, 0.3, f.mesh.position.z, 1.4); }
    } else if (f.kind === "wave") {
      const s = 1 + f.t * 2.4;
      f.mesh.scale.set(s, s, 1);
      if (f.mesh.material) f.mesh.material.opacity = Math.max(0, 0.7 - f.t * 0.65);
      f.mesh.position.x += (f.team === HAYRI ? 1 : -1) * dt * 2.4;
    } else if (f.kind === "giftProp") {
      const tip = wandTipWorld(f.team);
      const u = Math.min(1, f.t / Math.max(0.15, f.life));
      f.mesh.position.x += (tip.x - f.mesh.position.x) * (0.2 + u * 0.35);
      f.mesh.position.y += (tip.y - f.mesh.position.y) * (0.2 + u * 0.35) + Math.sin(u * Math.PI) * dt * 1.2;
      f.mesh.position.z += (tip.z - f.mesh.position.z) * (0.2 + u * 0.35);
      f.mesh.rotation.y += dt * 8;
      if (u > 0.8) emitSpark(tip.x, tip.y, tip.z, 1.15);
    }
    if (f.t < f.life) keep.push(f);
    else { _w.scene.remove(f.mesh); f.mesh.traverse?.((o) => { if (o.geometry) o.geometry.dispose?.(); }); }
  }
  _w.fx = keep;
}

/* -------------------- audio -------------------- */
function sfxReady() {
  const sfx = _hooks.sfx;
  if (!sfx) return null;
  if (!sfx.unlocked) return null;
  const ctx = sfx.ensure?.() || sfx.ctx;
  if (!ctx) return null;
  try { if (ctx.state === "suspended") ctx.resume(); } catch {}
  if (ctx.state === "suspended") return null;
  return { sfx, ctx, master: sfx.master || ctx.destination };
}

function sfxPlay(kind) {
  const rec = sfxReady();
  if (!rec) return;
  const { ctx, master } = rec;
  try {
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(master);
    if (kind === "hum") return startHum(ctx, master);
    if (kind === "crackle") {
      o.type = "sawtooth"; o.frequency.setValueAtTime(420, now); o.frequency.exponentialRampToValueAtTime(90, now + 0.18);
      g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      o.start(now); o.stop(now + 0.22);
    } else if (kind === "boom") {
      o.type = "sine"; o.frequency.setValueAtTime(80, now); o.frequency.exponentialRampToValueAtTime(28, now + 0.6);
      g.gain.setValueAtTime(0.4, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      o.start(now); o.stop(now + 0.72);
    } else if (kind === "cheer") {
      o.type = "triangle"; o.frequency.setValueAtTime(520, now); o.frequency.linearRampToValueAtTime(880, now + 0.25);
      g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      o.start(now); o.stop(now + 0.42);
    } else if (kind === "sparkle") {
      o.type = "sine"; o.frequency.setValueAtTime(980, now); o.frequency.exponentialRampToValueAtTime(1400, now + 0.12);
      g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      o.start(now); o.stop(now + 0.16);
    } else if (kind === "push") {
      o.type = "triangle"; o.frequency.setValueAtTime(180, now); o.frequency.exponentialRampToValueAtTime(70, now + 0.12);
      g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      o.start(now); o.stop(now + 0.15);
    }
  } catch {}
}

function startHum(ctx, master) {
  if (_st.humStarted || !ctx) return;
  _st.humStarted = true;
  const o1 = ctx.createOscillator(); const o2 = ctx.createOscillator();
  const g = ctx.createGain();
  o1.type = "sine"; o2.type = "sine";
  o1.frequency.value = 92; o2.frequency.value = 97.5;
  g.gain.value = 0.035;
  o1.connect(g); o2.connect(g); g.connect(master);
  o1.start(); o2.start();
  _w.hum = { o1, o2, g };
}

const SPELL_SOUNDS = [
  { key: "rose", kinds: ["spray", "perfume"], label: "Rose", icon: "🌹", file: "hp-sfx-rose.mp3", line: "Lumos-maş!" },
  { key: "heart", kinds: ["heal"], label: "Finger Heart", icon: "💛", file: "hp-sfx-heart.mp3", line: "Protego-ğğ!" },
  { key: "buket", kinds: ["broom"], label: "Buket", icon: "💐", file: "hp-sfx-buket.mp3", line: "Ekspelli-ayran-mus!" },
  { key: "donat", kinds: ["bleach"], label: "Donat", icon: "🍩", file: "hp-sfx-donat.mp3", line: "Sersemlet-mez misin!" },
  { key: "cay", kinds: ["tea"], label: "Çay", icon: "🍵", file: "hp-sfx-cay.mp3", line: "Demlius Maksimus!" },
  { key: "genius", kinds: ["dance"], label: "Genius", icon: "🧠", file: "hp-sfx-genius.mp3", line: "Halayus Oynamus!" },
  { key: "creature", kinds: ["attack-mop"], label: "100+", icon: "🐉", file: "hp-sfx-creature.mp3", line: "Ejderhus Gelirus!" },
  { key: "corgi", kinds: ["corgi", "rescue"], label: "Corgi", icon: "🐕", file: "hp-sfx-corgi.mp3", line: "Işık ruhu, kuzum!" },
  { key: "moneygun", kinds: ["attack-cart"], label: "Money Gun", icon: "☄️", file: "hp-sfx-moneygun.mp3", line: "Meteorus Yağmurus!" },
  { key: "kugu", kinds: ["swan-mess"], label: "Kuğu", icon: "🦢", file: "hp-sfx-kugu.mp3", line: "Dalgaa Kaldıraa!" },
  { key: "galaxy", kinds: ["attack-boss"], label: "Galaxy", icon: "🌌", file: "hp-sfx-galaxy.mp3", line: "Avada Kebabra!" },
  { key: "lion", kinds: ["chaos"], label: "Lion", icon: "🦁", file: "hp-sfx-lion.mp3", line: "Kazandık Kardeşiiim-us!" },
  { key: "nearwin", kinds: ["attack-store"], label: "5000+", icon: "💎", file: "hp-sfx-nearwin.mp3", line: "" },
];
const SPELL_BY_KIND = {};
for (const row of SPELL_SOUNDS) for (const k of row.kinds) SPELL_BY_KIND[k] = row;

const IDB_NAME = "hayri-pittik-sfx";
const IDB_STORE = "clips";
const _sfxMem = {
  dbp: null,
  defaults: new Map(), // key -> 'yes' | 'no' | Promise
  cache: new Map(),    // key -> { buffer, src, name }
  playing: [],         // { src, stop }
  pending: [],         // { key, buffer }
};

function openSfxDb() {
  if (_sfxMem.dbp) return _sfxMem.dbp;
  _sfxMem.dbp = new Promise((resolve, reject) => {
    if (!window.indexedDB) { resolve(null); return; }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return _sfxMem.dbp;
}

async function idbGet(key) {
  const db = await openSfxDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const r = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(key);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}
async function idbSet(key, val) {
  const db = await openSfxDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const r = db.transaction(IDB_STORE, "readwrite").objectStore(IDB_STORE).put(val, key);
      r.onsuccess = () => resolve(true);
      r.onerror = () => resolve(false);
    } catch { resolve(false); }
  });
}
async function idbDel(key) {
  const db = await openSfxDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const r = db.transaction(IDB_STORE, "readwrite").objectStore(IDB_STORE).delete(key);
      r.onsuccess = () => resolve(true);
      r.onerror = () => resolve(false);
    } catch { resolve(false); }
  });
}

async function probeDefaultFile(row) {
  if (_sfxMem.defaults.has(row.key)) return _sfxMem.defaults.get(row.key) === "yes";
  const p = (async () => {
    try {
      const res = await fetch("/" + row.file, { method: "HEAD", cache: "no-cache" });
      if (res.ok) { _sfxMem.defaults.set(row.key, "yes"); return true; }
    } catch {}
    try {
      const res = await fetch("/" + row.file, { method: "GET", headers: { Range: "bytes=0-1" }, cache: "no-cache" });
      if (res.ok) { _sfxMem.defaults.set(row.key, "yes"); return true; }
    } catch {}
    _sfxMem.defaults.set(row.key, "no");
    return false;
  })();
  _sfxMem.defaults.set(row.key, p.then((ok) => (ok ? "yes" : "no")));
  return p;
}

async function decodeClip(ctx, data) {
  const buf = data instanceof ArrayBuffer ? data : await data.arrayBuffer();
  return await ctx.decodeAudioData(buf.slice(0));
}

async function loadSpellBuffer(row) {
  const rec = sfxReady();
  if (!rec) return null;
  const { ctx } = rec;
  const over = await idbGet(row.key);
  if (over && over.blob) {
    const cached = _sfxMem.cache.get(row.key);
    if (cached && cached.src === "override" && cached.name === over.name) return cached.buffer;
    try {
      const buffer = await decodeClip(ctx, over.blob);
      _sfxMem.cache.set(row.key, { buffer, src: "override", name: over.name || "ozel.mp3" });
      return buffer;
    } catch { /* fall through to default */ }
  }
  const cached = _sfxMem.cache.get(row.key);
  if (cached && cached.src === "default") return cached.buffer;
  const has = await probeDefaultFile(row);
  if (!has) return null;
  try {
    const res = await fetch("/" + row.file, { cache: "force-cache" });
    if (!res.ok) return null;
    const buffer = await decodeClip(ctx, await res.arrayBuffer());
    _sfxMem.cache.set(row.key, { buffer, src: "default", name: row.file });
    return buffer;
  } catch { return null; }
}

function noiseBuf(ctx, dur, color = "white") {
  const n = Math.max(1, (ctx.sampleRate * dur) | 0);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (color === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    else if (color === "pink") { last = 0.98 * last + 0.02 * w; d[i] = last * 2.2 + w * 0.25; }
    else d[i] = w;
  }
  return buf;
}

function playTone(ctx, master, { type = "sine", freq = 440, endFreq, dur = 0.2, peak = 0.1, at = 0, q }) {
  const t0 = ctx.currentTime + (at || 0);
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, freq), t0);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function playNoise(ctx, master, { dur = 0.25, peak = 0.1, at = 0, type = "bandpass", freq = 800, endFreq, color = "white", q = 1.2 }) {
  const t0 = ctx.currentTime + (at || 0);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf(ctx, Math.max(dur, 0.05), color);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(Math.max(40, freq), t0);
  if (endFreq) f.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0); src.stop(t0 + dur + 0.02);
}

function playSpellEffect(key) {
  const rec = sfxReady();
  if (!rec) return;
  const { ctx, master } = rec;
  try {
    if (key === "rose") {
      playNoise(ctx, master, { dur: 0.28, peak: 0.1, type: "bandpass", freq: 1600, endFreq: 500, color: "pink", q: 0.8 });
      playTone(ctx, master, { type: "sine", freq: 980, endFreq: 1400, dur: 0.16, peak: 0.07, at: 0.05 });
    } else if (key === "heart") {
      playTone(ctx, master, { type: "triangle", freq: 523, dur: 0.22, peak: 0.08 });
      playTone(ctx, master, { type: "sine", freq: 784, dur: 0.3, peak: 0.07, at: 0.05 });
      playTone(ctx, master, { type: "sine", freq: 1046, dur: 0.35, peak: 0.05, at: 0.1 });
      playNoise(ctx, master, { dur: 0.2, peak: 0.04, type: "highpass", freq: 1800, color: "white" });
    } else if (key === "buket") {
      playNoise(ctx, master, { dur: 0.22, peak: 0.14, type: "bandpass", freq: 1400, endFreq: 280, color: "white", q: 1.4 });
      playTone(ctx, master, { type: "sawtooth", freq: 880, endFreq: 160, dur: 0.2, peak: 0.08 });
      playTone(ctx, master, { type: "square", freq: 240, endFreq: 80, dur: 0.12, peak: 0.04, at: 0.08 });
    } else if (key === "donat") {
      playTone(ctx, master, { type: "sine", freq: 220, endFreq: 160, dur: 0.45, peak: 0.08 });
      playTone(ctx, master, { type: "sine", freq: 233, endFreq: 150, dur: 0.45, peak: 0.07 });
      playNoise(ctx, master, { dur: 0.35, peak: 0.08, type: "lowpass", freq: 500, color: "pink" });
    } else if (key === "cay") {
      playTone(ctx, master, { type: "sine", freq: 784, dur: 0.1, peak: 0.06 });
      playTone(ctx, master, { type: "sine", freq: 988, dur: 0.12, peak: 0.05, at: 0.08 });
      playTone(ctx, master, { type: "sine", freq: 1174, dur: 0.14, peak: 0.04, at: 0.16 });
      playNoise(ctx, master, { dur: 0.28, peak: 0.045, type: "highpass", freq: 1400, color: "white", at: 0.04 });
    } else if (key === "genius") {
      [392, 494, 587, 698, 587].forEach((f, i) => {
        playTone(ctx, master, { type: i % 2 ? "triangle" : "square", freq: f, dur: 0.11, peak: 0.055, at: i * 0.1 });
      });
      playNoise(ctx, master, { dur: 0.3, peak: 0.03, type: "highpass", freq: 2000, color: "white" });
    } else if (key === "creature") {
      playTone(ctx, master, { type: "sawtooth", freq: 90, endFreq: 42, dur: 0.55, peak: 0.12 });
      playTone(ctx, master, { type: "square", freq: 58, endFreq: 30, dur: 0.6, peak: 0.07 });
      playNoise(ctx, master, { dur: 0.55, peak: 0.16, type: "bandpass", freq: 220, endFreq: 80, color: "brown", q: 0.7 });
    } else if (key === "corgi") {
      playTone(ctx, master, { type: "sine", freq: 620, endFreq: 980, dur: 0.2, peak: 0.08 });
      playTone(ctx, master, { type: "triangle", freq: 1240, endFreq: 1600, dur: 0.18, peak: 0.05, at: 0.06 });
      playNoise(ctx, master, { dur: 0.22, peak: 0.07, type: "bandpass", freq: 1800, endFreq: 900, color: "pink" });
    } else if (key === "moneygun") {
      [0, 0.14, 0.28].forEach((at, i) => {
        playTone(ctx, master, { type: "sine", freq: 110 - i * 22, endFreq: 36, dur: 0.32, peak: 0.22 - i * 0.04, at });
        playNoise(ctx, master, { dur: 0.28, peak: 0.14, type: "lowpass", freq: 300, color: "brown", at });
      });
    } else if (key === "kugu") {
      playNoise(ctx, master, { dur: 0.7, peak: 0.18, type: "lowpass", freq: 420, endFreq: 90, color: "brown", q: 0.5 });
      playTone(ctx, master, { type: "sine", freq: 70, endFreq: 32, dur: 0.7, peak: 0.2 });
      playTone(ctx, master, { type: "triangle", freq: 180, endFreq: 60, dur: 0.45, peak: 0.08, at: 0.1 });
    } else if (key === "galaxy") {
      playNoise(ctx, master, { dur: 0.85, peak: 0.22, type: "lowpass", freq: 200, endFreq: 60, color: "brown" });
      playTone(ctx, master, { type: "sine", freq: 55, endFreq: 24, dur: 0.8, peak: 0.32 });
      playNoise(ctx, master, { dur: 0.35, peak: 0.12, type: "highpass", freq: 2000, color: "white", at: 0.08 });
      playTone(ctx, master, { type: "sawtooth", freq: 240, endFreq: 70, dur: 0.28, peak: 0.06, at: 0.12 });
    } else if (key === "lion") {
      playTone(ctx, master, { type: "sawtooth", freq: 130, endFreq: 80, dur: 0.35, peak: 0.12 });
      playTone(ctx, master, { type: "triangle", freq: 196, dur: 0.4, peak: 0.1, at: 0.08 });
      playTone(ctx, master, { type: "triangle", freq: 262, dur: 0.5, peak: 0.09, at: 0.16 });
      playTone(ctx, master, { type: "sine", freq: 50, endFreq: 28, dur: 0.7, peak: 0.24, at: 0.1 });
      playNoise(ctx, master, { dur: 0.5, peak: 0.14, type: "lowpass", freq: 250, color: "brown", at: 0.08 });
    } else if (key === "nearwin") {
      playTone(ctx, master, { type: "sine", freq: 80, endFreq: 40, dur: 0.6, peak: 0.26 });
      playTone(ctx, master, { type: "triangle", freq: 330, endFreq: 520, dur: 0.45, peak: 0.08 });
      playNoise(ctx, master, { dur: 0.5, peak: 0.12, type: "lowpass", freq: 200, color: "brown" });
    } else {
      playNoise(ctx, master, { dur: 0.22, peak: 0.1, type: "bandpass", freq: 900, endFreq: 300, color: "pink" });
      playTone(ctx, master, { type: "triangle", freq: 200, endFreq: 80, dur: 0.18, peak: 0.07 });
    }
  } catch {}
}

function startVoice(buffer, key) {
  const rec = sfxReady();
  if (!rec || !buffer) return;
  const { ctx, master } = rec;
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = 0.95;
  src.buffer = buffer;
  src.connect(g); g.connect(master);
  const entry = { src, key, stop() { try { src.stop(); } catch {} } };
  const done = () => {
    const i = _sfxMem.playing.indexOf(entry);
    if (i >= 0) _sfxMem.playing.splice(i, 1);
    const next = _sfxMem.pending.shift();
    if (next) startVoice(next.buffer, next.key);
  };
  src.onended = done;
  try { src.start(); } catch { return; }
  _sfxMem.playing.push(entry);
}

function enqueueVoice(key, buffer, { force = false } = {}) {
  if (!buffer) return;
  if (force && _sfxMem.playing.length >= 2) {
    const old = _sfxMem.playing.shift();
    old?.stop?.();
  }
  if (_sfxMem.playing.length >= 2) {
    if (_sfxMem.pending.length >= 3) _sfxMem.pending.shift();
    _sfxMem.pending.push({ key, buffer });
    return;
  }
  startVoice(buffer, key);
}

async function playSpellSound(keyOrKind, opts = {}) {
  const row = SPELL_SOUNDS.find((r) => r.key === keyOrKind) || SPELL_BY_KIND[keyOrKind];
  if (!row) return;
  if (opts.unlock && _hooks.sfx?.unlock) {
    try { await _hooks.sfx.unlock(); } catch {}
  }
  if (!sfxReady()) return;
  playSpellEffect(row.key);
  const buf = await loadSpellBuffer(row);
  if (buf) enqueueVoice(row.key, buf, { force: !!opts.test });
}

function playGiftSpell(kind) {
  const row = SPELL_BY_KIND[kind];
  if (row) playSpellSound(row.key);
  else {
    // unclassified small gift (rose-like fallback)
    playSpellEffect("rose");
  }
}

async function setSpellClip(key, file) {
  if (!file) return false;
  const row = SPELL_SOUNDS.find((r) => r.key === key);
  if (!row) return false;
  const rec = { name: file.name || "ozel.mp3", type: file.type || "audio/mpeg", blob: file, savedAt: Date.now() };
  const ok = await idbSet(key, rec);
  _sfxMem.cache.delete(key);
  return ok;
}

async function clearSpellClip(key) {
  await idbDel(key);
  _sfxMem.cache.delete(key);
  return true;
}

async function clipStatus(row) {
  const over = await idbGet(row.key);
  const hasDefault = await probeDefaultFile(row);
  if (over && over.blob) return { kind: "override", name: over.name || "özel.mp3", hasDefault };
  if (hasDefault) return { kind: "default", name: row.file, hasDefault };
  return { kind: "none", name: "", hasDefault: false };
}

async function renderSpellSettings(box) {
  if (!box) return;
  box.innerHTML = "";
  for (const row of SPELL_SOUNDS) {
    const st = await clipStatus(row);
    const el = document.createElement("div");
    el.className = "spell-sfx-row";
    const clipLabel = st.kind === "override"
      ? `Özel: ${st.name}`
      : st.kind === "default"
        ? st.name
        : "Yok (sadece efekt)";
    el.innerHTML = `
      <div class="spell-sfx-meta">
        <strong>${row.icon} ${row.label}</strong>
        ${row.line ? `<em>${escapeHtml(row.line)}</em>` : ""}
        <span class="spell-sfx-file" data-clip>${escapeHtml(clipLabel)}</span>
      </div>
      <div class="spell-sfx-actions">
        <button type="button" class="test-btn" data-spell-test="${row.key}">Çal</button>
        <label class="test-btn spell-sfx-upload">Yükle
          <input type="file" accept="audio/mpeg,audio/mp3,audio/ogg,audio/wav,.mp3,.ogg,.wav" data-spell-file="${row.key}" hidden />
        </label>
        <button type="button" class="test-btn ghost-mini" data-spell-reset="${row.key}" ${st.kind === "override" ? "" : "hidden"}>Sıfırla</button>
      </div>`;
    box.appendChild(el);
  }
  if (!box.dataset.bound) {
    box.dataset.bound = "1";
    box.addEventListener("click", async (e) => {
      const test = e.target.closest("[data-spell-test]");
      if (test) {
        e.preventDefault();
        playSpellSound(test.getAttribute("data-spell-test"), { unlock: true, test: true });
        return;
      }
      const reset = e.target.closest("[data-spell-reset]");
      if (reset) {
        e.preventDefault();
        await clearSpellClip(reset.getAttribute("data-spell-reset"));
        await renderSpellSettings(box);
      }
    });
    box.addEventListener("change", async (e) => {
      const inp = e.target.closest("[data-spell-file]");
      if (!inp || !inp.files || !inp.files[0]) return;
      await setSpellClip(inp.getAttribute("data-spell-file"), inp.files[0]);
      inp.value = "";
      await renderSpellSettings(box);
    });
  }
}

/* -------------------- gameplay -------------------- */
function viewerOf(name) {
  const key = normUser(name).toLowerCase();
  let v = _st.viewers.get(key);
  if (!v) { v = { name: normUser(name), team: "", diamonds: 0, likes: 0, comments: 0, power: 0 }; _st.viewers.set(key, v); }
  return v;
}

function teamCount(team) { return _st.supporters.filter((s) => s.team === team).length; }

function smallerTeam() { return teamCount(HAYRI) <= teamCount(VOLDIS) ? HAYRI : VOLDIS; }

function parseTeam(text) {
  const k = foldTr(text);
  if (/(^|\s)(hayri|hayrii)(\s|$|[!.?,])/.test(" " + k + " ")) return HAYRI;
  if (/(^|\s)(voldis|voldiş|voldish|voldi)(\s|$|[!.?,])/.test(" " + k + " ")) return VOLDIS;
  return null;
}

function isAttackCmd(text) {
  const k = foldTr(text);
  return /(^|\s)saldir(i|sin)?(\s|$|[!.?,])/.test(" " + k + " ");
}

function joinTeam(user, team, bubble) {
  const name = normUser(user);
  let s = _st.supporters.find((x) => x.name.toLowerCase() === name.toLowerCase());
  let isNew = false;
  if (!s) {
    s = { name, team, slot: _st.supporters.filter((x) => x.team === team).length, power: 0, lastAtk: 0, castT: 0, sprite: null };
    _st.supporters.push(s);
    isNew = true;
  } else if (s.team !== team) {
    s.team = team;
    if (s.sprite) refreshNameSprite(s.sprite, s.name, team);
  }
  const v = viewerOf(name);
  v.team = team;
  showBanner((team === HAYRI ? "🔴 " : "🟢 ") + `@${name} ${team === HAYRI ? "Hayri" : "Voldiş"} takımına katıldı`);
  pushFeed(`<b>@${name}</b> ${team === HAYRI ? "Hayri" : "Voldiş"} tarafında`);
  sfxPlay("cheer");
  if (isNew) { try { spawnJoinPop(team, s.slot); } catch {} }
  return s;
}

function ensureJoined(user) {
  const name = normUser(user);
  let s = _st.supporters.find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (s) return s;
  return joinTeam(name, smallerTeam());
}

function pushClash(team, amount, reason) {
  if (_st.ko) return;
  const enemy = team === HAYRI ? VOLDIS : HAYRI;
  let amt = amount;
  if (_st.shieldT[enemy] > 0) amt *= 0.32;
  _st.vel += team === HAYRI ? amt : -amt;
  _st.power[team] += Math.abs(amt) * 10;
  const sfxKind = Math.abs(amt) > 0.2 ? "crackle" : "push";
  sfxPlay(sfxKind);
  if (Math.abs(amt) > 0.12) _st.shake = Math.max(_st.shake, Math.min(0.35, Math.abs(amt) * 0.4));
}

function applyGift(user, resolved) {
  const s = ensureJoined(user);
  const team = s.team;
  const kind = resolved.kind;
  const d = resolved.diamonds || 0;
  viewerOf(user).diamonds += d;
  viewerOf(user).power += d;
  s.power += d;
  s.castT = 0.6;
  playGiftSpell(kind);
  playHero(team, "punch", 0.08);
  playHero(team === HAYRI ? VOLDIS : HAYRI, "hit", 0.1);
  try { spawnGiftProp(kind, team); } catch {}
  const comboAmt = kind === "chaos" ? 1 : kind === "attack-boss" ? 0.72 : kind === "swan-mess" ? 0.52 : kind === "attack-cart" ? 0.36 : kind === "corgi" || kind === "rescue" ? 0.32 : kind === "attack-mop" || kind === "broom" ? 0.22 : d >= 15 ? 0.1 : 0.05;
  try { markCombo(team, comboAmt); } catch {}

  if (kind === "heal") {
    _st.shieldT[team] = Math.max(_st.shieldT[team], 6);
    showBanner(`🛡️ @${s.name} kalkan açtı!`);
    pushFeed(`<b>@${s.name}</b> kalkan`);
  } else if (kind === "broom") {
    pushClash(team, 0.22, "ekspell");
    showBanner(`✨ Ekspelliyarmus! @${s.name}`);
    spawnWave(team);
  } else if (kind === "bleach") {
    _st.blindT[team === HAYRI ? VOLDIS : HAYRI] = 5;
    showBanner(`🙈 @${s.name} rakibi kör etti`);
  } else if (kind === "tea") {
    _st.vel *= 0.45;
    _st.clash *= 0.92;
    _st.shieldT[team] = Math.max(_st.shieldT[team], 4);
    showBanner(`🍵 @${s.name} dayanıklılık verdi`);
  } else if (kind === "dance") {
    _st.danceT = 8;
    showBanner(`💃 Dans! @${s.name}`);
    pushFeed(`<b>@${s.name}</b> takımı dansa kaldırdı`);
  } else if (kind === "attack-mop") {
    pushClash(team, 0.2, "creature");
    spawnCreature(team);
    showBanner(`🐉 @${s.name} yaratık çağırdı`);
  } else if (kind === "corgi" || kind === "rescue") {
    pushClash(team, 0.32, "lightSpirit");
    spawnLightSpirit(team);
    showBanner(`✨ @${s.name} ışık ruhunu saldı`);
  } else if (kind === "attack-cart") {
    pushClash(team, 0.36, "meteor");
    spawnMeteors(team);
    showBanner(`☄️ Meteor yağmuru! @${s.name}`);
  } else if (kind === "swan-mess") {
    pushClash(team, 0.52, "wave");
    spawnWave(team);
    showBanner(`🌊 DEV DALGA! @${s.name}`);
  } else if (kind === "attack-boss") {
    pushClash(team, 0.72, "ult");
    _st.flash = 1;
    _st.shake = 0.5;
    spawnWave(team); spawnMeteors(team);
    showBanner(`🌌 NİHAİ BÜYÜ! @${s.name}`);
  } else if (kind === "attack-store") {
    const sign = team === HAYRI ? 1 : -1;
    _st.clash = sign * Math.max(Math.abs(_st.clash), 0.78);
    _st.vel = sign * 0.35;
    _st.flash = 0.8;
    showBanner(`💎 Yakın zafer dalgası! @${s.name}`);
  } else if (kind === "chaos") {
    instantWin(team, s.name);
    return;
  } else {
    // rose / spray / perfume / diamond fallback already classified
    const amt = d >= 100 ? 0.18 + Math.min(0.4, d / 2500) : d >= 15 ? 0.1 : 0.045;
    pushClash(team, amt, "gift");
    showBanner(`${resolved.icon || "🎁"} @${s.name} ${resolved.name || "hediye"}`);
  }
  pushFeed(`<b>@${s.name}</b> ${resolved.icon || "🎁"} ${escapeHtml(resolved.name || "hediye")} (${d})`);
}

function instantWin(team, mvp) {
  const sign = team === HAYRI ? 1 : -1;
  _st.clash = sign * 0.95;
  _st.vel = sign * 0.2;
  triggerKo(team, mvp);
}

function mvpOf(team) {
  let best = null, p = -1;
  for (const s of _st.supporters) {
    if (s.team !== team) continue;
    if ((s.power || 0) > p) { p = s.power || 0; best = s.name; }
  }
  return best;
}

function triggerKo(team, mvpName) {
  if (_st.ko) return;
  const mvp = mvpName || mvpOf(team) || "—";
  _st.ko = { team, mvp, t: 0 };
  _st.wins[team] += 1;
  _st.slow = 0.28;
  _st.shake = 0.7;
  _st.flash = 1;
  playHero(team, "victory", 0.15);
  playHero(team === HAYRI ? VOLDIS : HAYRI, "death", 0.12);
  sfxPlay("boom");
  sfxPlay("cheer");
  const title = team === HAYRI ? "HAYRİ KAZANDI!" : "VOLDİŞ KAZANDI!";
  showBanner(`💥 ${title}  MVP: @${mvp}`, true);
  pushFeed(`<b>${title}</b> MVP @${mvp}`);
  const winEl = document.getElementById("hpWinTitle");
  const mvpEl = document.getElementById("hpWinMvp");
  const overlay = document.getElementById("hpWinOverlay");
  if (winEl) winEl.textContent = title;
  if (mvpEl) mvpEl.textContent = `MVP: @${mvp}`;
  if (overlay) overlay.hidden = false;
  const hayriW = document.getElementById("hpWinsH");
  const voldW = document.getElementById("hpWinsV");
  if (hayriW) hayriW.textContent = String(_st.wins.hayri);
  if (voldW) voldW.textContent = String(_st.wins.voldis);
}

function nextRound() {
  const overlay = document.getElementById("hpWinOverlay");
  if (overlay) overlay.hidden = true;
  _st.ko = null;
  _st.clash = 0;
  _st.vel = 0;
  _st.power.hayri = 0;
  _st.power.voldis = 0;
  _st.roundT = ROUND_SEC;
  _st.roundN += 1;
  _st.slow = 1;
  _st.shieldT.hayri = _st.shieldT.voldis = 0;
  _st.blindT.hayri = _st.blindT.voldis = 0;
  playHero(HAYRI, "idle", 0.2);
  playHero(VOLDIS, "idle", 0.2);
  showBanner(`Raunt ${_st.roundN} başladı`);
}

function checkWin() {
  if (_st.ko) return;
  if (_st.clash >= WIN_AT) triggerKo(HAYRI);
  else if (_st.clash <= -WIN_AT) triggerKo(VOLDIS);
}

/* -------------------- HUD -------------------- */
function showBanner(text, attack) {
  const el = document.getElementById("hpBanner");
  if (!el) return;
  el.hidden = false;
  el.textContent = text;
  el.classList.toggle("attack", !!attack);
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
  _st.bannerT = 2.8;
}
function pushFeed(html) {
  const feed = document.getElementById("hpFeed");
  if (!feed) return;
  const item = document.createElement("div");
  item.className = "item";
  item.innerHTML = html;
  feed.prepend(item);
  while (feed.children.length > 3) feed.lastChild.remove();
}

function formatTime(s) {
  s = Math.max(0, Math.ceil(s));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

function updateHud(dt) {
  _st.guideT += dt;
  if (_st.guideT > 4) { _st.guideT = 0; _st.guideI = (_st.guideI + 1) % GUIDE.length; }
  const body = document.getElementById("hpGuideBody");
  if (body) body.innerHTML = GUIDE[_st.guideI];

  const chip = document.getElementById("hpRoundChip");
  if (chip) chip.textContent = _st.ko ? "K.O." : `Raunt ${_st.roundN} · ${formatTime(_st.roundT)}`;

  const marker = document.getElementById("hpMarker");
  if (marker) marker.style.left = `${50 + _st.clash * 42}%`;
  const hFill = document.getElementById("hpFillH");
  const vFill = document.getElementById("hpFillV");
  // fills grow from center
  const t = (_st.clash + 1) / 2;
  if (hFill) hFill.style.width = `${t * 50}%`;
  if (vFill) { vFill.style.width = `${(1 - t) * 50}%`; }

  const hp = document.getElementById("hpPowerH");
  const vp = document.getElementById("hpPowerV");
  if (hp) hp.textContent = String(Math.round(_st.power.hayri));
  if (vp) vp.textContent = String(Math.round(_st.power.voldis));
  const hc = document.getElementById("hpCountH");
  const vc = document.getElementById("hpCountV");
  if (hc) hc.textContent = String(teamCount(HAYRI));
  if (vc) vc.textContent = String(teamCount(VOLDIS));
  const hayriW = document.getElementById("hpWinsH");
  const voldW = document.getElementById("hpWinsV");
  if (hayriW) hayriW.textContent = String(_st.wins.hayri);
  if (voldW) voldW.textContent = String(_st.wins.voldis);

  const sh = document.getElementById("hpShieldH");
  const sv = document.getElementById("hpShieldV");
  if (sh) sh.hidden = !(_st.shieldT.hayri > 0);
  if (sv) sv.hidden = !(_st.shieldT.voldis > 0);

  const tops = document.getElementById("hpTopList");
  if (tops && (_st.t * 2 | 0) % 2 === 0) {
    const rows = [..._st.supporters].sort((a, b) => (b.power || 0) - (a.power || 0)).slice(0, 4);
    tops.innerHTML = rows.length
      ? rows.map((s) => `<li><span class="${s.team === HAYRI ? "h" : "v"}">${s.team === HAYRI ? "H" : "V"}</span> @${escapeHtml(s.name)} <b>${Math.round(s.power || 0)}</b></li>`).join("")
      : "<li class='muted'>Henüz kimse katılmadı</li>";
  }

  if (_st.bannerT > 0) {
    _st.bannerT -= dt;
    if (_st.bannerT <= 0) {
      const el = document.getElementById("hpBanner");
      if (el) el.hidden = true;
    }
  }
  const flash = document.getElementById("hpFlash");
  if (flash) {
    flash.style.opacity = String(Math.max(0, _st.flash));
  }
}

/* -------------------- update / render -------------------- */
function updateHeroes(dt) {
  const h = _w.heroes.hayri, v = _w.heroes.voldis;
  const clash = _st.clash;
  const step = clash * 0.85;
  const bobH = Math.sin(_st.t * 2.4) * 0.05;
  const bobV = Math.sin(_st.t * 2.4 + 1.1) * 0.05;
  const lean = clash * 0.18;
  if (h) {
    const hx = -HERO_X + step;
    h.position.set(hx, (_st.ko?.team === VOLDIS ? Math.min(0, 0.05 - _st.ko.t * 0.55) : 0) + bobH, 0);
    h.rotation.y = Math.PI / 2 + Math.sin(_st.t * 1.6) * 0.05;
    h.rotation.z = -lean + (_st.ko?.team === VOLDIS ? Math.min(1.2, _st.ko.t * 0.8) : 0);
    const body = h.userData.body || h;
    body.userData.anim?.update(dt);
    if (h.userData.scarfTail) h.userData.scarfTail.rotation.z = -0.35 + Math.sin(_st.t * 3.4) * 0.22;
    if (h.userData.cape) h.userData.cape.rotation.x = 0.18 + Math.sin(_st.t * 2.2) * 0.08;
  }
  if (v) {
    const vx = HERO_X + step;
    v.position.set(vx, (_st.ko?.team === HAYRI ? Math.min(0, 0.05 - _st.ko.t * 0.55) : 0) + bobV, 0);
    v.rotation.y = -Math.PI / 2 + Math.sin(_st.t * 1.6 + 1) * 0.05;
    v.rotation.z = -lean + (_st.ko?.team === HAYRI ? -Math.min(1.2, _st.ko.t * 0.8) : 0);
    const body = v.userData.body || v;
    body.userData.anim?.update(dt);
    const pans = v.userData.robePanels || [];
    pans.forEach((pan, i) => { pan.rotation.x = 0.12 + Math.sin(_st.t * 2.6 + i) * 0.16; });
  }
}

function updateBeams(dt) {
  ensureBattleFx();
  const a = wandTipWorld(HAYRI);
  const b = wandTipWorld(VOLDIS);
  const t = (_st.clash + 1) / 2;
  const clash = a.clone().lerp(b, t);
  clash.y += Math.sin(_st.t * 14) * 0.07;
  const pulse = 0.35 * Math.sin(_st.t * 16);
  placeBeam(_w.beams.hayri, a, clash, 2.5 + Math.max(0, _st.clash) * 1.1 + pulse);
  placeBeam(_w.beams.voldis, b, clash, 2.5 + Math.max(0, -_st.clash) * 1.1 + pulse);
  // scrolling lightning
  for (const beam of [_w.beams.hayri, _w.beams.voldis]) {
    const mat = beam?.material;
    if (mat?.map) { mat.map.offset.y = (_st.t * 2.4) % 1; mat.map.needsUpdate = true; }
    if (mat?.emissiveIntensity != null) mat.emissiveIntensity = 0.9 + 0.5 * Math.abs(Math.sin(_st.t * 18));
  }
  if (_w.clashOrb) {
    _w.clashOrb.position.copy(clash);
    const s = 1.25 + Math.abs(_st.vel) * 1.4 + 0.35 * Math.sin(_st.t * 20);
    _w.clashOrb.scale.setScalar(s);
    const col = new THREE.Color().lerpColors(new THREE.Color(0x66ff99), new THREE.Color(0xff5533), t);
    _w.clashOrb.material.color.copy(col);
    if (_w.clashOrb.material.emissive) _w.clashOrb.material.emissive.copy(col);
  }
  if (_w.clashHalo) {
    _w.clashHalo.position.copy(clash);
    _w.clashHalo.scale.setScalar(4.2 + Math.abs(_st.vel) * 1.4 + 0.4 * Math.sin(_st.t * 12));
  }
  if (_w.clashLight) {
    _w.clashLight.position.copy(clash);
    _w.clashLight.color.set(t > 0.5 ? 0xff8855 : 0x77ffaa);
    _w.clashLight.intensity = 3.0 + Math.abs(_st.vel) * 1.6 + 0.6 * Math.abs(Math.sin(_st.t * 10));
  }
  if (_w.beamLightH) {
    _w.beamLightH.position.set(a.x, Math.max(0.6, a.y), a.z);
    _w.beamLightH.intensity = 1.2 + Math.max(0, _st.clash) * 0.8;
    _w.beamLightV.position.set(b.x, Math.max(0.6, b.y), b.z);
    _w.beamLightV.intensity = 1.2 + Math.max(0, -_st.clash) * 0.8;
  }
  if (_w.groundGlow) {
    _w.groundGlow.position.set(clash.x, 0.035, clash.z);
    const gs = 1.0 + Math.min(0.45, Math.abs(_st.vel) * 0.8) + 0.08 * Math.sin(_st.t * 10);
    _w.groundGlow.scale.set(gs, gs, 1);
    _w.groundGlow.material.opacity = 0.14 + Math.min(0.1, Math.abs(_st.vel) * 0.2);
    const col = new THREE.Color().lerpColors(new THREE.Color(0x88ffaa), new THREE.Color(0xffc090), t);
    _w.groundGlow.material.color.copy(col);
  }
  if (_w.heroGlow) {
    const h = _w.heroes.hayri, v = _w.heroes.voldis;
    if (h) { _w.heroGlow.hayri.position.set(h.position.x, 0.03, h.position.z); _w.heroGlow.hayri.material.opacity = 0.14 + 0.04 * Math.sin(_st.t * 4); }
    if (v) { _w.heroGlow.voldis.position.set(v.position.x, 0.03, v.position.z); _w.heroGlow.voldis.material.opacity = 0.14 + 0.04 * Math.sin(_st.t * 4 + 1); }
  }
  // moving sun target / shadow follow clash so the shadow is not static
  if (_w.sun?.target) {
    _w.sun.target.position.set(clash.x * 0.4, 1, clash.z);
    _w.sun.target.updateMatrixWorld();
  }
  if (Math.random() < 0.95) emitSpark(clash.x, clash.y, clash.z, 1.4 + Math.abs(_st.vel) * 2.2);
  if (Math.random() < 0.7) {
    const u = Math.random();
    const pnt = a.clone().lerp(clash, u);
    emitSpark(pnt.x, pnt.y, pnt.z, 0.7);
  }
  if (Math.random() < 0.7) {
    const u = Math.random();
    const pnt = b.clone().lerp(clash, u);
    emitSpark(pnt.x, pnt.y, pnt.z, 0.7);
  }
  // debris bursts
  if (Math.random() < 0.35) {
    const arr = _w.dustData;
    for (const d of arr) if (d.life <= 0) {
      d.life = rand(0.4, 1.1); d.x = clash.x + rand(-0.4, 0.4); d.y = 0.1; d.z = clash.z + rand(-0.4, 0.4);
      d.vy = rand(0.4, 1.6); d.s = rand(0.08, 0.22); break;
    }
  }
  if (Math.random() < 0.035) addScorch(clash.x + rand(-0.25, 0.25), clash.z + rand(-0.35, 0.35));

  const sparks = _w.sparkData;
  let n = 0;
  for (const s of sparks) {
    if (s.life <= 0) continue;
    s.life -= dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    s.vy -= 4 * dt;
    setInst(_w.sparks, n, s.x, s.y, s.z, s.s, s.s, s.s);
    n++;
  }
  commitInst(_w.sparks, n);

  if (_w.dust && _w.dustData) {
    let dn = 0;
    for (const d of _w.dustData) {
      if (d.life <= 0) continue;
      d.life -= dt;
      d.y += d.vy * dt;
      d.x += Math.sin((_st.t + d.z) * 6) * dt * 0.3;
      setInst(_w.dust, dn++, d.x, d.y, d.z, d.s, d.s * 1.2, d.s);
    }
    commitInst(_w.dust, dn);
  }
  if (_w.levi && _w.leviData) {
    let ln = 0;
    for (const d of _w.leviData) {
      const ang = d.a + _st.t * d.sp;
      const x = clash.x + Math.cos(ang) * d.r;
      const z = clash.z + Math.sin(ang) * d.r * 0.7;
      const y = d.y + Math.sin(_st.t * 2.2 + d.a) * 0.25;
      setInst(_w.levi, ln++, x, y, z, d.s, d.s, d.s, _st.t * 2, ang, _st.t);
    }
    commitInst(_w.levi, ln);
  }
  if (_w.scorch && _w.scorchData) {
    let sn = 0;
    for (const s of _w.scorchData) {
      setInst(_w.scorch, sn++, s.x, 0.025, s.z, s.s, s.s, 1, -Math.PI / 2, s.a, 0);
    }
    commitInst(_w.scorch, sn);
  }

  // shield bubbles
  if (_w.shieldMesh) {
    for (const team of [HAYRI, VOLDIS]) {
      const on = _st.shieldT[team] > 0;
      const m = _w.shieldMesh[team];
      m.visible = on;
      if (on) {
        const hero = _w.heroes[team];
        if (hero) m.position.set(hero.position.x, 1.15, hero.position.z);
        const pulse = 1 + 0.06 * Math.sin(_st.t * 8);
        m.scale.setScalar(pulse);
        m.material.opacity = 0.18 + 0.1 * Math.sin(_st.t * 6);
        m.rotation.y = _st.t * 0.8;
      }
    }
  }
  // blind = dark smoke cloud on enemy head
  if (_w.blindSmoke) {
    for (const team of [HAYRI, VOLDIS]) {
      const on = _st.blindT[team] > 0;
      const hero = _w.heroes[team];
      _w.blindSmoke[team].forEach((s, i) => {
        s.visible = on;
        if (!on || !hero) return;
        const ang = _st.t * 1.8 + i * 1.2;
        s.position.set(hero.position.x + Math.cos(ang) * 0.25, 1.7 + Math.sin(_st.t * 3 + i) * 0.15, hero.position.z + Math.sin(ang) * 0.2);
        s.scale.setScalar(0.8 + 0.4 * Math.sin(_st.t * 4 + i));
        s.material.opacity = 0.4 + 0.2 * Math.sin(_st.t * 5 + i);
      });
    }
  }

  if (_w.floats) {
    const keep = [];
    for (const f of _w.floats) {
      f.t += dt;
      f.mesh.position.y += dt * 0.9;
      f.mesh.material.opacity = Math.max(0, 1 - f.t / f.life);
      if (f.t < f.life) keep.push(f);
      else {
        _w.scene.remove(f.mesh);
        f.mesh.material.map?.dispose();
        f.mesh.material.dispose();
      }
    }
    _w.floats = keep;
  }
}

function updateCamera(dt) {
  const cam = _w.camera;
  const tension = Math.min(1, Math.abs(_st.clash) / 0.7);
  const breathe = Math.sin(_st.t * 0.7) * 0.12 + Math.sin(_st.t * 0.23) * 0.06;
  const sway = Math.sin(_st.t * 0.45) * 0.18;
  const clashPull = _st.clash * 0.35;
  // push-in toward the winning side as tension rises
  const push = 1 - tension * 0.22;
  const shake = _st.shake;
  const sx = shake ? (Math.random() - 0.5) * shake * 0.85 : 0;
  const sy = shake ? (Math.random() - 0.5) * shake * 0.7 : 0;
  const sz = shake ? (Math.random() - 0.5) * shake * 0.4 : 0;
  const base = _w.camBase;
  const tgt = _w.camTarget;
  cam.position.set(
    base.x * push + clashPull * 0.9 + sway + sx,
    base.y * (0.96 + tension * 0.02) + breathe + sy,
    base.z * push + sz
  );
  cam.lookAt(tgt.x + clashPull * 0.8, tgt.y + breathe * 0.15, tgt.z);
  _st.shake = Math.max(0, _st.shake - dt * 2.4);
}


function updateAtmosphere(dt) {
  if (_w.smokes) {
    for (const s of _w.smokes) {
      const u = s.userData;
      s.position.x = u.ox + Math.sin(_st.t * u.sp + u.ph) * 0.35;
      s.position.y = u.oy + (_st.t * u.sp * 0.4 + u.ph) % 2.2;
      s.material.opacity = 0.12 + 0.08 * Math.sin(_st.t * 0.6 + u.ph);
      s.material.rotation = (_st.t * 0.15 + u.ph);
    }
  }
  if (_w.emberData && _w.embers) {
    let n = 0;
    for (const e of _w.emberData) {
      e.life += dt;
      e.y += e.vy * dt;
      e.x += Math.sin(e.life * 2 + e.z) * dt * 0.15;
      if (e.y > 3.6 || e.life > 4) {
        e.y = 0.05; e.x = rand(-4, 4); e.z = rand(-6, 4); e.life = 0; e.vy = rand(0.25, 0.9);
      }
      setInst(_w.embers, n++, e.x, e.y, e.z, e.s, e.s, e.s);
    }
    commitInst(_w.embers, n);
  }
}

function tickDemo(dt) {
  if (!_st.autoDemo) return;
  _st.demoT -= dt;
  if (_st.demoT > 0) return;
  _st.demoT = rand(0.7, 1.6);
  const users = ["zeyd", "elif", "mert", "nisa", "can", "ece"];
  const u = users[(Math.random() * users.length) | 0];
  const roll = Math.random();
  if (roll < 0.25) HayriGame.onChat({ user: u, comment: Math.random() < 0.5 ? "hayri" : "voldiş" });
  else if (roll < 0.45) HayriGame.onLike({ user: u, count: 4 + ((Math.random() * 12) | 0) });
  else if (roll < 0.6) HayriGame.onChat({ user: u, comment: "saldır" });
  else if (roll < 0.75) HayriGame.onGift({ user: u, giftName: "Rose", value: 1, diamonds: 1 });
  else if (roll < 0.85) HayriGame.onGift({ user: u, giftName: "Buket", value: 20, diamonds: 20 });
  else if (roll < 0.93) HayriGame.onGift({ user: u, giftName: "Genius", value: 50, giftId: 13523, diamonds: 50 });
  else HayriGame.onGift({ user: u, giftName: "Donat", value: 30, diamonds: 30 });
}

function update(dt) {
  if (!_st.active || !_st.ready) return;
  const raw = dt;
  dt = raw * _st.slow;
  _st.t += dt;
  if (!_st.ko) {
    _st.roundT -= raw; // real time for the clock
    if (_st.roundT <= 0) {
      _st.roundT = 0;
      if (_st.clash > 0.04) triggerKo(HAYRI);
      else if (_st.clash < -0.04) triggerKo(VOLDIS);
      else { _st.roundT = 20; showBanner("Uzatma! 20 sn"); }
    }
  }
  _st.shieldT.hayri = Math.max(0, _st.shieldT.hayri - dt);
  _st.shieldT.voldis = Math.max(0, _st.shieldT.voldis - dt);
  _st.blindT.hayri = Math.max(0, _st.blindT.hayri - dt);
  _st.blindT.voldis = Math.max(0, _st.blindT.voldis - dt);
  _st.danceT = Math.max(0, _st.danceT - dt);
  _st.flash = Math.max(0, _st.flash - raw * 1.4);

  if (!_st.ko) {
    _st.clash += _st.vel * dt;
    _st.clash = clamp(_st.clash, -1, 1);
    _st.vel *= Math.exp(-1.8 * dt);
    // slight pressure from standing power
    _st.vel += (_st.power.hayri - _st.power.voldis) * 0.00015 * dt;
    checkWin();
  } else {
    _st.ko.t += raw;
    _st.slow = lerp(_st.slow, 1, raw * 0.35);
    if (_st.ko.t > 4.2) nextRound();
  }

  updateHeroes(dt);
  updateBeams(dt);
  syncSupporters(dt);
  updateFx(dt);
  updateAtmosphere(dt);
  updateCamera(raw);
  updateHud(raw);
  tickDemo(raw);
  startBattleMusic();
  startCrackleLoop();
  sfxPlay("hum");

  if (_w.composer && _hooks.getQuality().id !== "dusuk") _w.composer.render();
  else _w.renderer.render(_w.scene, _w.camera);
}

/* -------------------- public API -------------------- */
async function buildScene(renderer) {
  _w.renderer = renderer;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x353c44);
  scene.fog = new THREE.Fog(0x3d444c, 30, 95);
  _w.scene = scene;

  const q = _hooks.getQuality();
  renderer.setClearColor(0x353c44, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = q.exposure ?? 0.78;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !!q.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  if (q.hdri) {
    const env = await loadHdr("/assets/hp-sky.hdr", renderer);
    if (env) {
      scene.environment = env;
      scene.background = new THREE.Color(0x2c3238);
      if ("environmentIntensity" in scene) scene.environmentIntensity = 0.32;
      _w.env = env;
    }
  }
  const [groundC, groundN, groundR, wallC, wallN, wallR, rockC, rockN] = await Promise.all([
    loadTex("/assets/hp-ground-color.jpg", THREE.SRGBColorSpace),
    loadTex("/assets/hp-ground-normal.jpg"),
    loadTex("/assets/hp-ground-rough.jpg"),
    loadTex("/assets/hp-wall-color.jpg", THREE.SRGBColorSpace),
    loadTex("/assets/hp-wall-normal.jpg"),
    loadTex("/assets/hp-wall-rough.jpg"),
    loadTex("/assets/hp-rock-color.jpg", THREE.SRGBColorSpace),
    loadTex("/assets/hp-rock-normal.jpg"),
  ]);
  _w.tex = { groundC, groundN, groundR, wallC, wallN, wallR, rockC, rockN };

  setupCamera();
  setupLights();
  buildCourtyard();
  try {
    _w.charLib = await new GLTFLoader().loadAsync("/assets/characters.glb");
  } catch (e) {
    console.warn("[hayri] characters.glb missing, procedural heroes", e);
    _w.charLib = null;
  }
  try {
    _w.hayriLib = await new GLTFLoader().loadAsync("/assets/hayri-hero.glb");
  } catch (e) {
    console.warn("[hayri] hayri-hero.glb missing, using CC0 fallback", e);
    _w.hayriLib = null;
  }
  const hayri = buildHayri();
  const voldis = buildVoldis();
  hayri.position.set(-HERO_X, 0, 0);
  voldis.position.set(HERO_X, 0, 0);
  hayri.rotation.y = Math.PI / 2;
  voldis.rotation.y = -Math.PI / 2;
  scene.add(hayri); scene.add(voldis);
  _w.heroes.hayri = hayri; _w.heroes.voldis = voldis;
  buildBeams();
  buildSupporterPools();
  setupBloom();
  _st.ready = true;
}

export const HayriGame = {
  get ready() { return _st.ready; },
  get active() { return _st.active; },
  get state() { return _st; },
  get world() { return _w; },

  async init(hooks = {}) {
    _hooks = { ..._hooks, ...hooks };
  },

  async ensure(renderer) {
    if (_st.ready) return;
    if (_st.loading) return _st.loading;
    _st.loading = buildScene(renderer).catch((e) => { console.warn("[hayri] build failed", e); _st.loading = null; throw e; });
    await _st.loading;
    _st.loading = null;
  },

  start() {
    _st.active = true;
    document.body.classList.add("mode-hayri");
    document.body.classList.remove("mode-market");
    const title = document.querySelector("title");
    if (title) title.textContent = "Hayri Pıttık";
    const loader = document.getElementById("bootLoaderText");
    // already hidden after boot
    if (!_st.roundT) _st.roundT = ROUND_SEC;
    updateHud(0);
  },

  stop() {
    _st.active = false;
    _st.autoDemo = false;
    document.body.classList.remove("mode-hayri");
    const title = document.querySelector("title");
    if (title) title.textContent = "Zeyd Süper Market";
    const overlay = document.getElementById("hpWinOverlay");
    if (overlay) overlay.hidden = true;
  },

  update,
  resize() {
    if (!_w.camera || !_w.renderer) return;
    const w = window.innerWidth, h = Math.max(1, window.innerHeight);
    _w.camera.aspect = w / h;
    _w.camera.updateProjectionMatrix();
    _w.renderer.setSize(w, h, false);
    _w.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, _hooks.getQuality().pr || 1.5));
    if (_w.composer) _w.composer.setSize(w, h);
  },

  applyQuality() {
    if (!_w.renderer) return;
    const q = _hooks.getQuality();
    _w.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pr));
    _w.renderer.shadowMap.enabled = !!q.shadows;
    _w.renderer.toneMappingExposure = q.exposure ?? 0.78;
    if (_w.sun) _w.sun.castShadow = !!q.shadows;
    if (_w.scene && q.hdri && _w.env) _w.scene.environment = _w.env;
    setupBloom();
    HayriGame.resize();
  },

  onLike(data) {
    if (!_st.active) return;
    const user = data.user || data.nickname || "izleyici";
    const count = Math.max(1, Number(data.count || data.likeCount || data.likeCountChange || 1) || 1);
    const s = ensureJoined(user);
    viewerOf(user).likes += count;
    s.power += count * 0.3;
    pushClash(s.team, Math.min(0.08, 0.008 * count), "like");
    pushFeed(`<b>@${s.name}</b> ${count} beğeni`);
  },

  onChat(data) {
    if (!_st.active) return;
    const user = data.user || data.nickname || "izleyici";
    const comment = data.comment || data.msg || "";
    const who = normUser(user);
    viewerOf(who).comments += 1;
    const team = parseTeam(comment);
    if (team) { joinTeam(who, team); return; }
    if (isAttackCmd(comment)) {
      const s = _st.supporters.find((x) => x.name.toLowerCase() === who.toLowerCase());
      if (!s) { pushFeed(`<b>@${who}</b> saldır — önce <b>hayri</b> veya <b>voldiş</b> yaz`); return; }
      const now = _st.t;
      if (now - (s.lastAtk || 0) < 3) { pushFeed(`<b>@${who}</b> büyü beklemede`); return; }
      s.lastAtk = now; s.castT = 0.5;
      pushClash(s.team, 0.05, "saldir");
      playHero(s.team, "punch", 0.08);
      playHero(s.team === HAYRI ? VOLDIS : HAYRI, "hit", 0.1);
      try { markCombo(s.team, 0.05); } catch {}
      showBanner(`⚡ @${who} büyü attı`);
      pushFeed(`<b>@${who}</b> saldırdı`);
      const tip = wandTipWorld(s.team);
      emitSpark(tip.x, tip.y, tip.z, 1.2);
      return;
    }
    // generic comment still nudges if already in
    const s = _st.supporters.find((x) => x.name.toLowerCase() === who.toLowerCase());
    if (s) pushClash(s.team, 0.012, "chat");
    pushFeed(`<b>@${who}</b> ${escapeHtml(comment)}`);
  },

  onGift(data) {
    if (!_st.active) return;
    const user = data.user || data.nickname || "izleyici";
    if (data.repeatEnd === false) return;
    const diamonds = Number(data.diamonds ?? data.diamondCount ?? data.value ?? data.repeatCount ?? 0) || 0;
    const giftName = data.giftName || data.name || data.gift?.name || "";
    const giftId = data.giftId ?? data.gift?.id ?? data.gift?.giftId;
    const resolved = _hooks.resolveGift
      ? _hooks.resolveGift(giftName, diamonds, giftId)
      : { kind: "spray", name: giftName, diamonds, icon: "🎁" };
    applyGift(user, { ...resolved, diamonds: diamonds || resolved.diamonds || 0 });
  },

  onShare(data) {
    if (!_st.active) return;
    const user = data.user || data.nickname || "izleyici";
    const s = ensureJoined(user);
    pushClash(s.team, 0.06, "share");
    pushFeed(`<b>@${s.name}</b> paylaştı`);
  },

  onFollow(data) {
    if (!_st.active) return;
    const user = data.user || data.nickname || "izleyici";
    const s = ensureJoined(user);
    pushClash(s.team, 0.05, "follow");
    showBanner(`👤 @${s.name} takip etti — katıldı`);
  },

  onMember(data) { HayriGame.onFollow(data || {}); },

  startDemo() {
    _st.autoDemo = true;
    _st.demoT = 0.2;
    // seed a few so the courtyard isn't empty
    ["zeyd", "elif"].forEach((u) => joinTeam(u, HAYRI));
    ["mert", "nisa"].forEach((u) => joinTeam(u, VOLDIS));
    showBanner("🎬 Demo başladı");
  },
  stopDemo() { _st.autoDemo = false; showBanner("Demo durdu"); },

  /* test helpers */
  forceKo(team = HAYRI, mvp = "zeyd") { instantWin(team, mvp); },
  effectLabels: HAYRI_EFFECT_LABELS,
  spellSounds: SPELL_SOUNDS,
  playSpellSound,
  setSpellClip,
  clearSpellClip,
  renderSpellSettings,
};
