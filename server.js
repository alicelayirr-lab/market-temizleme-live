import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { fileURLToPath } from 'url';
import path from 'path';
import dotenv from 'dotenv';
import { TikTokLiveConnection, WebcastEvent } from 'tiktok-live-connector';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const EV = {
  CHAT: WebcastEvent?.CHAT ?? 'chat',
  LIKE: WebcastEvent?.LIKE ?? 'like',
  GIFT: WebcastEvent?.GIFT ?? 'gift',
  DISCONNECTED: WebcastEvent?.DISCONNECTED ?? 'disconnected',
  ERROR: WebcastEvent?.ERROR ?? 'error',
  STREAM_END: WebcastEvent?.STREAM_END ?? 'streamEnd',
};

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: true },
  pingInterval: 10000,
  pingTimeout: 20000,
});

app.use(express.json());
// Serve Three.js from local node_modules (no CDN) so mobile + headless Chrome work offline.
app.use(
  '/vendor/three',
  express.static(path.join(__dirname, 'node_modules/three'), { maxAge: '7d' })
);
app.use(express.static(path.join(__dirname, 'public')));

const live = {
  platform: null,
  tiktok: null,
  youtubeTimer: null,
  youtubeAbort: false,
  youtubeMeta: null,
};

function viewerName(user, fallback = 'izleyici') {
  if (!user) return fallback;
  if (typeof user === 'string') return user;
  return (
    user.displayId ||
    user.uniqueId ||
    user.nickname ||
    user.nickName ||
    user.displayName ||
    fallback
  );
}

function emitStatus(extra = {}) {
  const payload = {
    platform: live.platform,
    connected: Boolean(live.platform && (live.tiktok || live.youtubeMeta)),
    message: '',
    ...extra,
  };
  io.emit('status', payload);
}

async function stopLive({ silent = false } = {}) {
  live.youtubeAbort = true;
  if (live.youtubeTimer) {
    clearTimeout(live.youtubeTimer);
    live.youtubeTimer = null;
  }
  live.youtubeMeta = null;

  if (live.tiktok) {
    const conn = live.tiktok;
    live.tiktok = null;
    try {
      conn.removeAllListeners?.();
    } catch {
      /* ignore */
    }
    try {
      const result = conn.disconnect?.();
      if (result && typeof result.then === 'function') await result;
    } catch {
      /* ignore */
    }
  }

  live.platform = null;
  if (!silent) emitStatus({ connected: false, message: 'Bağlantı kapatıldı' });
}

function attachTikTokEvents(conn) {
  conn.on(EV.CHAT, (data) => {
    try {
      const username = viewerName(data?.user, data?.uniqueId || 'izleyici');
      const comment = data?.content || data?.comment || data?.text || '';
      if (!comment) return;
      io.emit('chat', { username, comment, platform: 'tiktok' });
    } catch (err) {
      console.error('tiktok chat handler', err);
    }
  });

  conn.on(EV.LIKE, (data) => {
    try {
      const username = viewerName(data?.user, data?.uniqueId || 'izleyici');
      const likeCount = Number(data?.likeCount ?? data?.count ?? data?.likeCountChange ?? 1) || 1;
      io.emit('like', { username, likeCount, platform: 'tiktok' });
    } catch (err) {
      console.error('tiktok like handler', err);
    }
  });

  conn.on(EV.GIFT, (data) => {
    try {
      const gift = data?.gift || data?.extendedGiftInfo || {};
      const repeatEnd = data?.repeatEnd ?? data?.repeat_end ?? gift.repeatEnd;
      const giftType = data?.giftType ?? gift.giftType ?? gift.type;
      // Streak gifts fire many times; only accept the final tick when we can tell.
      if (repeatEnd === false) return;
      if (giftType === 1 && data?.repeatEnd === false) return;

      const username = viewerName(data?.user, data?.uniqueId || 'izleyici');
      const giftName =
        data?.giftName ||
        gift.name ||
        gift.giftName ||
        gift.describe ||
        gift.giftDetails?.giftName ||
        'Hediye';
      const diamondCount =
        Number(
          data?.diamondCount ??
            gift.diamondCount ??
            gift.diamond_count ??
            gift.diamondInfo?.count ??
            (gift.diamondCount != null ? gift.diamondCount : 1)
        ) || 1;

      io.emit('gift', {
        username,
        giftName,
        diamondCount,
        repeatEnd: repeatEnd !== false,
        platform: 'tiktok',
      });
    } catch (err) {
      console.error('tiktok gift handler', err);
    }
  });

  const onGone = (reason) => {
    if (live.tiktok !== conn) return;
    live.tiktok = null;
    live.platform = null;
    emitStatus({
      platform: 'tiktok',
      connected: false,
      message: reason || 'TikTok bağlantısı kesildi',
    });
  };

  conn.on(EV.DISCONNECTED, () => onGone('TikTok bağlantısı kesildi'));
  conn.on(EV.STREAM_END, () => onGone('Yayın sona erdi'));
  conn.on(EV.ERROR, (err) => {
    console.error('tiktok error', err);
    emitStatus({
      platform: 'tiktok',
      connected: Boolean(live.tiktok),
      message: err?.message || String(err) || 'TikTok hatası',
    });
  });
}

