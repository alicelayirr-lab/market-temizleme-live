import "dotenv/config";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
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
app.use(express.static(pubDir, { etag: true, maxAge: "5m" }));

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

  const { WebcastPushConnection } = await import("tiktok-live-connector");
  const conn = new WebcastPushConnection(uniqueId, {
    processInitialData: false,
    enableExtendedGiftInfo: true,
    requestPollingIntervalMs: 2000,
  });

  conn.on("connected", (state) => {
    session.connected = true;
    session.lastError = null;
    session.uniqueId = uniqueId;
    console.log(`[tiktok] bağlandı: @${uniqueId}`, state?.roomId || "");
    emitStatus();
  });

  conn.on("disconnected", () => {
    if (tiktokConnection === conn) {
      session.connected = false;
      session.lastError = "TikTok bağlantısı koptu.";
      emitStatus();
    }
  });

  conn.on("error", (err) => {
    console.error("[tiktok] hata:", err?.message || err);
    session.lastError = String(err?.message || err);
    emitStatus();
  });

  function profileOf(data) {
    return (
      data?.profilePictureUrl ||
      data?.profilePicture ||
      data?.user?.profilePictureUrl ||
      data?.userDetails?.profilePictureUrls?.[0] ||
      data?.user?.avatarThumb ||
      data?.profile?.profilePictureUrl ||
      null
    );
  }
  function who(data) {
    const user = data?.uniqueId || data?.user?.uniqueId || data?.nickname || data?.user?.nickname || "izleyici";
    const nickname = data?.nickname || data?.user?.nickname || data?.uniqueId || user;
    return { user, nickname, avatar: profileOf(data) };
  }

  conn.on("chat", (data) => {
    const w = who(data);
    pushEvent("chat", {
      platform: "tiktok",
      ...w,
      comment: data?.comment || data?.msg || "",
      followRole: data?.followRole,
    });
  });

  conn.on("like", (data) => {
    const count = Number(data?.likeCount || data?.likeCountChange || 1) || 1;
    pushEvent("like", { platform: "tiktok", ...who(data), count });
  });

  conn.on("gift", (data) => {
    const repeat = Number(data?.repeatCount || 1) || 1;
    const diamond = Number(data?.diamondCount || data?.extendedGiftInfo?.diamond_count || data?.giftDetails?.diamondCount || 0) || 0;
    const name = data?.giftName || data?.extendedGiftInfo?.name || data?.giftDetails?.giftName || "hediye";
    const giftId = data?.giftId || data?.gift?.id || data?.extendedGiftInfo?.gift_id || data?.giftDetails?.giftId || "";
    // Combo gifts (Rose etc.): ignore mid-streak ticks; apply once on repeatEnd or when the field is absent.
    if (data?.repeatEnd === false) return;
    pushEvent("gift", {
      platform: "tiktok",
      ...who(data),
      giftName: name,
      giftId,
      repeatCount: repeat,
      diamondCount: diamond,
      value: diamond * Math.max(1, repeat),
    });
  });

  conn.on("follow", (data) => {
    pushEvent("follow", { platform: "tiktok", ...who(data) });
  });

  const onShare = (data) => pushEvent("share", { platform: "tiktok", ...who(data) });
  conn.on("share", onShare);
  conn.on("social", (data) => {
    const typ = String(data?.displayType || data?.action || data?.type || "").toLowerCase();
    if (typ.includes("share")) onShare(data);
    else if (typ.includes("follow")) pushEvent("follow", { platform: "tiktok", ...who(data) });
  });

  const onJoin = (data) => pushEvent("member", { platform: "tiktok", ...who(data) });
  conn.on("member", onJoin);
  conn.on("roomUser", onJoin);
  conn.on("subscriber", (data) => pushEvent("follow", { platform: "tiktok", ...who(data), subscriber: true }));
  conn.on("subscribe", (data) => pushEvent("follow", { platform: "tiktok", ...who(data), subscriber: true }));

  await conn.connect();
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
      console.error("[connect]", err?.message || err);
      session.connected = false;
      session.lastError = String(err?.message || err);
      emitStatus();
      socket.emit("connect-error", { message: session.lastError });
    }
  });

  socket.on("disconnect-platform", async () => {
    await disconnectAll();
  });

  socket.on("disconnect", () => {
    clients.delete(socket);
  });
});

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Zeyd Süper Market http://0.0.0.0:${PORT}`);
});
