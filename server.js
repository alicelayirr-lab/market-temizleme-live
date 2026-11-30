import "dotenv/config";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import express from "express";
import { createServer } from "node:http";
import { Server as SocketIOServer } from "socket.io";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const YT_POLL_MS = 4_000;

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, { cors: { origin: false } });

app.use(express.json({ limit: "256kb" }));
app.use("/vendor/three", express.static(path.join(__dirname, "node_modules/three"), { maxAge: "7d" }));
const pubDir = fs.existsSync(path.join(__dirname, "public", "index.html")) ? path.join(__dirname, "public") : __dirname;
for (const assetsDir of [
  path.join(__dirname, "public", "assets"),
  path.join(__dirname, "assets"),
]) {
  if (fs.existsSync(assetsDir)) {
    app.use("/assets", express.static(assetsDir, { etag: true, maxAge: "7d", fallthrough: true }));
  }
}
// Fallback: assets uploaded flat to repo root (GitHub web upload without folders)
const FLAT_ASSET_RE = /^\/assets\/(?:tex\/)?([A-Za-z0-9._-]+\.(?:glb|gltf|hdr|jpg|jpeg|png|webp|ktx2|bin|txt|mp3|ogg|wav))$/i;
app.get(/^\/assets\/.*/, (req, res, next) => {
  const m = FLAT_ASSET_RE.exec(req.path);
  if (!m) return next();
  const name = path.basename(m[1]);
  for (const dir of [path.join(__dirname, "public"), __dirname]) {
    const f = path.join(dir, name);
    if (fs.existsSync(f)) return res.sendFile(f, { maxAge: "7d" });
  }
  next();
});
app.use(express.static(pubDir, { etag: true, maxAge: "5m" }));
// Extra modules (hayri.js) are not moved into public/ by the Render build — serve from repo root too.
for (const name of ["hayri.js"]) {
  app.get("/" + name, (req, res, next) => {
    for (const dir of [path.join(__dirname, "public"), __dirname]) {
      const f = path.join(dir, name);
      if (fs.existsSync(f)) return res.sendFile(f, { maxAge: "5m" });
    }
    next();
  });
}


// Audio (and other flat files) uploaded to repo root must also be served at "/name.mp3".
app.get(/^\/([A-Za-z0-9._-]+\.(?:mp3|ogg|wav))$/i, (req, res, next) => {
  const name = path.basename(req.path);
  for (const dir of [path.join(__dirname, "public"), __dirname]) {
    const f = path.join(dir, name);
    if (fs.existsSync(f)) return res.sendFile(f, { maxAge: "7d" });
  }
  next();
});

const DATA_DIR = path.join(__dirname, "data");
const PLAYERS_FILE = path.join(DATA_DIR, "players.json");
const GIFTMAP_FILE = path.join(DATA_DIR, "giftmap.json");

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}
function writeJSON(file, obj) {
  ensureDataDir();
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(obj));
  fs.renameSync(tmp, file);
}

const AVATAR_HOSTS = [
  "tiktokcdn.com", "tiktokcdn-us.com", "tiktokcdn-eu.com", "tiktokcdn-in.com",
  "musical.ly", "byteimg.com", "ibyteimg.com", "bytedance.com", "bytedance.net",
  "ggpht.com", "googleusercontent.com", "ytimg.com", "google.com",
];
function hostAllowed(hostname) {
  const h = String(hostname || "").toLowerCase().replace(/\.$/, "");
  return AVATAR_HOSTS.some((d) => h === d || h.endsWith("." + d));
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "market-temizleme-live", store: "Zeyd Süper Market" });
});

app.get("/api/players", (_req, res) => {
  res.json(readJSON(PLAYERS_FILE, {}));
});
app.post("/api/players", (req, res) => {
  const incoming = req.body && typeof req.body === "object" ? req.body : {};
  const cur = readJSON(PLAYERS_FILE, {});
  writeJSON(PLAYERS_FILE, { ...cur, ...incoming });
  res.json({ ok: true });
});
app.get("/api/giftmap", (_req, res) => {
  res.json(readJSON(GIFTMAP_FILE, []));
});
app.post("/api/giftmap", (req, res) => {
  const body = req.body;
  const list = Array.isArray(body) ? body : body?.map;
  if (!Array.isArray(list)) return res.status(400).json({ ok: false });
  writeJSON(GIFTMAP_FILE, list);
  res.json({ ok: true });
});