async function startTikTok(username) {
  const uniqueId = String(username || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/https?:\/\/(www\.)?tiktok\.com\/@/i, '')
    .replace(/\/.*$/, '')
    .trim();

  if (!uniqueId) {
    throw new Error('TikTok kullanıcı adı gerekli');
  }

  await stopLive({ silent: true });

  const conn = new TikTokLiveConnection(uniqueId);
  attachTikTokEvents(conn);
  live.tiktok = conn;
  live.platform = 'tiktok';
  emitStatus({ platform: 'tiktok', connected: false, message: `@${uniqueId} yayınına bağlanılıyor…` });

  try {
    const state = await conn.connect();
    if (live.tiktok !== conn) {
      try {
        await conn.disconnect?.();
      } catch {
        /* superseded */
      }
      return;
    }
    emitStatus({
      platform: 'tiktok',
      connected: true,
      message: `@${uniqueId} bağlandı`,
      roomId: state?.roomId || null,
    });
  } catch (err) {
    if (live.tiktok === conn) {
      live.tiktok = null;
      live.platform = null;
    }
    throw new Error(err?.message || 'TikTok bağlantısı başarısız. Yayın açık mı?');
  }
}

function extractYouTubeVideoId(input) {
  if (!input) return null;
  const raw = String(input).trim();
  if (/^[\w-]{11}$/.test(raw)) return raw;

  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      if (id && /^[\w-]{11}$/.test(id)) return id;
    }
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      const v = url.searchParams.get('v');
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      const markers = ['live', 'embed', 'shorts', 'v'];
      for (let i = 0; i < parts.length; i += 1) {
        if (markers.includes(parts[i]) && parts[i + 1] && /^[\w-]{11}$/.test(parts[i + 1])) {
          return parts[i + 1];
        }
      }
    }
  } catch {
    /* not a URL */
  }

  const m = raw.match(/([\w-]{11})/);
  return m ? m[1] : null;
}

function superChatUsd(details) {
  if (!details) return 0;
  if (details.amountMicros != null) {
    const micros = Number(details.amountMicros) || 0;
    // Treat as major-currency units (USD/EUR/TRY approx.) for the chaos threshold.
    return micros / 1e6;
  }
  const text = String(details.amountDisplayString || '');
  const num = parseFloat(text.replace(/[^\d.,]/g, '').replace(',', '.'));
  return Number.isFinite(num) ? num : 0;
}

