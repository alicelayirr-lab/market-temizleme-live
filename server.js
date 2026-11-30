import "dotenv/config";
import path from "node:path";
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

app.use("/vendor/three", express.static(path.join(__dirname, "node_modules/three"), { maxAge: "7d" }));
app.use(express.static(path.join(__dirname, "public"), { etag: true, maxAge: "5m" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "market-temizleme-live", store: "Zeyd Süper Market" });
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

  conn.on("chat", (data) => {
    pushEvent("chat", {
      platform: "tiktok",
      user: data?.uniqueId || data?.nickname || "izleyici",
      nickname: data?.nickname || data?.uniqueId || "izleyici",
      comment: data?.comment || data?.msg || "",
      followRole: data?.followRole,
    });
  });

  conn.on("like", (data) => {
    const count = Number(data?.likeCount || data?.likeCountChange || 1) || 1;
    pushEvent("like", {
      platform: "tiktok",
      user: data?.uniqueId || data?.nickname || "izleyici",
      nickname: data?.nickname || data?.uniqueId || "izleyici",
      count,
    });
  });

  conn.on("gift", (data) => {
    const repeat = Number(data?.repeatCount || 1) || 1;
    const diamond = Number(data?.diamondCount || data?.extendedGiftInfo?.diamond_count || 0) || 0;
    const name = data?.giftName || data?.extendedGiftInfo?.name || "hediye";
    if (data?.repeatEnd === false && repeat > 1) return;
    pushEvent("gift", {
      platform: "tiktok",
      user: data?.uniqueId || data?.nickname || "izleyici",
      nickname: data?.nickname || data?.uniqueId || "izleyici",
      giftName: name,
      repeatCount: repeat,
      diamondCount: diamond,
      value: diamond * Math.max(1, repeat),
    });
  });

  conn.on("follow", (data) => {
    pushEvent("follow", {
      platform: "tiktok",
      user: data?.uniqueId || data?.nickname || "izleyici",
      nickname: data?.nickname || data?.uniqueId || "izleyici",
    });
  });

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
      if (typ === "textMessageEvent") {
        pushEvent("chat", {
          platform: "youtube",
          user,
          nickname: user,
          comment: snip.displayMessage || snip.textMessageDetails?.messageText || "",
        });
      } else if (typ === "superChatEvent" || typ === "superStickerEvent") {
        const details = snip.superChatDetails || snip.superStickerDetails || {};
        const micros = Number(details.amountMicros || 0) || 0;
        const value = Math.max(1, Math.round(micros / 1_000_000));
        pushEvent("gift", {
          platform: "youtube",
          user,
          nickname: user,
          giftName: typ === "superStickerEvent" ? "Super Sticker" : "Super Chat",
          comment: details.userComment || "",
          repeatCount: 1,
          diamondCount: value,
          value,
        });
      } else if (typ === "newSponsorEvent" || typ === "membershipGiftingEvent") {
        pushEvent("gift", {
          platform: "youtube",
          user,
          nickname: user,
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

io.on("connection", (socket) => {
  clients.add(socket);
  socket.emit("status", statusPayload());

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