app.get("/avatar", async (req, res) => {
  try {
    const raw = String(req.query.url || "");
    if (!raw || raw.length > 1024) return res.status(400).end();
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return res.status(400).end();
    if (!hostAllowed(u.hostname)) return res.status(403).end();
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 5000);
    const r = await fetch(u.href, { signal: ac.signal, redirect: "follow", headers: { Accept: "image/*", "User-Agent": "ZeydSuperMarket/1.6" } });
    clearTimeout(t);
    if (!r.ok) return res.status(502).end();
    const ctype = r.headers.get("content-type") || "";
    if (!ctype.startsWith("image/")) return res.status(415).end();
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 800_000) return res.status(413).end();
    res.setHeader("Content-Type", ctype);
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.end(buf);
  } catch {
    res.status(502).end();
  }
});

const clients = new Set();
const session = {
  platform: null,
  handle: null,
  connected: false,
  uniqueId: null,
  videoId: null,
  lastError: null,
};

let tiktokConnection = null;
let youtubeTimer = null;
let youtubeState = null;

function broadcast(event, payload) {
  io.emit(event, payload);
}

function statusPayload() {
  return {
    platform: session.platform,
    handle: session.handle,
    connected: session.connected,
    uniqueId: session.uniqueId,
    videoId: session.videoId,
    lastError: session.lastError,
  };
}

function emitStatus() {
  broadcast("status", statusPayload());
}