async function startYouTube({ url, videoId, apiKey }) {
  const key = (apiKey || process.env.YOUTUBE_API_KEY || '').trim();
  if (!key) {
    throw new Error('YouTube API anahtarı gerekli (ayarlar veya YOUTUBE_API_KEY)');
  }
  const id = (videoId && extractYouTubeVideoId(videoId)) || extractYouTubeVideoId(url);
  if (!id) {
    throw new Error('Geçerli bir YouTube canlı yayın linki veya video ID girin');
  }

  await stopLive({ silent: true });
  live.platform = 'youtube';
  live.youtubeAbort = false;
  emitStatus({ platform: 'youtube', connected: false, message: 'Canlı sohbet aranıyor…' });

  const videoRes = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=liveStreamingDetails,snippet&id=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}`
  );
  const videoData = await videoRes.json();
  if (videoData.error) {
    live.platform = null;
    throw new Error(videoData.error.message || 'YouTube API hatası');
  }
  const item = videoData.items?.[0];
  const liveChatId = item?.liveStreamingDetails?.activeLiveChatId;
  if (!liveChatId) {
    live.platform = null;
    throw new Error('Aktif canlı sohbet bulunamadı. Yayın açık ve sohbet açık mı?');
  }

  live.youtubeMeta = {
    videoId: id,
    liveChatId,
    title: item?.snippet?.title || '',
  };
  emitStatus({
    platform: 'youtube',
    connected: true,
    message: 'YouTube sohbetine bağlandı',
    videoId: id,
  });

  let pageToken;
  let firstPage = true;

  const poll = async () => {
    if (live.youtubeAbort || live.platform !== 'youtube') return;
    try {
      const endpoint = new URL('https://www.googleapis.com/youtube/v3/liveChatMessages');
      endpoint.searchParams.set('liveChatId', liveChatId);
      endpoint.searchParams.set('part', 'snippet,authorDetails');
      endpoint.searchParams.set('key', key);
      if (pageToken) endpoint.searchParams.set('pageToken', pageToken);

      const res = await fetch(endpoint);
      const data = await res.json();
      if (data.error) throw new Error(data.error.message || 'Sohbet okunamadı');

      pageToken = data.nextPageToken;
      const interval = Number(data.pollingIntervalMillis) || 5000;

      if (!firstPage) {
        for (const msg of data.items || []) {
          dispatchYouTubeMessage(msg);
        }
      }
      firstPage = false;

      if (live.youtubeAbort || live.platform !== 'youtube') return;
      live.youtubeTimer = setTimeout(() => {
        poll().catch((err) => console.error('youtube poll', err));
      }, interval);
    } catch (err) {
      console.error('youtube poll error', err);
      if (live.youtubeAbort || live.platform !== 'youtube') return;
      emitStatus({
        platform: 'youtube',
        connected: true,
        message: err?.message || 'Sohbet geçici olarak okunamadı, yeniden deneniyor…',
      });
      live.youtubeTimer = setTimeout(() => {
        poll().catch((e) => console.error('youtube poll', e));
      }, 8000);
    }
  };

  await poll();
}

function dispatchYouTubeMessage(msg) {
  try {
    const snippet = msg?.snippet || {};
    const author = msg?.authorDetails?.displayName || 'izleyici';
    const type = snippet.type;

    if (type === 'superChatEvent') {
      const details = snippet.superChatDetails || {};
      const usd = superChatUsd(details);
      const giftName = `Süper Sohbet${details.amountDisplayString ? ` (${details.amountDisplayString})` : ''}`;
      io.emit('gift', {
        username: author,
        giftName,
        diamondCount: Math.max(1, Math.round(usd * 2)),
        repeatEnd: true,
        amountUsd: usd,
        comment: details.userComment || '',
        platform: 'youtube',
        kind: 'superchat',
      });
      if (details.userComment) {
        io.emit('chat', { username: author, comment: details.userComment, platform: 'youtube' });
      }
      return;
    }

    if (type === 'superStickerEvent') {
      const details = snippet.superStickerDetails || {};
      const usd = superChatUsd(details);
      io.emit('gift', {
        username: author,
        giftName: `Süper Sticker${details.amountDisplayString ? ` (${details.amountDisplayString})` : ''}`,
        diamondCount: Math.max(1, Math.round(usd * 2)),
        repeatEnd: true,
        amountUsd: usd,
        platform: 'youtube',
        kind: 'supersticker',
      });
      return;
    }

    if (type === 'textMessageEvent' || snippet.textMessageDetails?.messageText) {
      const comment = snippet.textMessageDetails?.messageText || snippet.displayMessage || '';
      if (!comment) return;
      io.emit('chat', { username: author, comment, platform: 'youtube' });
    }
  } catch (err) {
    console.error('youtube message handler', err);
  }
}

app.get('/health', (_req, res) => {
  res.status(200).json({
    ok: true,
    status: 'ok',
    platform: live.platform,
    connected: Boolean(live.platform && (live.tiktok || live.youtubeMeta)),
    uptime: process.uptime(),
  });
});

io.on('connection', (socket) => {
  socket.emit('status', {
    platform: live.platform,
    connected: Boolean(live.platform && (live.tiktok || live.youtubeMeta)),
    message: live.platform ? 'Bağlı' : 'Hazır',
  });

  const startFromPayload = async (payload = {}) => {
    const platform = String(payload.platform || '').toLowerCase();
    try {
      if (platform === 'tiktok') {
        await startTikTok(payload.username || payload.uniqueId || payload.handle);
      } else if (platform === 'youtube') {
        await startYouTube({
          url: payload.url || payload.videoUrl || payload.liveUrl,
          videoId: payload.videoId || payload.id,
          apiKey: payload.apiKey || payload.key,
        });
      } else {
        throw new Error('Platform tiktok veya youtube olmalı');
      }
    } catch (err) {
      console.error('start-live', err);
      emitStatus({
        platform: platform || live.platform,
        connected: Boolean(live.tiktok || live.youtubeMeta),
        message: err?.message || 'Bağlantı başarısız',
      });
    }
  };

  socket.on('start', startFromPayload);
  socket.on('start-live', startFromPayload);
  socket.on('connect-platform', startFromPayload);
  socket.on('switch', startFromPayload);
  socket.on('switch-platform', startFromPayload);

  socket.on('stop', () => {
    stopLive().catch((err) => console.error('stop', err));
  });
  socket.on('stop-live', () => {
    stopLive().catch((err) => console.error('stop', err));
  });
  socket.on('disconnect-platform', () => {
    stopLive().catch((err) => console.error('stop', err));
  });
});

process.on('unhandledRejection', (err) => {
  console.error('unhandledRejection', err);
});
process.on('uncaughtException', (err) => {
  console.error('uncaughtException', err);
});

const shutdown = async () => {
  try {
    await stopLive({ silent: true });
  } catch {
    /* ignore */
  }
  httpServer.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Market Temizleme http://localhost:${PORT}`);
});