function firstUrl(v) {
  if (!v) return null;
  if (typeof v === "string") return /^https?:\/\//i.test(v) ? v : null;
  if (Array.isArray(v)) {
    for (const x of v) { const u = firstUrl(x); if (u) return u; }
    return null;
  }
  if (typeof v === "object") return firstUrl(v.url || v.urls || v.urlList || v.avatarUrl || v.avatar_url || v.uri);
  return null;
}
function profileOf(data) {
  const u = data?.user || data?.userInfo || data?.userDetails || {};
  return firstUrl(
    data?.profilePictureUrl ||
    data?.profilePicture ||
    u.profilePictureUrl ||
    u.profilePicture ||
    u.avatarThumb ||
    u.avatarMedium ||
    u.avatarLarger ||
    u.avatarThumbUrl ||
    data?.userDetails?.profilePictureUrls ||
    data?.profile?.profilePictureUrl
  );
}
function who(data) {
  const u = data?.user || data?.userInfo || {};
  const uniqueId = data?.uniqueId || u.uniqueId || data?.nickname || u.nickname || "izleyici";
  const nickname = data?.nickname || u.nickname || uniqueId;
  const profilePictureUrl = profileOf(data);
  return { user: uniqueId, uniqueId, nickname, profilePictureUrl, avatar: profilePictureUrl };
}
function extractErrText(err) {
  if (err == null) return "";
  if (typeof err === "string") return err;
  if (err.exception) return extractErrText(err.exception) || extractErrText(err.info);
  if (typeof err.info === "string") return err.info;
  if (err.info?.message) return err.info.message;
  if (err.reason && err.message) return `${err.reason}: ${err.message}`;
  if (err.message) return err.message;
  try { return String(err); } catch { return ""; }
}
function turkishTikTokError(err) {
  const name = err?.name || err?.constructor?.name || "";
  const raw = extractErrText(err);
  const s = String(raw || "");
  const blob = `${name} ${s}`.toLowerCase();
  // Paid Euler "Business TikTok Routes" (gift/list signing). A free API key does not unlock this.
  if (/business plan|fetchwebcastsignaturefromeulerroute/.test(blob))
    return "TikTok hediye listesi imzası Euler ücretli plan istiyor. Bu sürüm o adımı kullanmıyor; sunucuyu 1.6.3+ sürüme güncelleyip tekrar deneyin.";
  if (/anonymous access is not available|create a free api key|x-api-key header|lack of permission/.test(blob) || (/\b401\b/.test(blob) && /sign|euler/.test(blob)))
    return "Bu sunucu ağından Euler imza sunucusuna anahtarsız erişim kapalı. Ücretsiz Euler Stream hesabı açıp API anahtarını Render'da TIKTOK_SIGN_API_KEY olarak ekleyin: https://www.eulerstream.com/register";
  if (name === "SignatureRateLimitError" || /rate limit|rate_limit|too many requests/.test(blob))
    return "TikTok imza sunucusu kotası doldu. Birkaç dakika sonra tekrar deneyin veya ücretsiz Euler Stream anahtarı ekleyin (TIKTOK_SIGN_API_KEY — https://www.eulerstream.com/register).";
  if (name === "UserOfflineError" || /isn't online|isn\'t online|not (currently )?live|is not in live|user is not live|yayında değil/.test(blob))
    return "Bu kullanıcı şu an canlı yayında değil.";
  if (name === "InvalidUniqueIdError" || /invalid unique|invalid username/.test(blob) || (/uniqueid/.test(blob) && /invalid/.test(blob)))
    return "TikTok kullanıcı adı geçersiz.";
  if (/retrieve room id|room id from all sources/.test(blob))
    return "Yayın odası bulunamadı. Kullanıcı adı doğru mu ve yayın gerçekten açık mı kontrol edin. Gerekirse ücretsiz Euler API anahtarı ekleyin (TIKTOK_SIGN_API_KEY — https://www.eulerstream.com/register).";
  if (name === "SignAPIError" || /signapi|sign_not_200|sign server|sign error|euler/.test(blob))
    return "TikTok bağlantı imzası alınamadı. Ücretsiz Euler Stream API anahtarını TIKTOK_SIGN_API_KEY olarak ekleyin: https://www.eulerstream.com/register";
  if (name === "ConnectTimeoutError" || /timeout|zaman aşımı/.test(blob))
    return "TikTok bağlantı zaman aşımı. Tekrar deneyin.";
  if (name === "AlreadyConnectedError" || name === "AlreadyConnectingError")
    return "Zaten bağlanılıyor. Biraz bekleyip tekrar deneyin.";
  if (/webcastpushconnection is not a constructor/.test(blob))
    return "TikTok kütüphanesi sürümü uyumsuz. Sunucuyu 1.6.3+ sürüme güncelleyin.";
  if (!s || s === "undefined" || s === "[object Object]")
    return "TikTok bağlantısı kurulamadı. Kullanıcı adı doğru mu ve yayın açık mı, kontrol edin.";
  if (/[ğıüşöçİ]/i.test(s)) return s;
  return `TikTok bağlantısı kurulamadı: ${s}`.slice(0, 240);
}
function tiktokSignKey() {
  return process.env.TIKTOK_SIGN_API_KEY || process.env.EULERSTREAM_API_KEY || process.env.EULER_API_KEY || process.env.SIGN_API_KEY || "";
}

function forceTikTokHttps(conn) {
  try {
    const client = conn?.webClient || conn?._webClient;
    if (client && typeof client.isSecure === "function") client.isSecure = () => true;
  } catch {}
}

async function fetchTikTokRoomIdHttps(uniqueId) {
  const url = `https://www.tiktok.com/api-live/user/room/?aid=1988&uniqueId=${encodeURIComponent(uniqueId)}&sourceType=54`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      Accept: "application/json,text/plain,*/*",
      Referer: "https://www.tiktok.com/",
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const j = await res.json();
  const roomId = String(j?.data?.user?.roomId || j?.data?.liveRoom?.roomId || j?.data?.roomId || "").trim();
  const status = Number(j?.data?.liveRoom?.status ?? j?.data?.user?.status);
  const live = Number.isFinite(status) ? status !== 4 : !!roomId;
  if (!roomId) return null;
  return { roomId, status, live };
}

function isFatalTikTokConnectError(err) {
  const name = err?.name || "";
  const blob = `${name} ${extractErrText(err)}`.toLowerCase();
  return name === "UserOfflineError" ||
    name === "InvalidUniqueIdError" ||
    /isn't online|isn\'t online|not (currently )?live|invalid unique|anonymous access|create a free api key|business plan|401/.test(blob);
}

async function connectTikTokWithRetry(conn, uniqueId) {
  let lastErr;
  for (let i = 0; i < 3; i++) {
    try {
      let roomId;
      try {
        const probe = await fetchTikTokRoomIdHttps(uniqueId);
        if (probe && probe.live === false) {
          const offline = new Error("The requested user isn't online :(");
          offline.name = "UserOfflineError";
          throw offline;
        }
        if (probe?.roomId && probe.live) roomId = probe.roomId;
      } catch (e) {
        if (e?.name === "UserOfflineError") throw e;
      }
      if (roomId) await conn.connect(roomId);
      else await conn.connect();
      return;
    } catch (err) {
      lastErr = err;
      if (isFatalTikTokConnectError(err) || i === 2) throw err;
      console.warn(`[tiktok] deneme ${i + 1} başarısız, tekrar:`, extractErrText(err) || err);
      try { await conn.disconnect(); } catch {}
      await new Promise((r) => setTimeout(r, 700 * (i + 1)));
    }
  }
  throw lastErr;
}

let tiktokLibPromise = null;
async function loadTikTokConnector() {
  if (tiktokLibPromise) return tiktokLibPromise;
  tiktokLibPromise = (async () => {
    let mod;
    try { mod = await import("tiktok-live-connector"); }
    catch (e) {
      throw new Error("TikTok kütüphanesi yüklenemedi. Sunucuda npm install çalıştırın.");
    }
    const pick = (m) =>
      m?.TikTokLiveConnection ||
      m?.WebcastPushConnection ||
      (typeof m?.default === "function" ? m.default : null) ||
      m?.default?.TikTokLiveConnection ||
      m?.default?.WebcastPushConnection ||
      null;
    let Connection = pick(mod);
    let source = mod;
    let isV2 = !!(mod?.TikTokLiveConnection || mod?.default?.TikTokLiveConnection);
    if (!Connection) {
      try {
        const legacy = await import("tiktok-live-connector/legacy");
        Connection = pick(legacy);
        source = legacy;
        isV2 = false;
      } catch {}
    }
    if (typeof Connection !== "function") {
      throw new Error("TikTok kütüphanesi sürümü uyumsuz. Sunucuyu 1.6.2+ sürüme güncelleyin.");
    }
    return {
      Connection,
      WebcastEvent: source.WebcastEvent || mod.WebcastEvent || {},
      ControlEvent: source.ControlEvent || mod.ControlEvent || {},
      UserOfflineError: source.UserOfflineError || mod.UserOfflineError,
      SignAPIError: source.SignAPIError || mod.SignAPIError,
      SignConfig: source.SignConfig || mod.SignConfig,
      isV2,
    };
  })();
  try { return await tiktokLibPromise; }
  catch (e) { tiktokLibPromise = null; throw e; }
}
function bindConn(conn, names, fn) {
  const seen = new Set();
  for (const n of names) {
    if (!n || seen.has(n)) continue;
    seen.add(n);
    conn.on(n, fn);
  }
}


function pushEvent(type, data) {
  broadcast("live-event", { type, ...data, at: Date.now() });
}

async function disconnectTikTok() {
  if (tiktokConnection) {
    try {
      await tiktokConnection.disconnect();
    } catch {}
    tiktokConnection = null;
  }
}

function stopYouTube() {
  if (youtubeTimer) {
    clearInterval(youtubeTimer);
    youtubeTimer = null;
  }
  youtubeState = null;
}

async function disconnectAll() {
  await disconnectTikTok();
  stopYouTube();
  session.platform = null;
  session.handle = null;
  session.connected = false;
  session.uniqueId = null;
  session.videoId = null;
  session.lastError = null;
  emitStatus();
}

function normalizeHandle(raw) {
  return String(raw || "")
    .trim()
    .replace(/^https?:\/\/(www\.)?tiktok\.com\/@/i, "")
    .replace(/^@/, "")
    .replace(/\/.*$/, "")
    .trim();
}

function extractYouTubeVideoId(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const patterns = [
    /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = s.match(p);
    if (m) return m[1];
  }
  return null;
}

async function connectTikTok(handle) {
  const uniqueId = normalizeHandle(handle);
  if (!uniqueId) throw new Error("TikTok kullanıcı adı boş.");
  await disconnectTikTok();
  stopYouTube();

  const lib = await loadTikTokConnector();
  const signKey = tiktokSignKey();
  if (signKey && lib.SignConfig) {
    try { lib.SignConfig.apiKey = signKey; } catch {}
  }
  const opts = {
    processInitialData: false,
    // true calls Euler's paid fetchWebcastSignature (webcast gift/list). Gift name/id/diamonds still arrive on each gift event.
    enableExtendedGiftInfo: false,
    fetchRoomInfoOnConnect: true,
  };
  if (signKey) opts.signApiKey = signKey;
  if (!lib.isV2) opts.requestPollingIntervalMs = 2000;

  let conn;
  try {
    conn = new lib.Connection(uniqueId, opts);
  } catch (err) {
    throw new Error(turkishTikTokError(err));
  }
  // tiktok-live-connector 2.5.0 bug: isSecure() is true only for localhost, so TikTok HTTP calls go over http:// and often 500.
  forceTikTokHttps(conn);

  const WE = lib.WebcastEvent || {};
  const CE = lib.ControlEvent || {};

  bindConn(conn, [CE.CONNECTED, "connected"], (state) => {
    session.connected = true;
    session.lastError = null;
    session.uniqueId = uniqueId;
    console.log(`[tiktok] bağlandı: @${uniqueId}`, state?.roomId || "");
    emitStatus();
  });

  bindConn(conn, [CE.DISCONNECTED, "disconnected"], () => {
    if (tiktokConnection === conn) {
      session.connected = false;
      if (!session.lastError) session.lastError = "TikTok bağlantısı koptu.";
      emitStatus();
    }
  });

  bindConn(conn, [CE.ERROR, "error"], (err) => {
    const msg = turkishTikTokError(err);
    console.error("[tiktok] hata:", extractErrText(err) || err);
    session.lastError = msg;
    emitStatus();
  });

  bindConn(conn, [WE.CHAT, "chat"], (data) => {
    pushEvent("chat", {
      platform: "tiktok",
      ...who(data),
      comment: data?.comment || data?.msg || data?.content || "",
      followRole: data?.followRole,
    });
  });

  bindConn(conn, [WE.LIKE, "like"], (data) => {
    const likeCount = Number(data?.likeCount ?? data?.likeCountChange ?? data?.count ?? 1) || 1;
    pushEvent("like", { platform: "tiktok", ...who(data), count: likeCount, likeCount });
  });

  bindConn(conn, [WE.GIFT, "gift"], (data) => {
    const details = data?.giftDetails || data?.gift || data?.extendedGiftInfo || {};
    const giftName = data?.giftName || details.giftName || details.name || "hediye";
    const giftId = data?.giftId ?? details.giftId ?? details.id ?? details.gift_id ?? "";
    const diamondCount = Number(data?.diamondCount ?? details.diamondCount ?? details.diamond_count ?? 0) || 0;
    const repeatCount = Number(data?.repeatCount ?? details.repeatCount ?? 1) || 1;
    const repeatEnd = data?.repeatEnd;
    // Combo gifts: skip mid-streak ticks; apply on repeatEnd or when the field is absent.
    if (repeatEnd === false) return;
    pushEvent("gift", {
      platform: "tiktok",
      ...who(data),
      giftName,
      giftId,
      diamondCount,
      repeatCount,
      repeatEnd,
      value: diamondCount * Math.max(1, repeatCount),
    });
  });

  bindConn(conn, [WE.FOLLOW, "follow"], (data) => {
    pushEvent("follow", { platform: "tiktok", ...who(data) });
  });

  const onShare = (data) => pushEvent("share", { platform: "tiktok", ...who(data) });
  bindConn(conn, [WE.SHARE, "share"], onShare);
  bindConn(conn, [WE.SOCIAL, "social"], (data) => {
    const typ = String(data?.displayType || data?.action || data?.type || "").toLowerCase();
    if (/share/.test(typ)) onShare(data);
    else if (/follow/.test(typ)) pushEvent("follow", { platform: "tiktok", ...who(data) });
  });

  const onJoin = (data) => pushEvent("member", { platform: "tiktok", ...who(data) });
  bindConn(conn, [WE.MEMBER, "member"], onJoin);
  bindConn(conn, [WE.ROOM_USER, "roomUser"], onJoin);
  bindConn(conn, ["subscriber", "subscribe"], (data) => {
    pushEvent("follow", { platform: "tiktok", ...who(data), subscriber: true });
  });

  bindConn(conn, [WE.STREAM_END, "streamEnd"], () => {
    session.connected = false;
    session.lastError = "Yayın sona erdi.";
    emitStatus();
  });

  try {
    await connectTikTokWithRetry(conn, uniqueId);
  } catch (err) {
    try { await conn.disconnect(); } catch {}
    throw new Error(turkishTikTokError(err));
  }

  tiktokConnection = conn;
  session.platform = "tiktok";
  session.handle = uniqueId;
  session.uniqueId = uniqueId;
  session.videoId = null;
  session.connected = true;
  session.lastError = null;
  emitStatus();
}

async function youtubeGet(url) {
  const res = await fetch(url);
  const json = await res.json();
  if (!res.ok) {
    const msg = json?.error?.message || `YouTube API ${res.status}`;
    throw new Error(msg);
  }
  return json;
}

async function resolveLiveVideo(apiKey, handle) {
  const raw = String(handle || "").trim();
  const directId = extractYouTubeVideoId(raw);
  if (directId) return directId;

  let query = raw.replace(/^@/, "").trim();
  if (!query) throw new Error("YouTube kanalı veya yayın linki girin.");

  const searchUrl =
    `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&eventType=live&maxResults=1&q=${encodeURIComponent(query)}&key=${apiKey}`;
  const found = await youtubeGet(searchUrl);
  const vid = found?.items?.[0]?.id?.videoId;
  if (vid) return vid;

  throw new Error("Canlı yayın bulunamadı. Yayın linkini yapıştırın veya doğru kanal adını girin.");
}

async function pollYouTube() {
  if (!youtubeState) return;
  const { apiKey, videoId } = youtubeState;
  try {
    const liveChatId = youtubeState.liveChatId;
    if (!liveChatId) {
      const vUrl = `https://www.googleapis.com/youtube/v3/videos?part=liveStreamingDetails,snippet&id=${videoId}&key=${apiKey}`;
      const v = await youtubeGet(vUrl);
      const item = v?.items?.[0];
      const chatId = item?.liveStreamingDetails?.activeLiveChatId;
      if (!chatId) throw new Error("Yayında aktif sohbet bulunamadı.");
      youtubeState.liveChatId = chatId;
      youtubeState.title = item?.snippet?.title || "";
      session.connected = true;
      session.lastError = null;
      emitStatus();
    }

    const page = youtubeState.pageToken ? `&pageToken=${youtubeState.pageToken}` : "";
    const chatUrl =
      `https://www.googleapis.com/youtube/v3/liveChat/messages?part=snippet,authorDetails&liveChatId=${youtubeState.liveChatId}&maxResults=200${page}&key=${apiKey}`;
    const data = await youtubeGet(chatUrl);
    youtubeState.pageToken = data.nextPageToken || youtubeState.pageToken;

    for (const item of data.items || []) {
      const id = item.id;
      if (youtubeState.seen.has(id)) continue;
      youtubeState.seen.add(id);
      if (youtubeState.seen.size > 2000) {
        const arr = [...youtubeState.seen];
        youtubeState.seen = new Set(arr.slice(-800));
      }
      const snip = item.snippet || {};
      const author = item.authorDetails || {};
      const user = author.displayName || "izleyici";
      const typ = snip.type;
      const avatar = author.profileImageUrl || author.profileImageUrlHttps || null;
      if (typ === "textMessageEvent") {
        pushEvent("chat", {
          platform: "youtube",
          user,
          nickname: user,
          avatar,
          comment: snip.displayMessage || snip.textMessageDetails?.messageText || "",
        });
      } else if (typ === "superChatEvent" || typ === "superStickerEvent") {
        const details = snip.superChatDetails || snip.superStickerDetails || {};
        const micros = Number(details.amountMicros || 0) || 0;
        const usd = Math.max(1, Math.round(micros / 1_000_000));
        const diamonds = usd * 100; // $1 Super Chat ≈ 100 elmas eşdeğeri
        pushEvent("gift", {
          platform: "youtube",
          user,
          nickname: user,
          avatar,
          giftName: typ === "superStickerEvent" ? "Super Sticker" : "Super Chat",
          comment: details.userComment || "",
          repeatCount: 1,
          diamondCount: diamonds,
          value: diamonds,
        });
      } else if (typ === "newSponsorEvent" || typ === "membershipGiftingEvent") {
        pushEvent("gift", {
          platform: "youtube",
          user,
          nickname: user,
          avatar,
          giftName: "Üyelik",
          repeatCount: 1,
          diamondCount: 20,
          value: 20,
        });
      }
    }
    session.connected = true;
    session.lastError = null;
  } catch (err) {
    console.error("[youtube] poll:", err?.message || err);
    session.lastError = String(err?.message || err);
    emitStatus();
  }
}

async function connectYouTube(handle) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) throw new Error("Sunucuda YOUTUBE_API_KEY tanımlı değil.");
  await disconnectTikTok();
  stopYouTube();

  const videoId = await resolveLiveVideo(apiKey, handle);
  youtubeState = { apiKey, videoId, liveChatId: null, pageToken: null, seen: new Set() };
  session.platform = "youtube";
  session.handle = handle;
  session.videoId = videoId;
  session.uniqueId = null;
  session.connected = false;
  session.lastError = null;
  emitStatus();
  await pollYouTube();
  youtubeTimer = setInterval(pollYouTube, YT_POLL_MS);
}

app.post("/dev/event", (req, res) => {
  const body = req.body || {};
  const type = body.type;
  if (!type) return res.status(400).json({ ok: false, error: "type required" });
  if (type === "gift" && body.repeatEnd === false) return res.json({ ok: true, skipped: "combo" });
  pushEvent(type, body);
  res.json({ ok: true });
});

io.on("connection", (socket) => {
  clients.add(socket);
  socket.emit("status", statusPayload());
  socket.on("sim-event", (payload) => {
    const type = payload?.type;
    if (!type) return;
    if (type === "gift" && payload.repeatEnd === false) return;
    pushEvent(type, payload);
  });

  socket.on("connect-platform", async (payload) => {
    try {
      const platform = payload?.platform;
      const handle = payload?.handle;
      if (platform === "tiktok") await connectTikTok(handle);
      else if (platform === "youtube") await connectYouTube(handle);
      else throw new Error("Bilinmeyen platform.");
    } catch (err) {
      const msg = payload?.platform === "tiktok" ? turkishTikTokError(err) : String(err?.message || err);
      console.error("[connect]", extractErrText(err) || err);
      session.connected = false;
      session.lastError = msg;
      emitStatus();
      socket.emit("connect-error", { message: msg });
    }
  });

  socket.on("disconnect-platform", async () => {
    await disconnectAll();
  });

  socket.on("disconnect", () => {
    clients.delete(socket);
  });
});

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Zeyd Süper Market http://0.0.0.0:${PORT}`);
  });
}

export { turkishTikTokError, loadTikTokConnector, who, extractErrText };
