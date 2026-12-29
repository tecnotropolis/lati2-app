/**
 * ============================================================================
 * LATI2 — PROPIEDAD INTELECTUAL Y TITULARIDAD EXCLUSIVA
 * ----------------------------------------------------------------------------
 * Toda esta idea, código fuente, diseño, derechos de propiedad intelectual,
 * derechos de autor y el 100% de sus ganancias e ingresos pertenecen de forma
 * exclusiva a:
 *   Marlon Julio Pérez Gómez — C.I. V-17.440.055 — Venezolano.
 * Copyright (c) 2026 Marlon Julio Pérez Gómez. Todos los derechos reservados.
 * ============================================================================
 */
require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const multer = require('multer');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const compression = require('compression');

const config = require('./config');
const {
  db,
  hashPassword,
  verifyPassword,
  generateSessionToken,
  generateVerificationCode,
  getAllSettings,
  setSetting,
  sanitizeUser,
  uploadUrlExists,
  getGalleryQuota,
  getCurrentGalleryMonthInfo,
} = require('./db');
const { sendPseudoEmail, isRealEmailConfigured } = require('./mailer');
const { getDriveStatus, backupSnapshotToDrive } = require('./driveBackup');
const {
  securityHeadersMiddleware,
  intrusionShieldMiddleware,
  startSecurityWatchdogs,
  runSelfAudit,
  logSecurityEvent,
  getSecurityOverview,
  getClientIp,
} = require('./securitySentinel');
const { fetchLiveBcvRate, getCurrentBcvInfo, startBcvAutoSync } = require('./bcvRate');
const { runPaymentVerificationAgent, getAgentDashboardData } = require('./paymentAgent');
const sharp = require('sharp');
const { BUILD_ID, attachSseClient, broadcast, getOnlineCount } = require('./liveBus');
const { analyzeChatMedia, extractVideoPoster, extractVideoPoster9x16, prewarmNsfwModel, isNsfwModelReady } = require('./mediaModeration');
const { renderUserOgCardJpeg } = require('./ogCard');

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(securityHeadersMiddleware);
app.use(
  compression({
    threshold: 1024,
    level: 6,
    filter(req, res) {
      if (req.path === '/api/live/stream' || req.headers.range) return false;
      return compression.filter(req, res);
    },
  })
);
app.use(express.json({ limit: '4mb' }));
app.use(cookieParser());
app.use(intrusionShieldMiddleware);

const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
  'image/avif',
]);
const ALLOWED_CHAT_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
  'video/3gpp',
]);
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(config.UPLOADS_DIR, { recursive: true });
    cb(null, config.UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif', '.avif'].includes(ext) ? ext : '.jpg';
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const mime = String(file.mimetype || '').toLowerCase();
    if (ALLOWED_MIMES.has(mime) || mime.startsWith('image/')) cb(null, true);
    else cb(new Error('Solo se permiten imágenes JPG, PNG, WebP, GIF o HEIC (máx. 15 MB).'));
  },
});

const ALLOWED_CHAT_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
  'audio/3gpp',
]);

function isChatAudioUpload(file) {
  const mime = String(file?.mimetype || '').toLowerCase().split(';')[0].trim();
  const orig = String(file?.originalname || '').toLowerCase();
  if (ALLOWED_CHAT_AUDIO_MIMES.has(mime) || mime.startsWith('audio/')) return true;
  if (orig.startsWith('voice-') && (mime === 'video/webm' || mime === 'application/octet-stream' || orig.endsWith('.webm') || orig.endsWith('.m4a') || orig.endsWith('.ogg') || orig.endsWith('.mp4'))) {
    return true;
  }
  return ['.m4a', '.mp3', '.ogg', '.wav', '.aac', '.weba'].includes(path.extname(orig));
}

const chatMediaStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(config.UPLOADS_DIR, { recursive: true });
    cb(null, config.UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const mime = String(file.mimetype || '').toLowerCase().split(';')[0].trim();
    const isAudio = isChatAudioUpload(file);
    const isVideo = !isAudio && mime.startsWith('video/');
    const rawExt = path.extname(file.originalname || '').toLowerCase();
    const validExts = isAudio
      ? ['.webm', '.m4a', '.mp4', '.mp3', '.ogg', '.wav', '.aac', '.weba']
      : isVideo
      ? ['.mp4', '.webm', '.mov', '.m4v', '.3gp']
      : ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif', '.avif'];
    const fallbackExt = isAudio
      ? mime.includes('mp4') || mime.includes('m4a') || mime.includes('aac')
        ? '.m4a'
        : mime.includes('ogg')
        ? '.ogg'
        : mime.includes('mpeg') || mime.includes('mp3')
        ? '.mp3'
        : '.webm'
      : isVideo
      ? '.mp4'
      : '.jpg';
    const safeExt = validExts.includes(rawExt) ? rawExt : fallbackExt;
    cb(null, `${isAudio ? 'voice' : 'dm'}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
  },
});

const uploadChatMedia = multer({
  storage: chatMediaStorage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const mime = String(file.mimetype || '').toLowerCase().split(';')[0].trim();
    if (
      ALLOWED_MIMES.has(mime) ||
      mime.startsWith('image/') ||
      ALLOWED_CHAT_VIDEO_MIMES.has(mime) ||
      mime.startsWith('video/') ||
      isChatAudioUpload(file)
    ) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten fotos, videos o notas de voz de hasta 50 MB.'));
    }
  },
});

const profileMediaStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(config.UPLOADS_DIR, { recursive: true });
    cb(null, config.UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const mime = String(file.mimetype || '').toLowerCase().split(';')[0].trim();
    const isVideo = mime.startsWith('video/');
    const rawExt = path.extname(file.originalname || '').toLowerCase();
    const validExts = isVideo
      ? ['.mp4', '.webm', '.mov', '.m4v', '.3gp']
      : ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif', '.avif'];
    const safeExt = validExts.includes(rawExt) ? rawExt : isVideo ? '.mp4' : '.jpg';
    cb(null, `${isVideo ? 'reel' : 'post'}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
  },
});

const uploadProfileMedia = multer({
  storage: profileMediaStorage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const mime = String(file.mimetype || '').toLowerCase().split(';')[0].trim();
    if (
      ALLOWED_MIMES.has(mime) ||
      mime.startsWith('image/') ||
      ALLOWED_CHAT_VIDEO_MIMES.has(mime) ||
      mime.startsWith('video/')
    ) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten fotos (Post 1080×1200) o videos (Reel 9:16) de hasta 50 MB.'));
    }
  },
});

function attachAuth(req, _res, next) {
  const candidates = [];
  if (req.cookies?.latido_session) candidates.push(String(req.cookies.latido_session));
  if (req.headers['x-session-token']) {
    const hdrTok = String(req.headers['x-session-token']);
    if (!candidates.includes(hdrTok)) candidates.push(hdrTok);
  }
  req.user = null;
  req.sessionToken = null;
  for (const token of candidates) {
    const row = db
      .prepare(
        `SELECT u.* FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ? AND s.expires_at > datetime('now')`
      )
      .get(token);
    if (row) {
      req.user = row;
      req.sessionToken = token;
      break;
    }
  }
  next();
}
app.use(attachAuth);

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Inicia sesión para continuar.' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || !req.user.is_admin) {
    return res.status(403).json({ error: 'Acceso reservado para administradores.' });
  }
  next();
}

function normalizeAlias(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._-]/g, '');
}

function normalizePhoneDigits(raw) {
  return String(raw || '').replace(/\D/g, '');
}

function findUserByIdentifier(rawIdentifier) {
  const raw = String(rawIdentifier || '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  const cleanAlias = normalizeAlias(raw);
  const digits = normalizePhoneDigits(raw);

  // 1. Direct email, alias, or exact phone match
  let user = db
    .prepare('SELECT * FROM users WHERE lower(email) = ? OR lower(alias) = ? OR phone = ?')
    .get(lower, cleanAlias, raw);
  if (user) return user;

  // 2. Smart Venezuelan / international phone matching (e.g. 04142513869 == +584142513869 == 0414-251-3869)
  if (digits.length >= 8) {
    const tail10 = digits.slice(-10);
    const candidates = db.prepare("SELECT * FROM users WHERE phone IS NOT NULL AND phone != ''").all();
    user = candidates.find((u) => {
      const uDigits = normalizePhoneDigits(u.phone);
      return uDigits === digits || (uDigits.length >= 10 && tail10.length === 10 && uDigits.slice(-10) === tail10);
    });
    if (user) return user;
  }

  return null;
}

function maskEmail(email) {
  const [local = '', domain = ''] = String(email || '').split('@');
  if (!domain) return '***';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'•'.repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}

function maskPhone(phone) {
  const d = normalizePhoneDigits(phone);
  if (d.length < 4) return '••••';
  return `${d.length > 10 ? '+' + d.slice(0, 2) + ' ' : ''}•••• ••${d.slice(-4)}`;
}

async function sendRecoverySms({ toPhone, code, brandName, alias }) {
  const sid = process.env.TWILIO_ACCOUNT_SID || '';
  const authToken = process.env.TWILIO_AUTH_TOKEN || '';
  const fromNum = process.env.TWILIO_FROM_NUMBER || '';
  const bodyText = `${brandName}: Tu código de recuperación para @${alias} es ${code}. Expira en 15 minutos. No lo compartas con nadie.`;

  if (sid && authToken && fromNum) {
    try {
      const formattedTo = toPhone.startsWith('+') ? toPhone : `+58${normalizePhoneDigits(toPhone).replace(/^0/, '')}`;
      const form = new URLSearchParams({ To: formattedTo, From: fromNum, Body: bodyText });
      const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${authToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
      if (resp.ok) return { provider: 'twilio-live', sent: true, delivered: true };
    } catch { /* fall through safely without exposing code */ }
  }

  return { provider: 'sms-unconfigured', sent: false, delivered: false };
}

function createSession(res, userId, req = null) {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    expiresAt
  );
  const isHttps = Boolean(
    req && (req.secure || String(req.headers['x-forwarded-proto'] || '').toLowerCase() === 'https')
  );
  res.cookie('latido_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    maxAge: 30 * 24 * 3600 * 1000,
  });
  return token;
}

// Strict privacy helper: ONLY the owner of the heart (or admin) can see WHO sent gifts
function buildProfilePayload(targetRow, viewerUser) {
  const isOwner = Boolean(viewerUser && viewerUser.id === targetRow.id);
  const canSeeGiftSenders = Boolean(isOwner || viewerUser?.is_admin);
  const isFollowing = viewerUser
    ? Boolean(
        db
          .prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?')
          .get(viewerUser.id, targetRow.id)
      )
    : false;

  const recentGifts = canSeeGiftSenders
    ? db
        .prepare('SELECT * FROM gift_transactions WHERE recipient_user_id = ? ORDER BY id DESC LIMIT 15')
        .all(targetRow.id)
    : [];

  return {
    ...sanitizeUser(targetRow, { includePrivate: isOwner }),
    isOwner,
    canSeeGiftSenders,
    isFollowing,
    recentGifts,
  };
}

async function creditGiftsToRecipient({
  senderUser,
  senderName,
  recipientId,
  gift,
  quantity,
  message,
  isAnonymous,
  isFreeGift,
  paymentId,
}) {
  const recipientBefore = db.prepare('SELECT * FROM users WHERE id = ?').get(recipientId);
  if (!recipientBefore) throw new Error('Participante destino no encontrado.');

  const qty = Math.max(1, Math.min(500, Number(quantity || 1)));
  const newTotal = recipientBefore.gifts_received + qty;
  const justEnteredRanking = !recipientBefore.is_ranked && newTotal >= config.BRAND.heartGoal;

  db.prepare(
    `UPDATE users
     SET gifts_received = gifts_received + ?,
         is_ranked = CASE WHEN gifts_received + ? >= ? THEN 1 ELSE is_ranked END,
         ranked_at = CASE WHEN is_ranked = 0 AND gifts_received + ? >= ? THEN datetime('now') ELSE ranked_at END
     WHERE id = ?`
  ).run(qty, qty, config.BRAND.heartGoal, qty, config.BRAND.heartGoal, recipientId);

  if (senderUser) {
    db.prepare('UPDATE users SET gifts_sent = gifts_sent + ? WHERE id = ?').run(qty, senderUser.id);
  }

  const displaySender = isAnonymous
    ? 'Admirador Secreto'
    : senderName || senderUser?.display_name || 'Invitado Especial';
  const senderAlias = isAnonymous ? 'anonimo' : senderUser?.alias || 'invitado';

  const insertTx = db.prepare(`
    INSERT INTO gift_transactions (
      sender_user_id, sender_alias, sender_name, recipient_user_id,
      gift_slug, gift_name, gift_emoji, message, is_anonymous, is_free_gift, payment_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const txRowsToLog = Math.min(qty, 25);
  db.exec('BEGIN IMMEDIATE');
  try {
    for (let i = 0; i < txRowsToLog; i++) {
      insertTx.run(
        senderUser?.id || null,
        senderAlias,
        displaySender,
        recipientId,
        gift.slug,
        gift.name,
        gift.emoji,
        i === 0 ? String(message || '').slice(0, 180) : '',
        isAnonymous ? 1 : 0,
        isFreeGift ? 1 : 0,
        paymentId || null
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* ok */ }
    throw err;
  }

  const recipientAfter = db.prepare('SELECT * FROM users WHERE id = ?').get(recipientId);
  const sanitized = sanitizeUser(recipientAfter);

  // Fire-and-forget email dispatch so external SMTP/API latency NEVER stalls user taps
  sendPseudoEmail({
    to: recipientAfter.email,
    subject: justEnteredRanking
      ? `🏆 ¡Tu corazón se llenó! Entraste al Top Latidos (#${sanitized.rankPosition})`
      : `${gift.emoji} Recibiste ${qty > 1 ? `${qty}x ` : ''}${gift.name} en tu corazón`,
    preheader: `Solo tú puedes ver quién te envió este obsequio en ${getAllSettings().brandName}`,
    bodyHtml: `
      <h2 style="margin:0 0 12px;font-family:Georgia,serif;color:#9E1432;">
        ${justEnteredRanking ? '¡Felicidades! Tu corazón alcanzó los 200 regalos' : '¡Nuevo obsequio en tu corazón!'}
      </h2>
      <p>Hola <strong>${recipientAfter.display_name}</strong> (@${recipientAfter.alias}),</p>
      <p><strong>${displaySender}</strong> acaba de enviarte <strong>${qty} × ${gift.emoji} ${gift.name}</strong>${
        isFreeGift ? ' (1er regalo de bienvenida gratis)' : ''
      }.</p>
      ${
        message
          ? `<blockquote style="margin:16px 0;padding:12px 16px;background:#FDF8F6;border-left:3px solid #E11D48;font-style:italic;">“${String(
              message
            )
              .replace(/</g, '&lt;')
              .slice(0, 180)}”</blockquote>`
          : ''
      }
      <p>Tu corazón ahora suma <strong>${recipientAfter.gifts_received} / ${config.BRAND.heartGoal} regalos</strong> (${
        sanitized.progressPct
      }%).</p>
      <p style="font-size:12.5px;color:#66585D;">🔒 Privacidad activa: únicamente tú puedes ver el nombre de quien te envía regalos.</p>
    `,
    textBody: `Hola ${recipientAfter.display_name}, ${displaySender} te envió ${qty}x ${gift.name}. Ahora tienes ${recipientAfter.gifts_received}/200 regalos.`,
  }).catch(() => {});

  broadcast('gift_sent', {
    recipientAlias: sanitized.alias,
    recipientName: sanitized.displayName,
    recipientCity: sanitized.city,
    giftsReceived: sanitized.giftsReceived,
    remainingToRank: sanitized.remainingToRank,
    progressPct: sanitized.progressPct,
    isRanked: sanitized.isRanked,
    rankPosition: sanitized.rankPosition,
    justEnteredRanking,
    giftName: gift.name,
    giftEmoji: gift.emoji,
    quantity: qty,
  });

  if (!senderUser || senderUser.id !== recipientId) {
    createUserNotification({
      userId: recipientId,
      type: 'gift',
      actorAlias: senderAlias,
      actorName: displaySender,
      title: justEnteredRanking
        ? `🏆 ¡Entraste al Top Latidos (#${sanitized.rankPosition})!`
        : `${gift.emoji} Nuevo regalo recibido`,
      body: `${displaySender} te envió ${qty > 1 ? `${qty}× ` : ''}${gift.name}${message ? `: "${message.slice(0, 80)}"` : ''}`,
    });
  }

  return { recipient: sanitized, justEnteredRanking };
}

// ---------- REAL-TIME SSE STREAM & LIVE BUILD SYNC ----------
app.get('/api/live/stream', (req, res) => {
  attachSseClient(req, res);
});

function createUserNotification({ userId, type, actorAlias = '', actorName = '', title, body }) {
  if (!userId) return null;
  const res = db
    .prepare(
      `INSERT INTO notifications (user_id, type, actor_alias, actor_name, title, body)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(userId, type, actorAlias, actorName, title, body);
  const unreadCount = db
    .prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0')
    .get(userId).c;
  const notif = db.prepare('SELECT * FROM notifications WHERE id = ?').get(Number(res.lastInsertRowid));
  broadcast('user_notification', {
    targetUserId: userId,
    unreadCount,
    notification: notif,
  });
  return { notification: notif, unreadCount };
}

function getUserInventory(userId) {
  if (!userId) return [];
  return db
    .prepare(
      `SELECT inv.gift_slug AS slug, inv.quantity, g.name, g.emoji, g.category, g.price_usd, g.accent, g.description
       FROM user_gift_inventory inv
       JOIN gifts_catalog g ON g.slug = inv.gift_slug
       WHERE inv.user_id = ? AND inv.quantity > 0
       ORDER BY g.price_usd ASC`
    )
    .all(userId);
}

function addGiftToInventory(userId, giftSlug, quantity) {
  const qty = Math.max(1, Number(quantity || 1));
  db.prepare(
    `INSERT INTO user_gift_inventory (user_id, gift_slug, quantity, updated_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, gift_slug) DO UPDATE SET
       quantity = quantity + excluded.quantity,
       updated_at = datetime('now')`
  ).run(userId, giftSlug, qty);
  return getUserInventory(userId);
}

function getPendingInventoryOrders(userId) {
  if (!userId) return [];
  return db
    .prepare(
      `SELECT p.id, p.order_code, p.gift_slug AS slug, p.quantity, p.amount_usd, p.amount_bs,
              p.method, p.reference_code, p.status, p.created_at,
              g.name, g.emoji, g.category, g.price_usd, g.accent
       FROM payments p
       JOIN gifts_catalog g ON g.slug = p.gift_slug
       WHERE p.user_id = ?
         AND p.delivery_mode = 'keep_inventory'
         AND p.status = 'pending'
       ORDER BY p.id DESC
       LIMIT 30`
    )
    .all(userId);
}

// ---------- BOOTSTRAP & CATALOG ----------
app.get('/api/health', (_req, res) => {
  const bcv = getCurrentBcvInfo();
  res.json({
    ok: true,
    brand: config.BRAND.name,
    buildId: BUILD_ID,
    onlineCount: getOnlineCount(),
    bcvRate: bcv.rate,
    bcvSource: bcv.source,
    nsfwNeuralReady: isNsfwModelReady(),
    timestamp: new Date().toISOString(),
  });
});

function isVideoGalleryUrl(url) {
  return /\.(mp4|webm|mov|m4v|3gp)(\?|$)/i.test(String(url || ''));
}

function getGalleryMediaMetaMap(ownerId) {
  const rows = db.prepare('SELECT * FROM gallery_media_meta WHERE user_id = ?').all(ownerId);
  const map = new Map();
  for (const r of rows) map.set(r.photo_url, r);
  return map;
}

function buildPhotosMeta(ownerRow, viewerUser) {
  if (!ownerRow) return {};
  let gallery = [];
  try { gallery = JSON.parse(ownerRow.gallery_json || '[]'); } catch { gallery = []; }
  const mediaMap = getGalleryMediaMetaMap(ownerRow.id);
  const meta = {};
  for (const url of gallery) {
    const likeCount = db
      .prepare('SELECT COUNT(*) AS c FROM photo_likes WHERE owner_user_id = ? AND photo_url = ?')
      .get(ownerRow.id, url).c;
    const commentCount = db
      .prepare('SELECT COUNT(*) AS c FROM photo_comments WHERE owner_user_id = ? AND photo_url = ?')
      .get(ownerRow.id, url).c;
    const likedByMe = viewerUser
      ? Boolean(
          db
            .prepare('SELECT 1 FROM photo_likes WHERE owner_user_id = ? AND photo_url = ? AND liker_user_id = ?')
            .get(ownerRow.id, url, viewerUser.id)
        )
      : false;
    const mm = mediaMap.get(url);
    const mediaType = mm?.media_type || (isVideoGalleryUrl(url) ? 'reel' : 'photo');
    meta[url] = {
      likeCount,
      commentCount,
      likedByMe,
      mediaType,
      caption: mm?.caption || '',
      location: mm?.location || '',
      filterName: mm?.filter_name || 'normal',
      allowComments: mm ? Boolean(mm.allow_comments) : true,
      posterUrl: mm?.poster_url || '',
      width: Number(mm?.width || (mediaType === 'reel' ? 1080 : 1080)),
      height: Number(mm?.height || (mediaType === 'reel' ? 1920 : 1200)),
    };
  }
  return meta;
}

const PLACEHOLDER_WALLETS = new Set([
  'TX9kLati2USDT8wQp2nVzR7mK4xJ9vP3sH',
  '0x71C9Lati2USDT4B2e8A91c5F30dE7a2C8941',
  'TX9kLatidoDemo8wQp2nVzR7mK4xJ9vP3sH',
]);

function isRealBinanceWallet(address, network) {
  const clean = String(address || '').trim();
  if (!clean || PLACEHOLDER_WALLETS.has(clean)) return false;
  if (/lati2usdt|latidodemo|demo/i.test(clean)) return false;
  if (network === 'TRC20') return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(clean);
  if (network === 'BEP20') return /^0x[0-9a-fA-F]{40}$/.test(clean);
  return false;
}

const CURRENT_TERMS_VERSION = '2026.2';

function isBlockedBetween(userAId, userBId) {
  if (!userAId || !userBId || Number(userAId) === Number(userBId)) return false;
  const row = db
    .prepare(
      `SELECT 1 FROM user_blocks
       WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)
       LIMIT 1`
    )
    .get(userAId, userBId, userBId, userAId);
  return Boolean(row);
}

function getBlockedUserIds(viewerId) {
  const set = new Set();
  if (!viewerId) return set;
  db.prepare('SELECT blocker_id, blocked_id FROM user_blocks WHERE blocker_id = ? OR blocked_id = ?')
    .all(viewerId, viewerId)
    .forEach((r) => {
      if (Number(r.blocker_id) !== Number(viewerId)) set.add(Number(r.blocker_id));
      if (Number(r.blocked_id) !== Number(viewerId)) set.add(Number(r.blocked_id));
    });
  return set;
}

app.get('/api/bootstrap', (req, res) => {
  const settings = getAllSettings();
  const gifts = db.prepare('SELECT * FROM gifts_catalog ORDER BY price_usd ASC, rowid ASC').all();
  const blockedIds = req.user ? getBlockedUserIds(req.user.id) : new Set();
  const stats = {
    totalUsers: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
    rankedUsers: db.prepare('SELECT COUNT(*) AS c FROM users WHERE is_ranked = 1').get().c,
    totalGiftsSent: db.prepare('SELECT COALESCE(SUM(gifts_received), 0) AS c FROM users').get().c,
    maxCapacityUsers: config.BRAND.maxCapacityUsers,
    heartGoal: config.BRAND.heartGoal,
    giftPriceUsd: config.BRAND.giftPriceUsd,
  };

  const featuredAlias = normalizeAlias(req.query.alias);
  let featuredRow = null;
  let featuredBlocked = false;
  if (featuredAlias) {
    const candidate = db.prepare('SELECT * FROM users WHERE alias = ?').get(featuredAlias);
    if (candidate && req.user && isBlockedBetween(req.user.id, candidate.id)) {
      featuredBlocked = true;
    } else {
      featuredRow = candidate;
    }
  }
  if (!featuredRow && req.user) {
    featuredRow = req.user;
  }
  if (!featuredRow) {
    featuredRow =
      db.prepare('SELECT * FROM users WHERE alias = ?').get('sofia_bqto') ||
      db.prepare('SELECT * FROM users ORDER BY gifts_received DESC LIMIT 1').get();
  }

  const inventory = req.user ? getUserInventory(req.user.id) : [];
  const inventoryTotal = inventory.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const pendingInventory = req.user ? getPendingInventoryOrders(req.user.id) : [];
  const pendingInventoryTotal = pendingInventory.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  if (req.user) pruneReadDmNotifications(req.user.id);
  const unreadNotifications = req.user
    ? getUnreadNotificationCount(req.user.id)
    : 0;
  const blockedUsersCount = req.user
    ? db.prepare('SELECT COUNT(*) AS c FROM user_blocks WHERE blocker_id = ?').get(req.user.id).c
    : 0;
  const dmSummary = req.user ? getDmUnreadSummary(req.user.id) : { unreadCount: 0, pendingRequestsCount: 0 };

  const topRanked = db
    .prepare('SELECT * FROM users WHERE is_ranked = 1 ORDER BY gifts_received DESC, followers_count DESC, id ASC LIMIT 8')
    .all()
    .filter((r) => !blockedIds.has(Number(r.id)))
    .slice(0, 3)
    .map((r) => sanitizeUser(r));
  const topRising = db
    .prepare('SELECT * FROM users WHERE is_ranked = 0 ORDER BY gifts_received DESC, followers_count DESC, id ASC LIMIT 8')
    .all()
    .filter((r) => !blockedIds.has(Number(r.id)))
    .slice(0, 2)
    .map((r) => sanitizeUser(r));

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    featuredBlocked,
    blockedUsersCount,
    unreadDmCount: dmSummary.unreadCount,
    pendingDmRequestsCount: dmSummary.pendingRequestsCount,
    termsVersion: CURRENT_TERMS_VERSION,
    brand: {
      ...config.BRAND,
      name: settings.brandName,
    },
    packages: config.GIFT_PACKAGES,
    securityPolicy: {
      zeroStoredPaymentMethods: true,
      privateGiftSenders: true,
      autoAuditHours: 24,
    },
    settings: {
      bcvRate: getCurrentBcvInfo().rate,
      bcvInfo: getCurrentBcvInfo(),
      pagoMovil: {
        bank: settings.pagoMovilBank,
        phone: settings.pagoMovilPhone,
        documentId: settings.pagoMovilId,
        holder: settings.pagoMovilHolder,
      },
      binance: {
        trc20Address: isRealBinanceWallet(settings.binanceTrc20, 'TRC20') ? settings.binanceTrc20 : '',
        bep20Address: isRealBinanceWallet(settings.binanceBep20, 'BEP20') ? settings.binanceBep20 : '',
        trc20Configured: isRealBinanceWallet(settings.binanceTrc20, 'TRC20'),
        bep20Configured: isRealBinanceWallet(settings.binanceBep20, 'BEP20'),
        configured:
          isRealBinanceWallet(settings.binanceTrc20, 'TRC20') ||
          isRealBinanceWallet(settings.binanceBep20, 'BEP20'),
        minUsd: config.PAYMENTS.binance.minUsd,
        binancePayId: settings.binancePayId,
      },
      stripeEnabled: config.PAYMENTS.stripe.enabled,
      productionPaymentsMode: true,
      mailFromAddress: settings.mailFromAddress,
      mailFromName: settings.mailFromName,
    },
    stats,
    gifts,
    me: req.user ? sanitizeUser(req.user, { includePrivate: true }) : null,
    sessionToken: req.user && req.sessionToken ? req.sessionToken : null,
    inventory,
    inventoryTotal,
    pendingInventory,
    pendingInventoryTotal,
    unreadNotifications,
    unreadDmCount: req.user ? getDmUnreadSummary(req.user.id).unreadCount : 0,
    spotlightUsers: [...topRising, ...topRanked],
    featuredPhotoMeta: featuredRow ? buildPhotosMeta(featuredRow, req.user) : {},
    featuredProfile: featuredRow ? buildProfilePayload(featuredRow, req.user) : null,
  });
});

// Live BCV Official Rate Sync Endpoint
app.post('/api/bcv/sync', async (_req, res) => {
  const info = await fetchLiveBcvRate();
  res.json({ ok: true, bcvInfo: info });
});

// Direct Gift Deep-Link QR Code Generator (for 9:16 WhatsApp Status & RRSS cards)
const QRCode = require('qrcode');
app.get('/api/qr', async (req, res) => {
  try {
    const alias = normalizeAlias(req.query.alias || 'sofia_bqto');
    const origin = `${req.headers['x-forwarded-proto'] || req.protocol}://${req.headers['x-forwarded-host'] || req.get('host')}`;
    const targetUrl = `${origin}/u/${encodeURIComponent(alias)}?regalar=1`;
    const pngBuffer = await QRCode.toBuffer(targetUrl, {
      type: 'png',
      width: 220,
      margin: 1,
      color: { dark: '#18181B', light: '#FFFFFF' },
    });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(pngBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- AUTH & REGISTRATION ----------
app.post('/api/auth/register', async (req, res) => {
  try {
    const displayName = String(req.body.displayName || '').trim();
    const alias = normalizeAlias(req.body.alias);
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim().replace(/\s+/g, '');
    const city = String(req.body.city || 'Caracas').trim().slice(0, 60);
    const password = String(req.body.password || '');
    const acceptTerms = Boolean(req.body.acceptTerms);

    if (!displayName || displayName.length < 2) {
      return res.status(400).json({ error: 'Ingresa tu nombre o apodo (mínimo 2 caracteres).' });
    }
    if (!alias || alias.length < 3 || alias.length > 24) {
      return res
        .status(400)
        .json({ error: 'Tu alias debe tener entre 3 y 24 caracteres (letras, números, punto o guion).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
    }
    if (!/^\+?[0-9-]{8,18}$/.test(phone)) {
      return res.status(400).json({ error: 'Ingresa un número de teléfono válido (ej. +584121234567).' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Crea una contraseña de al menos 6 caracteres.' });
    }
    if (!acceptTerms) {
      return res.status(400).json({
        error: 'Debes leer y aceptar los Términos y Condiciones, la Política de Privacidad y las Normas de la Comunidad para registrarte.',
      });
    }

    const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
    if (totalUsers >= config.BRAND.maxCapacityUsers) {
      return res.status(403).json({ error: 'Se alcanzó el límite de 100.000 participantes activos.' });
    }

    if (db.prepare('SELECT id FROM users WHERE alias = ?').get(alias)) {
      return res.status(409).json({ error: `El alias @${alias} ya está ocupado.` });
    }
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      return res.status(409).json({ error: 'Ese correo electrónico ya está registrado.' });
    }
    if (db.prepare('SELECT id FROM users WHERE phone = ?').get(phone)) {
      return res.status(409).json({ error: 'Ese número de teléfono ya está registrado.' });
    }

    const code = generateVerificationCode();
    const passHash = hashPassword(password);
    const gender = req.body.gender === 'hombre' ? 'hombre' : 'mujer';
    const allowedThemes = ['femenino', 'masculino', 'lavanda', 'esmeralda', 'noche', 'vino', 'abismo', 'bosque'];
    const requestedTheme = String(req.body.themePalette || '').trim();
    const themePalette = allowedThemes.includes(requestedTheme)
      ? requestedTheme
      : gender === 'hombre'
      ? 'masculino'
      : 'femenino';
    const acceptedIp = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '')
      .split(',')[0]
      .trim()
      .slice(0, 64);

    const result = db
      .prepare(
        `INSERT INTO users (
          alias, display_name, email, phone, city, password_hash,
          gender, theme_palette,
          terms_accepted_at, terms_version, terms_accepted_ip,
          verified, verification_code, free_gift_available, gift_credits
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, ?, 0, ?, 1, 0)`
      )
      .run(alias, displayName, email, phone, city, passHash, gender, themePalette, CURRENT_TERMS_VERSION, acceptedIp, code);

    const userId = Number(result.lastInsertRowid);
    const sessionToken = createSession(res, userId, req);

    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const brandName = getAllSettings().brandName;

    const mailResult = await sendPseudoEmail({
      to: email,
      subject: `❤️ Confirma tu cuenta en ${brandName} y activa tu 1er Regalo Gratis`,
      preheader: `Tu código de confirmación es ${code}`,
      bodyHtml: `
        <h2 style="margin:0 0 12px;font-family:Georgia,serif;color:#9E1432;">¡Bienvenido/a a ${brandName}!</h2>
        <p>Hola <strong>${displayName}</strong>, tu alias público ya fue reservado: <strong>@${alias}</strong>.</p>
        <p>Ingresa este código para confirmar tu cuenta y desbloquear tu <strong>primer regalo gratis</strong>:</p>
        <div style="margin:20px 0;padding:16px;text-align:center;background:#FDF8F6;border:1px dashed #E11D48;border-radius:12px;font-size:28px;font-weight:700;letter-spacing:0.25em;color:#9E1432;">
          ${code}
        </div>
      `,
      textBody: `Hola ${displayName} (@${alias}), tu código de confirmación en ${brandName} es: ${code}.`,
    });

    const newUser = sanitizeUser(userRow, { includePrivate: true });
    broadcast('user_joined', {
      alias: newUser.alias,
      displayName: newUser.displayName,
      city: newUser.city,
    });

    res.status(201).json({
      user: newUser,
      sessionToken,
      requiresConfirmation: true,
      demoVerificationCode: mailResult.provider.includes('sandbox') ? code : undefined,
      sentFrom: mailResult.from,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Error al registrar cuenta.' });
  }
});

app.post('/api/auth/confirm', requireAuth, async (req, res) => {
  const code = String(req.body.code || '').trim();
  if (req.user.verified) {
    return res.json({ user: sanitizeUser(req.user, { includePrivate: true }), confirmed: true });
  }
  if (!code || code !== req.user.verification_code) {
    return res.status(400).json({ error: 'Código de confirmación incorrecto. Revisa tu buzón de notificaciones.' });
  }

  db.prepare("UPDATE users SET verified = 1, verification_code = '' WHERE id = ?").run(req.user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

  await sendPseudoEmail({
    to: updated.email,
    subject: `🎁 ¡Cuenta confirmada en ${getAllSettings().brandName}! Ya tienes tu 1er regalo gratis`,
    preheader: 'Tu corazón está activo y tu enlace listo para WhatsApp',
    bodyHtml: `
      <h2 style="margin:0 0 12px;font-family:Georgia,serif;color:#9E1432;">¡Tu corazón ya está latiendo!</h2>
      <p>Tu cuenta <strong>@${updated.alias}</strong> fue confirmada y protegida con éxito.</p>
      <p><strong>Regalo de bienvenida activo:</strong> envía tu primer obsequio de San Valentín totalmente gratis a otro participante.</p>
    `,
    textBody: `Cuenta @${updated.alias} confirmada. Ya tienes tu primer regalo gratis activo.`,
  });

  res.json({ user: sanitizeUser(updated, { includePrivate: true }), confirmed: true });
});

app.post('/api/auth/login', async (req, res) => {
  const identifier = String(req.body.identifier || '').trim();
  const password = String(req.body.password || '');
  const ip = getClientIp(req);

  if (!identifier || !password) {
    return res.status(400).json({ error: 'Ingresa tu correo, @alias o teléfono y tu contraseña.' });
  }

  const user = findUserByIdentifier(identifier);

  if (user && user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
    return res.status(423).json({
      error: 'Cuenta bloqueada temporalmente por varios intentos. Usa "¿Olvidaste tu contraseña?" para recuperarla al instante.',
    });
  }

  const passwordValid = Boolean(
    user && (verifyPassword(password, user.password_hash) || (password.trim() !== password && verifyPassword(password.trim(), user.password_hash)))
  );

  if (!user || !passwordValid) {
    if (user) {
      const fails = Number(user.failed_logins || 0) + 1;
      if (fails >= 5) {
        const lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        db.prepare('UPDATE users SET failed_logins = 0, locked_until = ? WHERE id = ?').run(lockUntil, user.id);
        await logSecurityEvent({
          severity: 'HIGH',
          eventType: 'BRUTE_FORCE_LOCKOUT',
          ipAddress: ip,
          reqPath: '/api/auth/login',
          detail: `5 intentos fallidos sobre la cuenta @${user.alias} desde IP ${ip}.`,
          autoAction: 'Cuenta protegida y bloqueada automáticamente por 15 minutos',
          notifyAdmin: true,
        });
      } else {
        db.prepare('UPDATE users SET failed_logins = ? WHERE id = ?').run(fails, user.id);
      }
    }
    return res.status(401).json({
      error: !user
        ? 'No encontramos una cuenta con ese correo, @alias o teléfono.'
        : 'Contraseña incorrecta. Verifica o toca "¿Olvidaste tu contraseña?" abajo para recuperarla por correo o SMS.',
    });
  }

  db.prepare('UPDATE users SET failed_logins = 0, locked_until = NULL WHERE id = ?').run(user.id);
  const sessionToken = createSession(res, user.id, req);
  res.json({ user: sanitizeUser(user, { includePrivate: true }), sessionToken });
});

// ---------- ACCOUNT RECOVERY VIA 6-DIGIT CODE (ZERO IN-APP CODE EXPOSURE) ----------
app.post('/api/auth/recovery/request', async (req, res) => {
  try {
    const identifier = String(req.body.identifier || '').trim();
    const channel = req.body.channel === 'sms' ? 'sms' : 'email';

    if (!identifier) {
      return res.status(400).json({ error: 'Ingresa tu correo, @alias o número de teléfono.' });
    }

    const user = findUserByIdentifier(identifier);
    if (!user) {
      return res.status(404).json({ error: 'No encontramos un perfil con ese correo, @alias o número de teléfono.' });
    }

    if (channel === 'sms' && (!user.phone || normalizePhoneDigits(user.phone).length < 8)) {
      return res.status(400).json({ error: 'Esta cuenta no tiene un teléfono registrado. Elige recuperación por correo electrónico.' });
    }
    if (channel === 'email' && !user.email) {
      return res.status(400).json({ error: 'Esta cuenta no tiene un correo registrado.' });
    }

    // Rate limit: max 3 recovery requests per user in 15 minutes
    const recentCount = Number(
      db
        .prepare(
          `SELECT COUNT(*) AS c FROM password_recovery_codes
           WHERE user_id = ? AND created_at > datetime('now', '-15 minutes')`
        )
        .get(user.id)?.c || 0
    );
    if (recentCount >= 3) {
      return res.status(429).json({
        error: 'Has solicitado varios códigos seguidos. Espera unos minutos y revisa tu bandeja de entrada o carpeta de spam.',
      });
    }

    const code = generateVerificationCode();
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString().replace('T', ' ').slice(0, 19);
    const brandName = getAllSettings().brandName;

    // Invalidate previous active codes for this user
    db.prepare("UPDATE password_recovery_codes SET used_at = datetime('now') WHERE user_id = ? AND used_at IS NULL").run(user.id);
    const destination = channel === 'sms' ? user.phone : user.email;
    const inserted = db
      .prepare(
        `INSERT INTO password_recovery_codes (user_id, channel, destination, code_hash, expires_at, attempts)
         VALUES (?, ?, ?, ?, ?, 0)`
      )
      .run(user.id, channel, destination, codeHash, expiresAt);
    const codeRowId = Number(inserted.lastInsertRowid);

    let deliveryProvider = 'unconfigured';
    let delivered = false;
    let sentFrom = getAllSettings().mailFromAddress || 'notificaciones@lati2.app';

    if (channel === 'sms') {
      const smsRes = await sendRecoverySms({ toPhone: user.phone, code, brandName, alias: user.alias });
      deliveryProvider = smsRes.provider;
      delivered = Boolean(smsRes.delivered);
    } else {
      const mailRes = await sendPseudoEmail({
        to: user.email,
        subject: `🔐 Código de recuperación de tu perfil @${user.alias} en ${brandName}`,
        preheader: 'Usa este código confidencial para restablecer tu contraseña',
        sensitive: true,
        bodyHtml: `
          <h2 style="margin:0 0 12px;font-family:Georgia,serif;color:#9E1432;">Recuperación de tu cuenta ${brandName}</h2>
          <p>Hola <strong>${user.display_name}</strong> (@${user.alias}), recibimos una solicitud para restablecer la contraseña de tu perfil.</p>
          <p>Ingresa este código confidencial de 6 dígitos en la app (válido por 15 minutos):</p>
          <div style="margin:20px 0;padding:16px;text-align:center;background:#FDF8F6;border:1px dashed #E11D48;border-radius:12px;font-size:28px;font-weight:700;letter-spacing:0.25em;color:#9E1432;">
            ${code}
          </div>
          <p style="font-size:12px;color:#66585D;">Por tu seguridad, este código nunca se muestra dentro de la aplicación. Si no solicitaste este cambio, ignora este correo y tu cuenta seguirá intacta.</p>
        `,
        textBody: `Hola @${user.alias}, tu código confidencial de recuperación en ${brandName} es: ${code} (válido por 15 minutos). Si no lo solicitaste, ignora este mensaje.`,
      });
      deliveryProvider = mailRes.provider;
      delivered = Boolean(mailRes.delivered);
      sentFrom = mailRes.from || sentFrom;
    }

    // CRITICAL SECURITY RULE: NEVER expose recovery codes in the app or allow unverified fallback!
    if (!delivered) {
      db.prepare("UPDATE password_recovery_codes SET used_at = datetime('now') WHERE id = ?").run(codeRowId);
      return res.status(503).json({
        error:
          channel === 'sms'
            ? 'El envío de SMS no está activado aún. Por seguridad, el código nunca se muestra en la app; usa recuperación por correo electrónico.'
            : 'No pudimos enviar el correo de recuperación en este momento porque el servidor de correo saliente (SMTP/Resend/Brevo) aún no está activado. Por seguridad, el código nunca se muestra dentro de la app.',
      });
    }

    res.json({
      ok: true,
      channel,
      alias: user.alias,
      maskedTarget: channel === 'sms' ? maskPhone(user.phone) : maskEmail(user.email),
      sentFrom,
      provider: deliveryProvider,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo procesar la solicitud de recuperación.' });
  }
});

app.post('/api/auth/recovery/reset', async (req, res) => {
  try {
    const identifier = String(req.body.identifier || '').trim();
    const code = String(req.body.code || '').replace(/\D/g, '').trim();
    const newPassword = String(req.body.newPassword || '');
    const keepPassword = Boolean(req.body.keepPassword);
    const ip = getClientIp(req);

    if (!identifier || code.length !== 6) {
      return res.status(400).json({ error: 'Ingresa el código de 6 dígitos que llegó a tu correo.' });
    }
    if (!keepPassword && newPassword.length < 6) {
      return res.status(400).json({ error: 'Crea una nueva contraseña de al menos 6 caracteres.' });
    }

    const user = findUserByIdentifier(identifier);
    if (!user) {
      return res.status(404).json({ error: 'Perfil no encontrado.' });
    }

    const latest = db
      .prepare(
        `SELECT * FROM password_recovery_codes
         WHERE user_id = ? AND used_at IS NULL AND expires_at > datetime('now')
         ORDER BY id DESC LIMIT 1`
      )
      .get(user.id);

    if (!latest) {
      return res.status(400).json({ error: 'El código expiró o ya fue usado. Solicita un código nuevo a tu correo.' });
    }

    const suppliedHash = crypto.createHash('sha256').update(code).digest('hex');
    const validBuf =
      suppliedHash.length === latest.code_hash.length &&
      crypto.timingSafeEqual(Buffer.from(suppliedHash), Buffer.from(latest.code_hash));

    if (!validBuf) {
      const nextAttempts = Number(latest.attempts || 0) + 1;
      if (nextAttempts >= 5) {
        db.prepare("UPDATE password_recovery_codes SET attempts = ?, used_at = datetime('now') WHERE id = ?").run(
          nextAttempts,
          latest.id
        );
        await logSecurityEvent({
          severity: 'HIGH',
          eventType: 'RECOVERY_BRUTE_FORCE',
          ipAddress: ip,
          reqPath: '/api/auth/recovery/reset',
          detail: `5 intentos fallidos de código de recuperación para @${user.alias} desde IP ${ip}.`,
          autoAction: 'Código de recuperación revocado automáticamente',
          notifyAdmin: true,
        });
        return res.status(429).json({
          error: 'Demasiados intentos incorrectos. Por seguridad, este código fue anulado. Solicita uno nuevo a tu correo.',
        });
      }
      db.prepare('UPDATE password_recovery_codes SET attempts = ? WHERE id = ?').run(nextAttempts, latest.id);
      return res.status(400).json({
        error: `Código incorrecto (${5 - nextAttempts} intento${5 - nextAttempts === 1 ? '' : 's'} restante${5 - nextAttempts === 1 ? '' : 's'}). Revisa tu correo.`,
      });
    }

    db.prepare("UPDATE password_recovery_codes SET used_at = datetime('now') WHERE id = ?").run(latest.id);

    if (!keepPassword) {
      const nextHash = hashPassword(newPassword);
      db.prepare('UPDATE users SET password_hash = ?, failed_logins = 0, locked_until = NULL, verified = 1 WHERE id = ?').run(
        nextHash,
        user.id
      );
      // Invalidate all previous active sessions so only the owner stays signed in
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
    } else {
      db.prepare('UPDATE users SET failed_logins = 0, locked_until = NULL, verified = 1 WHERE id = ?').run(user.id);
    }

    const refreshed = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    const sessionToken = createSession(res, refreshed.id, req);

    await sendPseudoEmail({
      to: refreshed.email,
      subject: `✅ Contraseña actualizada en ${getAllSettings().brandName} (@${refreshed.alias})`,
      preheader: 'Tu cuenta fue desbloqueada y tu acceso restablecido con éxito',
      bodyHtml: `
        <h2 style="margin:0 0 12px;font-family:Georgia,serif;color:#9E1432;">¡Bienvenido de vuelta, @${refreshed.alias}!</h2>
        <p>Confirmamos que el acceso a tu perfil fue restablecido mediante código confidencial verificado por ${latest.channel === 'sms' ? 'SMS' : 'correo electrónico'}.</p>
        <p style="font-size:12px;color:#66585D;">Por seguridad, cerramos todas las sesiones anteriores en otros dispositivos.</p>
      `,
      textBody: `Tu acceso a @${refreshed.alias} en ${getAllSettings().brandName} fue restablecido con éxito.`,
    });

    res.json({
      ok: true,
      user: sanitizeUser(refreshed, { includePrivate: true }),
      sessionToken,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo completar la recuperación.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const token = req.cookies?.latido_session || req.headers['x-session-token'];
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.clearCookie('latido_session');
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: req.user ? sanitizeUser(req.user, { includePrivate: true }) : null });
});

app.post('/api/account/password', requireAuth, (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (!currentPassword) {
      return res.status(400).json({ error: 'Ingresa tu contraseña actual.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres.' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'La nueva contraseña debe ser diferente a la actual.' });
    }
    const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (!freshUser || !verifyPassword(currentPassword, freshUser.password_hash)) {
      return res.status(401).json({ error: 'La contraseña actual no es correcta.' });
    }
    db.prepare('UPDATE users SET password_hash = ?, failed_logins = 0, locked_until = NULL WHERE id = ?').run(
      hashPassword(newPassword),
      req.user.id
    );
    res.json({ ok: true, message: 'Contraseña actualizada correctamente.' });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo cambiar la contraseña.' });
  }
});

app.delete('/api/account', requireAuth, (req, res) => {
  try {
    const password = String(req.body?.password || '');
    const confirmWord = String(req.body?.confirmWord || '').trim().toUpperCase();
    if (!password) {
      return res.status(400).json({ error: 'Ingresa tu contraseña actual para confirmar la eliminación.' });
    }
    if (confirmWord !== 'ELIMINAR') {
      return res.status(400).json({ error: 'Escribe la palabra ELIMINAR para confirmar el borrado permanente.' });
    }
    const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (!freshUser || !verifyPassword(password, freshUser.password_hash)) {
      return res.status(401).json({ error: 'Contraseña incorrecta. No se eliminó tu cuenta.' });
    }
    if (freshUser.is_admin) {
      return res.status(403).json({ error: 'La cuenta de administración principal no puede eliminarse desde la app.' });
    }
    const uid = freshUser.id;
    const alias = freshUser.alias;
    const cleanupTables = [
      ['DELETE FROM sessions WHERE user_id = ?', [uid]],
      ['DELETE FROM password_recovery_codes WHERE user_id = ?', [uid]],
      ['DELETE FROM notifications WHERE user_id = ?', [uid]],
      ['DELETE FROM user_gift_inventory WHERE user_id = ?', [uid]],
      ['DELETE FROM photo_likes WHERE user_id = ? OR owner_user_id = ?', [uid, uid]],
      ['DELETE FROM photo_comments WHERE author_user_id = ? OR owner_user_id = ?', [uid, uid]],
      ['DELETE FROM gallery_photo_uploads WHERE user_id = ?', [uid]],
      ['DELETE FROM follows WHERE follower_id = ? OR following_id = ?', [uid, uid]],
      ['DELETE FROM user_blocks WHERE blocker_id = ? OR blocked_id = ?', [uid, uid]],
      ['DELETE FROM dm_messages WHERE sender_id = ? OR recipient_id = ?', [uid, uid]],
      ['DELETE FROM dm_threads WHERE user1_id = ? OR user2_id = ?', [uid, uid]],
      ['DELETE FROM dm_group_message_reveals WHERE user_id = ? OR message_id IN (SELECT id FROM dm_group_messages WHERE sender_id = ? OR group_id IN (SELECT id FROM dm_groups WHERE creator_id = ?))', [uid, uid, uid]],
      ['DELETE FROM dm_group_messages WHERE sender_id = ? OR group_id IN (SELECT id FROM dm_groups WHERE creator_id = ?)', [uid, uid]],
      ['DELETE FROM dm_group_members WHERE user_id = ? OR group_id IN (SELECT id FROM dm_groups WHERE creator_id = ?)', [uid, uid]],
      ['DELETE FROM dm_groups WHERE creator_id = ?', [uid]],
      ['DELETE FROM users WHERE id = ?', [uid]],
    ];
    for (const [sql, params] of cleanupTables) {
      try {
        db.prepare(sql).run(...params);
      } catch {
        // Ignore if optional table absent
      }
    }
    res.clearCookie('latido_session');
    broadcast('profile_updated', { alias, deleted: true });
    res.json({ ok: true, message: 'Tu cuenta y todos tus datos han sido eliminados permanentemente.' });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo eliminar la cuenta.' });
  }
});

app.get('/api/account/activity', requireAuth, (req, res) => {
  try {
    const uid = req.user.id;
    const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
    const s = sanitizeUser(fresh || req.user, { includePrivate: true });

    const receivedGifts = db
      .prepare(
        `SELECT id, sender_alias, sender_name, gift_slug, gift_name, gift_emoji, message, is_anonymous, is_free_gift, created_at
         FROM gift_transactions
         WHERE recipient_user_id = ?
         ORDER BY id DESC
         LIMIT 30`
      )
      .all(uid)
      .map((g) => ({
        id: g.id,
        senderName: g.is_anonymous ? 'Admirador anónimo' : g.sender_name || 'Participante',
        senderAlias: g.is_anonymous ? '' : g.sender_alias || '',
        giftSlug: g.gift_slug,
        giftName: g.gift_name,
        giftEmoji: g.gift_emoji || '🎁',
        message: g.message || '',
        isAnonymous: Boolean(g.is_anonymous),
        isFreeGift: Boolean(g.is_free_gift),
        createdAt: g.created_at,
      }));

    const orders = db
      .prepare(
        `SELECT p.id, p.order_code, p.order_type, p.package_slug, p.gift_slug, p.quantity,
                p.amount_usd, p.amount_bs, p.method, p.network, p.reference_code, p.status,
                p.created_at, p.verified_at, u.alias AS recipient_alias
         FROM payments p
         LEFT JOIN users u ON u.id = p.recipient_user_id
         WHERE p.user_id = ?
         ORDER BY p.id DESC
         LIMIT 25`
      )
      .all(uid)
      .map((o) => ({
        id: o.id,
        orderCode: o.order_code,
        orderType: o.order_type,
        packageSlug: o.package_slug || '',
        giftSlug: o.gift_slug || '',
        quantity: Number(o.quantity || 1),
        amountUsd: Number(o.amount_usd || 0),
        amountBs: Number(o.amount_bs || 0),
        method: o.method,
        network: o.network || '',
        referenceCode: o.reference_code || '',
        recipientAlias: o.recipient_alias || '',
        status: o.status,
        createdAt: o.created_at,
        verifiedAt: o.verified_at || null,
      }));

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      summary: {
        giftsReceived: s.giftsReceived,
        giftsSent: s.giftsSent,
        followersCount: s.followersCount,
        giftCredits: s.giftCredits,
        progressPct: s.progressPct,
        remainingToRank: s.remainingToRank,
        isRanked: s.isRanked,
        rankPosition: s.rankPosition,
      },
      receivedGifts,
      orders,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo cargar la actividad de tu cuenta.' });
  }
});

// ---------- USER BLOCKING (PREVENT BLOCKED USERS FROM VIEWING PROFILE OR INTERACTING) ----------
app.get('/api/blocks', requireAuth, (req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT b.created_at AS blocked_at, u.id, u.alias, u.display_name, u.avatar_url, u.city
         FROM user_blocks b
         JOIN users u ON u.id = b.blocked_id
         WHERE b.blocker_id = ?
         ORDER BY b.created_at DESC`
      )
      .all(req.user.id);

    const mapped = rows.map((r) => ({
      alias: r.alias,
      displayName: r.display_name,
      avatarUrl: r.avatar_url || '/assets/brand/app-icon.jpg',
      city: r.city || '',
      blockedAt: r.blocked_at,
    }));
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      count: mapped.length,
      items: mapped,
      blocked: mapped,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo cargar tu lista de bloqueados.' });
  }
});

app.post('/api/blocks/:alias', requireAuth, (req, res) => {
  try {
    const alias = normalizeAlias(req.params.alias);
    const target = db.prepare('SELECT * FROM users WHERE alias = ?').get(alias);
    if (!target) return res.status(404).json({ error: 'Usuario no encontrado.' });
    if (target.id === req.user.id) {
      return res.status(400).json({ error: 'No puedes bloquearte a ti mismo.' });
    }

    db.prepare('INSERT OR IGNORE INTO user_blocks (blocker_id, blocked_id) VALUES (?, ?)').run(req.user.id, target.id);

    // Cleanly sever mutual follow relationships so blocked user no longer follows or appears connected
    const del1 = db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(req.user.id, target.id);
    if (del1.changes > 0) {
      db.prepare('UPDATE users SET followers_count = MAX(0, followers_count - 1) WHERE id = ?').run(target.id);
    }
    const del2 = db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(target.id, req.user.id);
    if (del2.changes > 0) {
      db.prepare('UPDATE users SET followers_count = MAX(0, followers_count - 1) WHERE id = ?').run(req.user.id);
    }

    const blockedCount = db.prepare('SELECT COUNT(*) AS c FROM user_blocks WHERE blocker_id = ?').get(req.user.id).c;
    res.json({
      ok: true,
      blocked: true,
      alias: target.alias,
      displayName: target.display_name,
      blockedCount,
      message: `Bloqueaste a @${target.alias}. Ya no podrá ver tu perfil, fotos ni interactuar contigo.`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo bloquear a este usuario.' });
  }
});

app.delete('/api/blocks/:alias', requireAuth, (req, res) => {
  try {
    const alias = normalizeAlias(req.params.alias);
    const target = db.prepare('SELECT * FROM users WHERE alias = ?').get(alias);
    if (!target) return res.status(404).json({ error: 'Usuario no encontrado.' });

    db.prepare('DELETE FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?').run(req.user.id, target.id);
    const blockedCount = db.prepare('SELECT COUNT(*) AS c FROM user_blocks WHERE blocker_id = ?').get(req.user.id).c;
    res.json({
      ok: true,
      blocked: false,
      alias: target.alias,
      blockedCount,
      message: `Desbloqueaste a @${target.alias}.`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo desbloquear a este usuario.' });
  }
});

// ---------- PRIVATE DM CHAT (INSTAGRAM-STYLE PERMISSION REQUESTS + AI SEXUALIZED MEDIA SHIELD) ----------
function getThreadUserState(t, userId) {
  const isUser1 = Number(t.user1_id) === Number(userId);
  return {
    isUser1,
    archived: Boolean(isUser1 ? t.user1_archived : t.user2_archived),
    deletedAt: (isUser1 ? t.user1_deleted_at : t.user2_deleted_at) || null,
    clearedBeforeId: Number((isUser1 ? t.user1_cleared_before_id : t.user2_cleared_before_id) || 0),
  };
}

function getDmUnreadSummary(userId) {
  if (!userId) return { unreadCount: 0, pendingRequestsCount: 0 };
  const blockedIds = getBlockedUserIds(userId);
  const threads = db
    .prepare(
      `SELECT id, user1_id, user2_id, recipient_id, status,
              user1_archived, user2_archived, user1_deleted_at, user2_deleted_at,
              user1_cleared_before_id, user2_cleared_before_id
       FROM dm_threads
       WHERE (user1_id = ? OR user2_id = ?) AND status != 'declined'`
    )
    .all(userId, userId);

  let pendingRequestsCount = 0;
  let unreadMessages = 0;
  for (const t of threads) {
    const otherId = Number(t.user1_id) === Number(userId) ? Number(t.user2_id) : Number(t.user1_id);
    if (blockedIds.has(otherId)) continue;
    const uState = getThreadUserState(t, userId);
    if (uState.deletedAt) continue;
    if (t.status === 'pending' && Number(t.recipient_id) === Number(userId)) {
      pendingRequestsCount += 1;
    }
    if (!uState.archived) {
      const c = Number(
        db
          .prepare('SELECT COUNT(*) AS c FROM dm_messages WHERE thread_id = ? AND recipient_id = ? AND is_read = 0 AND id > ?')
          .get(t.id, userId, uState.clearedBeforeId)?.c || 0
      );
      unreadMessages += c;
    }
  }

  const groupInvitesCount = Number(
    db.prepare("SELECT COUNT(*) AS c FROM dm_group_members WHERE user_id = ? AND status = 'invited'").get(userId)?.c || 0
  );
  const totalPending = pendingRequestsCount + groupInvitesCount;
  return {
    unreadCount: Math.max(unreadMessages, totalPending),
    unreadMessages,
    pendingRequestsCount: totalPending,
  };
}

function getUnreadNotificationCount(userId) {
  if (!userId) return 0;
  return Number(
    db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0').get(userId)?.c || 0
  );
}

function clearDmNotificationsForPeer(userId, peerAlias) {
  if (!userId || !peerAlias) return getUnreadNotificationCount(userId);
  db.prepare(
    `DELETE FROM notifications
     WHERE user_id = ?
       AND type IN ('dm_message', 'dm_request', 'dm_accepted')
       AND lower(actor_alias) = lower(?)`
  ).run(userId, String(peerAlias).trim());
  return getUnreadNotificationCount(userId);
}

function clearGroupInviteNotifications(userId, groupName = '') {
  if (!userId) return getUnreadNotificationCount(userId);
  if (groupName) {
    db.prepare(
      `DELETE FROM notifications
       WHERE user_id = ?
         AND type IN ('dm_group_invite', 'dm_group_message')
         AND title LIKE ?`
    ).run(userId, `%${groupName}%`);
  } else {
    db.prepare(
      `DELETE FROM notifications
       WHERE user_id = ? AND type IN ('dm_group_invite', 'dm_group_message')`
    ).run(userId);
  }
  return getUnreadNotificationCount(userId);
}

function upsertDmNotification({ userId, type, actorAlias, actorName, title, body }) {
  if (!userId) return null;
  // Collapse previous DM notifications from the same sender so the bell never stacks 10 duplicate cards
  if (actorAlias && (type === 'dm_message' || type === 'dm_request')) {
    db.prepare(
      `DELETE FROM notifications
       WHERE user_id = ?
         AND type IN ('dm_message', 'dm_request')
         AND lower(actor_alias) = lower(?)`
    ).run(userId, String(actorAlias).trim());
  }
  return createUserNotification({ userId, type, actorAlias, actorName, title, body });
}

function pruneReadDmNotifications(userId) {
  if (!userId) return;
  try {
    // 1. Delete any dm_message notifications whose sender currently has 0 unread messages to this user
    const dmNotifs = db
      .prepare(
        `SELECT DISTINCT lower(actor_alias) AS alias
         FROM notifications
         WHERE user_id = ? AND type = 'dm_message' AND actor_alias != ''`
      )
      .all(userId);
    for (const row of dmNotifs) {
      const sender = db.prepare('SELECT id FROM users WHERE lower(alias) = ?').get(row.alias);
      if (!sender) {
        db.prepare("DELETE FROM notifications WHERE user_id = ? AND type = 'dm_message' AND lower(actor_alias) = ?").run(
          userId,
          row.alias
        );
        continue;
      }
      const unreadFromSender = Number(
        db
          .prepare('SELECT COUNT(*) AS c FROM dm_messages WHERE recipient_id = ? AND sender_id = ? AND is_read = 0')
          .get(userId, sender.id)?.c || 0
      );
      if (unreadFromSender === 0) {
        db.prepare("DELETE FROM notifications WHERE user_id = ? AND type = 'dm_message' AND lower(actor_alias) = ?").run(
          userId,
          row.alias
        );
      } else {
        // Keep only the single most recent unread dm_message notification per sender (collapse historical spam)
        const latest = db
          .prepare(
            "SELECT id FROM notifications WHERE user_id = ? AND type = 'dm_message' AND lower(actor_alias) = ? ORDER BY id DESC LIMIT 1"
          )
          .get(userId, row.alias);
        if (latest) {
          db.prepare(
            "DELETE FROM notifications WHERE user_id = ? AND type = 'dm_message' AND lower(actor_alias) = ? AND id != ?"
          ).run(userId, row.alias, latest.id);
        }
      }
    }

    // 2. Delete stale dm_request notifications where the thread is no longer pending incoming
    const reqNotifs = db
      .prepare(
        `SELECT DISTINCT lower(actor_alias) AS alias
         FROM notifications
         WHERE user_id = ? AND type = 'dm_request' AND actor_alias != ''`
      )
      .all(userId);
    for (const row of reqNotifs) {
      const sender = db.prepare('SELECT id FROM users WHERE lower(alias) = ?').get(row.alias);
      const stillPending = sender
        ? db
            .prepare(
              "SELECT id FROM dm_threads WHERE recipient_id = ? AND initiator_id = ? AND status = 'pending' LIMIT 1"
            )
            .get(userId, sender.id)
        : null;
      if (!stillPending) {
        db.prepare("DELETE FROM notifications WHERE user_id = ? AND type = 'dm_request' AND lower(actor_alias) = ?").run(
          userId,
          row.alias
        );
      }
    }
  } catch { /* ok */ }
}

function resolveUploadDiskPath(mediaUrl) {
  if (!mediaUrl || !String(mediaUrl).startsWith('/assets/uploads/')) return '';
  const filename = path.basename(String(mediaUrl).split('?')[0]);
  if (!filename || filename.includes('..')) return '';
  const primary = path.join(config.UPLOADS_DIR, filename);
  if (fs.existsSync(primary)) return primary;
  const legacy = path.join(PUBLIC_DIR, 'assets', 'uploads', filename);
  if (fs.existsSync(legacy)) return legacy;
  return '';
}

function serializeDmMessage(m, viewerId) {
  const isMine = Number(m.sender_id) === Number(viewerId);
  const viewOnce = Boolean(m.view_once);
  const viewedOnce = Boolean(m.viewed_once_at);
  const fileExists = Boolean(m.media_url && uploadUrlExists(m.media_url));
  const hasMedia = viewOnce ? fileExists || viewedOnce : fileExists;
  const isSensitive = Boolean(m.is_sensitive);
  const recipientRevealed = Boolean(m.recipient_revealed);
  return {
    id: m.id,
    threadId: m.thread_id,
    senderId: m.sender_id,
    recipientId: m.recipient_id,
    isMine,
    body: m.body || '',
    // NEVER leak raw mediaUrl for View-Once messages — must be consumed via /open-once!
    mediaUrl: viewOnce ? '' : fileExists ? m.media_url : '',
    mediaType: hasMedia ? m.media_type || 'image' : '',
    mediaMime: hasMedia ? m.media_mime || '' : '',
    audioDuration: Number(m.audio_duration || 0),
    viewOnce,
    viewedOnce,
    canOpenOnce: Boolean(viewOnce && !viewedOnce && !isMine && fileExists),
    isSensitive,
    sensitivityReason: m.sensitivity_reason || '',
    sensitivitySource: m.sensitivity_source || '',
    recipientRevealed,
    shouldBlurForViewer: Boolean(!viewOnce && fileExists && isSensitive && !isMine && !recipientRevealed),
    isRead: Boolean(m.is_read),
    createdAt: m.created_at,
  };
}

function serializeDmThread(t, viewerId) {
  const otherId = Number(t.user1_id) === Number(viewerId) ? Number(t.user2_id) : Number(t.user1_id);
  const otherRow = db.prepare('SELECT id, alias, display_name, avatar_url, city, is_ranked FROM users WHERE id = ?').get(otherId);
  if (!otherRow) return null;
  const uState = getThreadUserState(t, viewerId);
  const safeAvatar =
    otherRow.avatar_url && uploadUrlExists(otherRow.avatar_url)
      ? otherRow.avatar_url
      : '/assets/brand/app-icon.jpg';
  const unreadCount = Number(
    db
      .prepare('SELECT COUNT(*) AS c FROM dm_messages WHERE thread_id = ? AND recipient_id = ? AND is_read = 0 AND id > ?')
      .get(t.id, viewerId, uState.clearedBeforeId)?.c || 0
  );
  const msgCount = Number(
    db
      .prepare('SELECT COUNT(*) AS c FROM dm_messages WHERE thread_id = ? AND id > ?')
      .get(t.id, uState.clearedBeforeId)?.c || 0
  );
  const isInitiator = Number(t.initiator_id) === Number(viewerId);
  const isPendingIncoming = t.status === 'pending' && Number(t.recipient_id) === Number(viewerId);
  const isPendingOutgoing = t.status === 'pending' && isInitiator;
  return {
    id: t.id,
    status: t.status,
    isInitiator,
    isPendingIncoming,
    isPendingOutgoing,
    isArchived: uState.archived,
    canSendMessages: t.status === 'accepted' || (isPendingOutgoing && msgCount === 0),
    canSendMedia: t.status === 'accepted',
    unreadCount,
    messageCount: msgCount,
    lastMessagePreview: msgCount > 0 || t.status === 'pending' ? t.last_message_preview || '' : '',
    lastMessageAt: t.last_message_at || t.created_at,
    acceptedAt: t.accepted_at || null,
    otherUser: {
      id: otherRow.id,
      alias: otherRow.alias,
      displayName: otherRow.display_name,
      avatarUrl: safeAvatar,
      city: otherRow.city || '',
      isRanked: Boolean(otherRow.is_ranked),
    },
  };
}

app.patch('/api/account/dm-shield', requireAuth, (req, res) => {
  try {
    const mode = req.body?.mode === 'strict' ? 'strict' : 'auto';
    db.prepare('UPDATE users SET dm_media_shield = ? WHERE id = ?').run(mode, req.user.id);
    const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    res.json({
      ok: true,
      mode,
      user: sanitizeUser(fresh, { includePrivate: true }),
      message:
        mode === 'strict'
          ? 'Escudo estricto activado: siempre te preguntaremos antes de mostrar fotos o videos recibidos.'
          : 'Escudo IA inteligente activado: protege fotos/videos sexualizados y muestra el contenido normal directo.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo actualizar el escudo de chat.' });
  }
});

app.get('/api/chat/search', requireAuth, (req, res) => {
  try {
    const q = String(req.query.q || '').trim().replace(/^@/, '').toLowerCase();
    const blockedIds = getBlockedUserIds(req.user.id);
    const rows = q
      ? db
          .prepare(
            `SELECT id, alias, display_name, avatar_url, city, is_ranked
             FROM users
             WHERE id != ? AND (LOWER(alias) LIKE ? OR LOWER(display_name) LIKE ? OR LOWER(city) LIKE ?)
             ORDER BY is_ranked DESC, followers_count DESC
             LIMIT 16`
          )
          .all(req.user.id, `%${q}%`, `%${q}%`, `%${q}%`)
      : db
          .prepare(
            `SELECT id, alias, display_name, avatar_url, city, is_ranked
             FROM users
             WHERE id != ?
             ORDER BY is_ranked DESC, followers_count DESC
             LIMIT 12`
          )
          .all(req.user.id);

    const items = rows
      .filter((u) => !blockedIds.has(Number(u.id)))
      .slice(0, 10)
      .map((u) => ({
        id: u.id,
        alias: u.alias,
        displayName: u.display_name,
        avatarUrl: u.avatar_url && uploadUrlExists(u.avatar_url) ? u.avatar_url : '/assets/brand/app-icon.jpg',
        city: u.city || '',
        isRanked: Boolean(u.is_ranked),
      }));

    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, items });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Error buscando usuarios.' });
  }
});

app.get('/api/chat/threads', requireAuth, (req, res) => {
  try {
    const blockedIds = getBlockedUserIds(req.user.id);
    const rows = db
      .prepare(
        `SELECT * FROM dm_threads
         WHERE (user1_id = ? OR user2_id = ?) AND status != 'declined'
         ORDER BY datetime(last_message_at) DESC, id DESC`
      )
      .all(req.user.id, req.user.id);

    const active = [];
    const requests = [];
    const archived = [];
    for (const row of rows) {
      const otherId = Number(row.user1_id) === Number(req.user.id) ? Number(row.user2_id) : Number(row.user1_id);
      if (blockedIds.has(otherId)) continue;
      const uState = getThreadUserState(row, req.user.id);
      if (uState.deletedAt) continue;
      const serialized = serializeDmThread(row, req.user.id);
      if (!serialized) continue;
      if (uState.archived) {
        archived.push(serialized);
      } else if (serialized.isPendingIncoming) {
        requests.push(serialized);
      } else {
        active.push(serialized);
      }
    }

    const summary = getDmUnreadSummary(req.user.id);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      active,
      requests,
      archived,
      totalUnread: summary.unreadCount,
      pendingRequestsCount: summary.pendingRequestsCount,
      myMediaShieldMode: req.user.dm_media_shield === 'strict' ? 'strict' : 'auto',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudieron cargar tus mensajes.' });
  }
});

app.post('/api/chat/start', requireAuth, (req, res) => {
  try {
    const recipientAlias = normalizeAlias(req.body?.recipientAlias);
    const initialMessage = String(req.body?.initialMessage || '').trim().slice(0, 1200);
    if (!recipientAlias) {
      return res.status(400).json({ error: 'Indica el @alias de la persona con quien deseas chatear.' });
    }
    const target = db.prepare('SELECT * FROM users WHERE alias = ?').get(recipientAlias);
    if (!target) return res.status(404).json({ error: 'Usuario no encontrado.' });
    if (Number(target.id) === Number(req.user.id)) {
      return res.status(400).json({ error: 'No puedes abrir un chat privado contigo mismo.' });
    }
    if (isBlockedBetween(req.user.id, target.id)) {
      return res.status(403).json({
        blocked: true,
        error: 'No puedes enviar mensajes a este perfil debido a un bloqueo activo.',
      });
    }

    const u1 = Math.min(Number(req.user.id), Number(target.id));
    const u2 = Math.max(Number(req.user.id), Number(target.id));
    let thread = db.prepare('SELECT * FROM dm_threads WHERE user1_id = ? AND user2_id = ?').get(u1, u2);
    let createdRequest = false;

    if (!thread) {
      const preview = initialMessage ? initialMessage.slice(0, 120) : 'Solicitud de permiso de chat';
      const info = db
        .prepare(
          `INSERT INTO dm_threads (user1_id, user2_id, initiator_id, recipient_id, status, last_message_preview, last_message_at)
           VALUES (?, ?, ?, ?, 'pending', ?, datetime('now'))`
        )
        .run(u1, u2, req.user.id, target.id, preview);
      thread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(info.lastInsertRowid);
      createdRequest = true;
    } else if (thread.status === 'declined') {
      const preview = initialMessage ? initialMessage.slice(0, 120) : 'Solicitud de permiso de chat';
      db.prepare(
        `UPDATE dm_threads
         SET initiator_id = ?, recipient_id = ?, status = 'pending', accepted_at = NULL,
             user1_deleted_at = NULL, user2_deleted_at = NULL,
             last_message_preview = ?, last_message_at = datetime('now')
         WHERE id = ?`
      ).run(req.user.id, target.id, preview, thread.id);
      thread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(thread.id);
      createdRequest = true;
    } else {
      // Resurrect for current user if they previously deleted it
      const myDelCol = Number(thread.user1_id) === Number(req.user.id) ? 'user1_deleted_at' : 'user2_deleted_at';
      db.prepare(`UPDATE dm_threads SET ${myDelCol} = NULL WHERE id = ?`).run(thread.id);
      thread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(thread.id);
    }

    let createdMessage = null;
    if (initialMessage) {
      const existingMsgCount = Number(
        db.prepare('SELECT COUNT(*) AS c FROM dm_messages WHERE thread_id = ?').get(thread.id)?.c || 0
      );
      if (thread.status === 'accepted' || (thread.status === 'pending' && Number(thread.initiator_id) === Number(req.user.id) && existingMsgCount === 0)) {
        const msgInfo = db
          .prepare(
            `INSERT INTO dm_messages (thread_id, sender_id, recipient_id, body, is_read)
             VALUES (?, ?, ?, ?, 0)`
          )
          .run(thread.id, req.user.id, target.id, initialMessage);
        db.prepare(
          `UPDATE dm_threads
           SET last_message_preview = ?, last_message_at = datetime('now'),
               user1_deleted_at = NULL, user2_deleted_at = NULL
           WHERE id = ?`
        ).run(initialMessage.slice(0, 120), thread.id);
        const msgRow = db.prepare('SELECT * FROM dm_messages WHERE id = ?').get(msgInfo.lastInsertRowid);
        createdMessage = serializeDmMessage(msgRow, req.user.id);
        thread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(thread.id);
      }
    }

    if (createdRequest || createdMessage) {
      const targetSummary = getDmUnreadSummary(target.id);
      if (thread.status === 'pending' && Number(thread.recipient_id) === Number(target.id)) {
        upsertDmNotification({
          userId: target.id,
          type: 'dm_request',
          actorAlias: req.user.alias,
          actorName: req.user.display_name,
          title: `💬 Solicitud de chat de @${req.user.alias}`,
          body: initialMessage
            ? `“${initialMessage.slice(0, 80)}” — Acepta o rechaza el permiso en Mensajes.`
            : `${req.user.display_name} quiere pedirte permiso para chatear contigo.`,
        });
      }
      broadcast('dm_event', {
        kind: thread.status === 'pending' ? 'request' : 'message',
        threadId: thread.id,
        senderId: req.user.id,
        targetUserId: target.id,
        senderAlias: req.user.alias,
        unreadDmCount: targetSummary.unreadCount,
        pendingDmRequestsCount: targetSummary.pendingRequestsCount,
      });
    }

    // If opening an existing accepted chat, mark incoming messages read & delete their bell notifications immediately
    let unreadNotifications = getUnreadNotificationCount(req.user.id);
    if (thread.status === 'accepted') {
      db.prepare('UPDATE dm_messages SET is_read = 1 WHERE thread_id = ? AND recipient_id = ? AND is_read = 0').run(
        thread.id,
        req.user.id
      );
      unreadNotifications = clearDmNotificationsForPeer(req.user.id, target.alias);
    }

    const uState = getThreadUserState(thread, req.user.id);
    const messages = db
      .prepare('SELECT * FROM dm_messages WHERE thread_id = ? AND id > ? ORDER BY id ASC LIMIT 120')
      .all(thread.id, uState.clearedBeforeId)
      .map((m) => serializeDmMessage(m, req.user.id));
    const mySummary = getDmUnreadSummary(req.user.id);

    res.status(createdRequest ? 201 : 200).json({
      ok: true,
      thread: serializeDmThread(thread, req.user.id),
      messages,
      createdMessage,
      totalUnread: mySummary.unreadCount,
      unreadNotifications,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo iniciar el chat.' });
  }
});

app.get('/api/chat/threads/:id/messages', requireAuth, (req, res) => {
  try {
    const threadId = Number(req.params.id);
    const thread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(threadId);
    if (!thread) return res.status(404).json({ error: 'Conversación no encontrada.' });
    if (Number(thread.user1_id) !== Number(req.user.id) && Number(thread.user2_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'No tienes acceso a esta conversación.' });
    }
    const otherId = Number(thread.user1_id) === Number(req.user.id) ? Number(thread.user2_id) : Number(thread.user1_id);
    if (isBlockedBetween(req.user.id, otherId)) {
      return res.status(403).json({ blocked: true, error: 'Este chat no está disponible debido a un bloqueo activo.' });
    }
    if (thread.status === 'declined') {
      return res.status(404).json({ error: 'Esta solicitud ya fue rechazada.' });
    }

    const otherRow = db.prepare('SELECT alias FROM users WHERE id = ?').get(otherId);
    // Mark incoming messages read & delete their bell notifications immediately so they don't linger!
    if (thread.status === 'accepted') {
      db.prepare('UPDATE dm_messages SET is_read = 1 WHERE thread_id = ? AND recipient_id = ? AND is_read = 0').run(
        thread.id,
        req.user.id
      );
      if (otherRow?.alias) clearDmNotificationsForPeer(req.user.id, otherRow.alias);
    }

    const uState = getThreadUserState(thread, req.user.id);
    const messages = db
      .prepare('SELECT * FROM dm_messages WHERE thread_id = ? AND id > ? ORDER BY id ASC LIMIT 200')
      .all(thread.id, uState.clearedBeforeId)
      .map((m) => serializeDmMessage(m, req.user.id));
    const summary = getDmUnreadSummary(req.user.id);
    const unreadNotifications = getUnreadNotificationCount(req.user.id);

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      thread: serializeDmThread(thread, req.user.id),
      messages,
      totalUnread: summary.unreadCount,
      pendingRequestsCount: summary.pendingRequestsCount,
      unreadNotifications,
      myMediaShieldMode: req.user.dm_media_shield === 'strict' ? 'strict' : 'auto',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudieron cargar los mensajes.' });
  }
});

app.post('/api/chat/threads/:id/archive', requireAuth, (req, res) => {
  try {
    const threadId = Number(req.params.id);
    const archived = req.body?.archived !== false;
    const thread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(threadId);
    if (!thread) return res.status(404).json({ error: 'Conversación no encontrada.' });
    if (Number(thread.user1_id) !== Number(req.user.id) && Number(thread.user2_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'No perteneces a esta conversación.' });
    }
    const isU1 = Number(thread.user1_id) === Number(req.user.id);
    const col = isU1 ? 'user1_archived' : 'user2_archived';
    const delCol = isU1 ? 'user1_deleted_at' : 'user2_deleted_at';
    db.prepare(`UPDATE dm_threads SET ${col} = ?, ${delCol} = NULL WHERE id = ?`).run(archived ? 1 : 0, thread.id);
    const updated = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(thread.id);
    const summary = getDmUnreadSummary(req.user.id);
    res.json({
      ok: true,
      archived,
      thread: serializeDmThread(updated, req.user.id),
      totalUnread: summary.unreadCount,
      message: archived ? 'Chat archivado.' : 'Chat movido de nuevo a tu bandeja.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo archivar el chat.' });
  }
});

app.delete('/api/chat/threads/:id', requireAuth, (req, res) => {
  try {
    const threadId = Number(req.params.id);
    const thread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(threadId);
    if (!thread) return res.status(404).json({ error: 'Conversación no encontrada.' });
    if (Number(thread.user1_id) !== Number(req.user.id) && Number(thread.user2_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'No perteneces a esta conversación.' });
    }
    const isU1 = Number(thread.user1_id) === Number(req.user.id);
    const otherId = isU1 ? Number(thread.user2_id) : Number(thread.user1_id);
    const otherRow = db.prepare('SELECT alias FROM users WHERE id = ?').get(otherId);
    const maxMsgId = Number(
      db.prepare('SELECT COALESCE(MAX(id), 0) AS m FROM dm_messages WHERE thread_id = ?').get(thread.id)?.m || 0
    );
    const delCol = isU1 ? 'user1_deleted_at' : 'user2_deleted_at';
    const clrCol = isU1 ? 'user1_cleared_before_id' : 'user2_cleared_before_id';
    const arcCol = isU1 ? 'user1_archived' : 'user2_archived';

    db.prepare(
      `UPDATE dm_threads SET ${delCol} = datetime('now'), ${clrCol} = ?, ${arcCol} = 0 WHERE id = ?`
    ).run(maxMsgId, thread.id);
    db.prepare('UPDATE dm_messages SET is_read = 1 WHERE thread_id = ? AND recipient_id = ? AND is_read = 0').run(
      thread.id,
      req.user.id
    );
    const unreadNotifications = otherRow?.alias
      ? clearDmNotificationsForPeer(req.user.id, otherRow.alias)
      : getUnreadNotificationCount(req.user.id);
    const summary = getDmUnreadSummary(req.user.id);

    res.json({
      ok: true,
      deletedThreadId: thread.id,
      totalUnread: summary.unreadCount,
      unreadNotifications,
      message: 'Chat eliminado de tu bandeja.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo eliminar el chat.' });
  }
});

app.post('/api/chat/threads/:id/respond', requireAuth, (req, res) => {
  try {
    const threadId = Number(req.params.id);
    const action = String(req.body?.action || '').trim().toLowerCase();
    if (!['accept', 'decline'].includes(action)) {
      return res.status(400).json({ error: 'Acción inválida. Usa accept o decline.' });
    }
    const thread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(threadId);
    if (!thread) return res.status(404).json({ error: 'Solicitud no encontrada.' });
    if (Number(thread.recipient_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Solo la persona que recibe la solicitud puede aceptar o rechazar el permiso.' });
    }
    if (thread.status !== 'pending') {
      return res.json({ ok: true, thread: serializeDmThread(thread, req.user.id) });
    }

    const initiatorRow = db.prepare('SELECT alias FROM users WHERE id = ?').get(thread.initiator_id);

    if (action === 'accept') {
      db.prepare(
        "UPDATE dm_threads SET status = 'accepted', accepted_at = datetime('now') WHERE id = ?"
      ).run(thread.id);
      db.prepare('UPDATE dm_messages SET is_read = 1 WHERE thread_id = ? AND recipient_id = ?').run(thread.id, req.user.id);
      const unreadNotifications = initiatorRow?.alias
        ? clearDmNotificationsForPeer(req.user.id, initiatorRow.alias)
        : getUnreadNotificationCount(req.user.id);
      const updated = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(thread.id);

      createUserNotification({
        userId: thread.initiator_id,
        type: 'dm_accepted',
        actorAlias: req.user.alias,
        actorName: req.user.display_name,
        title: `✅ @${req.user.alias} aceptó chatear contigo`,
        body: 'Ya tienen permiso mutuo para enviarse mensajes, fotos y videos en privado.',
      });

      const initSummary = getDmUnreadSummary(thread.initiator_id);
      broadcast('dm_event', {
        kind: 'accepted',
        threadId: thread.id,
        senderId: req.user.id,
        targetUserId: thread.initiator_id,
        senderAlias: req.user.alias,
        unreadDmCount: initSummary.unreadCount,
        pendingDmRequestsCount: initSummary.pendingRequestsCount,
      });

      const mySummary = getDmUnreadSummary(req.user.id);
      return res.json({
        ok: true,
        status: 'accepted',
        thread: serializeDmThread(updated, req.user.id),
        totalUnread: mySummary.unreadCount,
        pendingRequestsCount: mySummary.pendingRequestsCount,
        unreadNotifications,
        message: 'Permiso aceptado. ¡Ya pueden chatear libremente!',
      });
    }

    // Decline request cleanly
    db.prepare("UPDATE dm_threads SET status = 'declined', last_message_preview = '' WHERE id = ?").run(thread.id);
    db.prepare('DELETE FROM dm_messages WHERE thread_id = ?').run(thread.id);
    const unreadNotifications = initiatorRow?.alias
      ? clearDmNotificationsForPeer(req.user.id, initiatorRow.alias)
      : getUnreadNotificationCount(req.user.id);
    const mySummary = getDmUnreadSummary(req.user.id);
    broadcast('dm_event', {
      kind: 'declined',
      threadId: thread.id,
      senderId: req.user.id,
      targetUserId: thread.initiator_id,
    });
    res.json({
      ok: true,
      status: 'declined',
      totalUnread: mySummary.unreadCount,
      pendingRequestsCount: mySummary.pendingRequestsCount,
      unreadNotifications,
      message: 'Solicitud de chat rechazada.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo responder a la solicitud.' });
  }
});

app.post('/api/chat/threads/:id/messages', requireAuth, (req, res, next) => {
  uploadChatMedia.single('media')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message || 'Archivo multimedia no válido.' });
    next();
  });
}, async (req, res) => {
  try {
    const threadId = Number(req.params.id);
    const thread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(threadId);
    if (!thread) {
      if (req.file?.path) fs.rmSync(req.file.path, { force: true });
      return res.status(404).json({ error: 'Conversación no encontrada.' });
    }
    if (Number(thread.user1_id) !== Number(req.user.id) && Number(thread.user2_id) !== Number(req.user.id)) {
      if (req.file?.path) fs.rmSync(req.file.path, { force: true });
      return res.status(403).json({ error: 'No perteneces a este chat.' });
    }

    const otherId = Number(thread.user1_id) === Number(req.user.id) ? Number(thread.user2_id) : Number(thread.user1_id);
    const otherUser = db.prepare('SELECT * FROM users WHERE id = ?').get(otherId);
    if (!otherUser || isBlockedBetween(req.user.id, otherId)) {
      if (req.file?.path) fs.rmSync(req.file.path, { force: true });
      return res.status(403).json({ blocked: true, error: 'No puedes enviar mensajes a este perfil debido a un bloqueo activo.' });
    }

    const bodyText = String(req.body?.body || '').trim().slice(0, 1500);
    const hasFile = Boolean(req.file);

    if (!bodyText && !hasFile) {
      return res.status(400).json({ error: 'Escribe un mensaje o adjunta una foto o video.' });
    }

    // Strict Instagram-style permission gate!
    if (thread.status === 'declined') {
      if (req.file?.path) fs.rmSync(req.file.path, { force: true });
      return res.status(403).json({ error: 'Esta solicitud de chat fue rechazada.' });
    }
    if (thread.status === 'pending') {
      const existingCount = Number(
        db.prepare('SELECT COUNT(*) AS c FROM dm_messages WHERE thread_id = ?').get(thread.id)?.c || 0
      );
      if (Number(thread.recipient_id) === Number(req.user.id)) {
        if (req.file?.path) fs.rmSync(req.file.path, { force: true });
        return res.status(403).json({
          requiresPermission: true,
          error: 'Primero pulsa "Aceptar permiso" para responder a esta persona.',
        });
      }
      if (hasFile) {
        if (req.file?.path) fs.rmSync(req.file.path, { force: true });
        return res.status(403).json({
          requiresPermission: true,
          error: `Podrás enviar fotos o videos en cuanto @${otherUser.alias} acepte tu permiso de chat.`,
        });
      }
      if (existingCount >= 1) {
        return res.status(403).json({
          requiresPermission: true,
          error: `Ya enviaste tu mensaje de solicitud. Espera a que @${otherUser.alias} acepte tu permiso para seguir chateando.`,
        });
      }
    }

    let mediaUrl = '';
    let mediaType = '';
    let mediaMime = '';
    let audioDuration = 0;
    let isSensitive = 0;
    let sensitivityReason = '';
    let sensitivitySource = '';

    if (hasFile) {
      mediaUrl = `/assets/uploads/${req.file.filename}`;
      const isAudio = isChatAudioUpload(req.file);
      mediaMime = String(req.file.mimetype || '').toLowerCase().split(';')[0].trim();
      if (isAudio && (!mediaMime || mediaMime === 'video/webm' || mediaMime === 'application/octet-stream')) {
        const ext = path.extname(req.file.filename).toLowerCase();
        mediaMime = ext === '.m4a' || ext === '.mp4' ? 'audio/mp4' : ext === '.ogg' ? 'audio/ogg' : ext === '.mp3' ? 'audio/mpeg' : 'audio/webm';
      }
      mediaType = isAudio ? 'audio' : mediaMime.startsWith('video/') ? 'video' : 'image';
      if (isAudio) {
        audioDuration = Math.max(0, Math.min(600, Math.round(Number(req.body?.audioDuration || 0))));
      } else {
        const verdict = await analyzeChatMedia({
          filePath: req.file.path,
          mimeType: mediaMime,
          originalName: req.file.originalname || '',
          mediaType,
          caption: bodyText,
          previewFrameBase64: String(req.body?.previewFrame || ''),
          clientSkinRatio: Number(req.body?.skinRatio || 0),
          clientCenterSkinRatio: Number(req.body?.centerSkinRatio || 0),
          senderMarkedSensitive: req.body?.markSensitive === 'true' || req.body?.markSensitive === true,
          recipientShieldMode: otherUser.dm_media_shield === 'strict' ? 'strict' : 'auto',
        });

        isSensitive = verdict.isSensitive ? 1 : 0;
        sensitivityReason = verdict.reason || '';
        sensitivitySource = verdict.source || 'normal';
      }
    }

    const viewOnce =
      hasFile && (req.body?.viewOnce === 'true' || req.body?.viewOnce === true || req.body?.viewOnce === '1') ? 1 : 0;

    const info = db
      .prepare(
        `INSERT INTO dm_messages
          (thread_id, sender_id, recipient_id, body, media_url, media_type, media_mime, audio_duration, is_sensitive, sensitivity_reason, sensitivity_source, recipient_revealed, view_once, is_read)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0)`
      )
      .run(
        thread.id,
        req.user.id,
        otherId,
        bodyText,
        mediaUrl,
        mediaType,
        mediaMime,
        audioDuration,
        isSensitive,
        sensitivityReason,
        sensitivitySource,
        viewOnce
      );

    const previewText = hasFile
      ? viewOnce
        ? isSensitive
          ? '🛡️ ① Contenido protegido (1 vez)'
          : mediaType === 'audio'
          ? '① Nota de voz (1 vez)'
          : mediaType === 'video'
          ? '① Video (ver 1 vez)'
          : '① Foto (ver 1 vez)'
        : isSensitive
        ? mediaType === 'video'
          ? '🛡️ Video protegido'
          : '🛡️ Foto protegida'
        : mediaType === 'audio'
        ? `🎤 Nota de voz${audioDuration > 0 ? ` (${Math.floor(audioDuration / 60)}:${String(audioDuration % 60).padStart(2, '0')})` : ''}`
        : mediaType === 'video'
        ? '🎥 Video'
        : '📷 Foto'
      : bodyText.slice(0, 120);

    const senderArcCol = Number(thread.user1_id) === Number(req.user.id) ? 'user1_archived' : 'user2_archived';
    db.prepare(
      `UPDATE dm_threads
       SET last_message_preview = ?, last_message_at = datetime('now'),
           user1_deleted_at = NULL, user2_deleted_at = NULL, ${senderArcCol} = 0
       WHERE id = ?`
    ).run(previewText, thread.id);

    const msgRow = db.prepare('SELECT * FROM dm_messages WHERE id = ?').get(info.lastInsertRowid);
    const updatedThread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(thread.id);
    const otherSummary = getDmUnreadSummary(otherId);

    upsertDmNotification({
      userId: otherId,
      type: thread.status === 'pending' ? 'dm_request' : 'dm_message',
      actorAlias: req.user.alias,
      actorName: req.user.display_name,
      title:
        thread.status === 'pending'
          ? `💬 Solicitud de chat de @${req.user.alias}`
          : mediaType === 'audio'
          ? `🎤 Nota de voz de @${req.user.alias}`
          : `💬 Nuevo mensaje de @${req.user.alias}`,
      body: previewText,
    });

    broadcast('dm_event', {
      kind: thread.status === 'pending' ? 'request' : 'message',
      threadId: thread.id,
      messageId: msgRow.id,
      senderId: req.user.id,
      targetUserId: otherId,
      senderAlias: req.user.alias,
      mediaType,
      unreadDmCount: otherSummary.unreadCount,
      pendingDmRequestsCount: otherSummary.pendingRequestsCount,
    });

    res.status(201).json({
      ok: true,
      message: serializeDmMessage(msgRow, req.user.id),
      thread: serializeDmThread(updatedThread, req.user.id),
    });
  } catch (err) {
    if (req.file?.path) fs.rmSync(req.file.path, { force: true });
    res.status(500).json({ error: err.message || 'No se pudo enviar el mensaje.' });
  }
});

app.post('/api/chat/messages/:id/reveal', requireAuth, (req, res) => {
  try {
    const msgId = Number(req.params.id);
    const reveal = req.body?.reveal !== false;
    const msg = db.prepare('SELECT * FROM dm_messages WHERE id = ?').get(msgId);
    if (!msg) return res.status(404).json({ error: 'Mensaje no encontrado.' });
    if (Number(msg.recipient_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Solo quien recibe el contenido puede decidir si verlo u ocultarlo.' });
    }
    db.prepare('UPDATE dm_messages SET recipient_revealed = ? WHERE id = ?').run(reveal ? 1 : 0, msg.id);
    const updated = db.prepare('SELECT * FROM dm_messages WHERE id = ?').get(msg.id);
    res.json({
      ok: true,
      message: serializeDmMessage(updated, req.user.id),
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo actualizar la visibilidad del contenido.' });
  }
});

app.post('/api/chat/messages/:id/open-once', requireAuth, (req, res) => {
  try {
    const msgId = Number(req.params.id);
    const msg = db.prepare('SELECT * FROM dm_messages WHERE id = ?').get(msgId);
    if (!msg) return res.status(404).json({ error: 'Mensaje no encontrado.' });
    if (!msg.view_once) return res.status(400).json({ error: 'Este archivo no es de una sola vista.' });
    if (Number(msg.recipient_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Solo quien recibe este archivo puede abrirlo una vez.' });
    }
    if (msg.viewed_once_at) {
      return res.status(410).json({
        error: 'Este archivo de una sola vista ya fue abierto y expiró.',
        expired: true,
        message: serializeDmMessage(msg, req.user.id),
      });
    }

    const diskPath = resolveUploadDiskPath(msg.media_url);
    if (!diskPath) {
      db.prepare("UPDATE dm_messages SET viewed_once_at = datetime('now'), media_url = '' WHERE id = ?").run(msg.id);
      const expired = db.prepare('SELECT * FROM dm_messages WHERE id = ?').get(msg.id);
      return res.status(410).json({
        error: 'Este archivo ya expiró y no está disponible.',
        expired: true,
        message: serializeDmMessage(expired, req.user.id),
      });
    }

    const fileBuf = fs.readFileSync(diskPath);
    const mime =
      msg.media_mime ||
      (msg.media_type === 'audio' ? 'audio/webm' : msg.media_type === 'video' ? 'video/mp4' : 'image/jpeg');
    const dataUrl = `data:${mime};base64,${fileBuf.toString('base64')}`;

    // Immediately consume & destroy the file on disk so it can NEVER be opened a second time!
    db.prepare(
      "UPDATE dm_messages SET viewed_once_at = datetime('now'), recipient_revealed = 1, media_url = '' WHERE id = ?"
    ).run(msg.id);
    try {
      fs.rmSync(diskPath, { force: true });
    } catch { /* ok */ }

    const updated = db.prepare('SELECT * FROM dm_messages WHERE id = ?').get(msg.id);
    broadcast('dm_event', {
      kind: 'viewed_once',
      threadId: msg.thread_id,
      messageId: msg.id,
      senderId: msg.sender_id,
      targetUserId: msg.sender_id,
    });

    res.json({
      ok: true,
      dataUrl,
      mediaType: msg.media_type || 'image',
      isSensitive: Boolean(msg.is_sensitive),
      message: serializeDmMessage(updated, req.user.id),
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo abrir el archivo de una sola vista.' });
  }
});

// ---------- MULTI-RECIPIENT MESSAGE BROADCAST (ENVIAR A VARIAS PERSONAS A LA VEZ) ----------
app.post('/api/chat/broadcast', requireAuth, (req, res) => {
  try {
    const rawAliases = Array.isArray(req.body?.recipientAliases) ? req.body.recipientAliases : [];
    const bodyText = String(req.body?.body || '').trim().slice(0, 1500);
    if (!bodyText) {
      return res.status(400).json({ error: 'Escribe el mensaje que deseas enviar.' });
    }
    const uniqueAliases = [...new Set(rawAliases.map((a) => normalizeAlias(a)).filter(Boolean))].slice(0, 20);
    if (!uniqueAliases.length) {
      return res.status(400).json({ error: 'Selecciona al menos una persona destinataria.' });
    }

    let sentCount = 0;
    let requestsCreatedCount = 0;
    let skippedPendingCount = 0;
    let blockedSkippedCount = 0;

    for (const alias of uniqueAliases) {
      const target = db.prepare('SELECT * FROM users WHERE alias = ?').get(alias);
      if (!target || Number(target.id) === Number(req.user.id)) continue;
      if (isBlockedBetween(req.user.id, target.id)) {
        blockedSkippedCount += 1;
        continue;
      }

      const u1 = Math.min(Number(req.user.id), Number(target.id));
      const u2 = Math.max(Number(req.user.id), Number(target.id));
      let thread = db.prepare('SELECT * FROM dm_threads WHERE user1_id = ? AND user2_id = ?').get(u1, u2);
      let isNewRequest = false;

      if (!thread) {
        const info = db
          .prepare(
            `INSERT INTO dm_threads (user1_id, user2_id, initiator_id, recipient_id, status, last_message_preview, last_message_at)
             VALUES (?, ?, ?, ?, 'pending', ?, datetime('now'))`
          )
          .run(u1, u2, req.user.id, target.id, bodyText.slice(0, 120));
        thread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(info.lastInsertRowid);
        isNewRequest = true;
      } else if (thread.status === 'declined') {
        db.prepare(
          `UPDATE dm_threads
           SET initiator_id = ?, recipient_id = ?, status = 'pending', accepted_at = NULL,
               last_message_preview = ?, last_message_at = datetime('now')
           WHERE id = ?`
        ).run(req.user.id, target.id, bodyText.slice(0, 120), thread.id);
        thread = db.prepare('SELECT * FROM dm_threads WHERE id = ?').get(thread.id);
        isNewRequest = true;
      } else if (thread.status === 'pending') {
        const existingCount = Number(
          db.prepare('SELECT COUNT(*) AS c FROM dm_messages WHERE thread_id = ?').get(thread.id)?.c || 0
        );
        if (Number(thread.recipient_id) === Number(req.user.id) || existingCount >= 1) {
          skippedPendingCount += 1;
          continue;
        }
      }

      db.prepare(
        `INSERT INTO dm_messages (thread_id, sender_id, recipient_id, body, is_read)
         VALUES (?, ?, ?, ?, 0)`
      ).run(thread.id, req.user.id, target.id, bodyText);
      db.prepare("UPDATE dm_threads SET last_message_preview = ?, last_message_at = datetime('now') WHERE id = ?").run(
        bodyText.slice(0, 120),
        thread.id
      );

      if (isNewRequest || thread.status === 'pending') requestsCreatedCount += 1;
      sentCount += 1;

      const targetSummary = getDmUnreadSummary(target.id);
      upsertDmNotification({
        userId: target.id,
        type: thread.status === 'pending' ? 'dm_request' : 'dm_message',
        actorAlias: req.user.alias,
        actorName: req.user.display_name,
        title:
          thread.status === 'pending'
            ? `💬 Solicitud de chat de @${req.user.alias}`
            : `💬 Nuevo mensaje de @${req.user.alias}`,
        body: bodyText.slice(0, 100),
      });
      broadcast('dm_event', {
        kind: thread.status === 'pending' ? 'request' : 'message',
        threadId: thread.id,
        senderId: req.user.id,
        targetUserId: target.id,
        senderAlias: req.user.alias,
        unreadDmCount: targetSummary.unreadCount,
        pendingDmRequestsCount: targetSummary.pendingRequestsCount,
      });
    }

    if (sentCount === 0) {
      return res.status(400).json({
        error:
          skippedPendingCount > 0
            ? 'Esas personas ya tienen una solicitud tuya pendiente de permiso.'
            : 'No se pudo enviar a ninguno de los destinatarios seleccionados.',
      });
    }

    res.status(201).json({
      ok: true,
      sentCount,
      requestsCreatedCount,
      skippedPendingCount,
      blockedSkippedCount,
      message: `Mensaje enviado a ${sentCount} ${sentCount === 1 ? 'persona' : 'personas'}${
        requestsCreatedCount > 0 ? ` (${requestsCreatedCount} solicitud${requestsCreatedCount === 1 ? '' : 'es'} de permiso)` : ''
      }.`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo enviar el mensaje múltiple.' });
  }
});

// ---------- GROUP CHATS (GRUPOS CON INVITACIÓN/PERMISO Y ESCUDO IA) ----------
function serializeGroup(g, viewerId) {
  const members = db
    .prepare(
      `SELECT m.user_id, m.role, m.status, m.is_archived, u.alias, u.display_name, u.avatar_url
       FROM dm_group_members m
       JOIN users u ON u.id = m.user_id
       WHERE m.group_id = ? AND m.status IN ('accepted', 'invited')
       ORDER BY m.role = 'admin' DESC, m.created_at ASC`
    )
    .all(g.id)
    .map((m) => ({
      id: m.user_id,
      alias: m.alias,
      displayName: m.display_name,
      avatarUrl: m.avatar_url && uploadUrlExists(m.avatar_url) ? m.avatar_url : '/assets/brand/app-icon.jpg',
      role: m.role,
      status: m.status,
      isArchived: Boolean(m.is_archived),
    }));

  const myMembership = members.find((m) => Number(m.id) === Number(viewerId));
  const acceptedCount = members.filter((m) => m.status === 'accepted').length;

  return {
    id: g.id,
    isGroup: true,
    name: g.name,
    avatarEmoji: g.avatar_emoji || '💖',
    creatorId: g.creator_id,
    myStatus: myMembership?.status || 'none',
    myRole: myMembership?.role || 'member',
    isArchived: Boolean(myMembership?.isArchived),
    isPendingInvite: myMembership?.status === 'invited',
    canSendMessages: myMembership?.status === 'accepted',
    canSendMedia: myMembership?.status === 'accepted',
    memberCount: members.length,
    acceptedCount,
    members,
    lastMessagePreview: g.last_message_preview || `${members.length} participantes`,
    lastMessageAt: g.last_message_at || g.created_at,
  };
}

function serializeGroupMessage(m, viewerId, revealedSet, openedOnceSet = null) {
  const isMine = Number(m.sender_id) === Number(viewerId);
  const viewOnce = Boolean(m.view_once);
  const viewedOnce = openedOnceSet ? openedOnceSet.has(Number(m.id)) : false;
  const fileExists = Boolean(m.media_url && uploadUrlExists(m.media_url));
  const hasMedia = viewOnce ? fileExists || viewedOnce : fileExists;
  const isSensitive = Boolean(m.is_sensitive);
  const recipientRevealed = revealedSet ? revealedSet.has(Number(m.id)) : false;
  return {
    id: m.id,
    groupId: m.group_id,
    senderId: m.sender_id,
    senderAlias: m.sender_alias || '',
    senderName: m.sender_name || 'Usuario',
    senderAvatar: m.sender_avatar && uploadUrlExists(m.sender_avatar) ? m.sender_avatar : '/assets/brand/app-icon.jpg',
    isMine,
    body: m.body || '',
    mediaUrl: viewOnce ? '' : fileExists ? m.media_url : '',
    mediaType: hasMedia ? m.media_type || 'image' : '',
    mediaMime: hasMedia ? m.media_mime || '' : '',
    audioDuration: Number(m.audio_duration || 0),
    viewOnce,
    viewedOnce,
    canOpenOnce: Boolean(viewOnce && !viewedOnce && !isMine && fileExists),
    isSensitive,
    sensitivityReason: m.sensitivity_reason || '',
    sensitivitySource: m.sensitivity_source || '',
    recipientRevealed,
    shouldBlurForViewer: Boolean(!viewOnce && fileExists && isSensitive && !isMine && !recipientRevealed),
    createdAt: m.created_at,
  };
}

app.get('/api/chat/groups', requireAuth, (req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT g.*, m.status AS my_status, m.is_archived AS my_archived
         FROM dm_groups g
         JOIN dm_group_members m ON m.group_id = g.id
         WHERE m.user_id = ? AND m.status IN ('accepted', 'invited')
         ORDER BY datetime(g.last_message_at) DESC, g.id DESC`
      )
      .all(req.user.id);

    const active = [];
    const invites = [];
    const archived = [];
    for (const r of rows) {
      const s = serializeGroup(r, req.user.id);
      if (s.isPendingInvite) invites.push(s);
      else if (r.my_archived) archived.push(s);
      else active.push(s);
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, active, invites, archived });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudieron cargar tus grupos.' });
  }
});

app.post('/api/chat/groups/:id/archive', requireAuth, (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const archived = req.body?.archived !== false;
    const mem = db
      .prepare('SELECT * FROM dm_group_members WHERE group_id = ? AND user_id = ?')
      .get(groupId, req.user.id);
    if (!mem) return res.status(404).json({ error: 'No perteneces a este grupo.' });
    db.prepare('UPDATE dm_group_members SET is_archived = ? WHERE group_id = ? AND user_id = ?').run(
      archived ? 1 : 0,
      groupId,
      req.user.id
    );
    const groupRow = db.prepare('SELECT * FROM dm_groups WHERE id = ?').get(groupId);
    res.json({
      ok: true,
      archived,
      group: groupRow ? serializeGroup(groupRow, req.user.id) : null,
      message: archived ? 'Grupo archivado.' : 'Grupo movido de nuevo a tu bandeja.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo archivar el grupo.' });
  }
});

app.delete('/api/chat/groups/:id', requireAuth, (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const groupRow = db.prepare('SELECT * FROM dm_groups WHERE id = ?').get(groupId);
    if (!groupRow) return res.status(404).json({ error: 'Grupo no encontrado.' });
    db.prepare('DELETE FROM dm_group_members WHERE group_id = ? AND user_id = ?').run(groupId, req.user.id);
    const unreadNotifications = clearGroupInviteNotifications(req.user.id, groupRow.name);
    const remaining = Number(
      db.prepare("SELECT COUNT(*) AS c FROM dm_group_members WHERE group_id = ? AND status = 'accepted'").get(groupId)?.c || 0
    );
    if (remaining === 0) {
      db.prepare('DELETE FROM dm_groups WHERE id = ?').run(groupId);
    }
    res.json({
      ok: true,
      deletedGroupId: groupId,
      unreadNotifications,
      message: 'Grupo eliminado de tu bandeja.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo eliminar el grupo.' });
  }
});

app.post('/api/chat/groups', requireAuth, (req, res) => {
  try {
    const name = String(req.body?.name || '').trim().slice(0, 50);
    const avatarEmoji = String(req.body?.avatarEmoji || '💖').trim().slice(0, 6) || '💖';
    const rawAliases = Array.isArray(req.body?.memberAliases) ? req.body.memberAliases : [];
    const welcomeMessage = String(req.body?.welcomeMessage || '').trim().slice(0, 800);

    if (name.length < 2) {
      return res.status(400).json({ error: 'Ponle un nombre al grupo (mínimo 2 caracteres).' });
    }
    const uniqueAliases = [...new Set(rawAliases.map((a) => normalizeAlias(a)).filter(Boolean))].slice(0, 25);
    const invitedTargets = [];
    for (const alias of uniqueAliases) {
      const u = db.prepare('SELECT * FROM users WHERE alias = ?').get(alias);
      if (!u || Number(u.id) === Number(req.user.id)) continue;
      if (isBlockedBetween(req.user.id, u.id)) continue;
      invitedTargets.push(u);
    }
    if (!invitedTargets.length) {
      return res.status(400).json({ error: 'Selecciona al menos 1 persona para crear el grupo.' });
    }

    const preview = welcomeMessage ? `${req.user.display_name}: ${welcomeMessage.slice(0, 90)}` : `Grupo creado por @${req.user.alias}`;
    const gInfo = db
      .prepare(
        `INSERT INTO dm_groups (name, avatar_emoji, creator_id, last_message_preview, last_message_at)
         VALUES (?, ?, ?, ?, datetime('now'))`
      )
      .run(name, avatarEmoji, req.user.id, preview);
    const groupId = Number(gInfo.lastInsertRowid);

    // Creator joins as accepted admin
    db.prepare(
      `INSERT INTO dm_group_members (group_id, user_id, role, status, joined_at)
       VALUES (?, ?, 'admin', 'accepted', datetime('now'))`
    ).run(groupId, req.user.id);

    // Invited members start as 'invited' (respecting consent/permission!)
    const insertMember = db.prepare(
      `INSERT OR IGNORE INTO dm_group_members (group_id, user_id, role, status)
       VALUES (?, ?, 'member', 'invited')`
    );
    for (const target of invitedTargets) {
      insertMember.run(groupId, target.id);
    }

    if (welcomeMessage) {
      db.prepare(
        `INSERT INTO dm_group_messages (group_id, sender_id, body)
         VALUES (?, ?, ?)`
      ).run(groupId, req.user.id, welcomeMessage);
    }

    for (const target of invitedTargets) {
      const targetSummary = getDmUnreadSummary(target.id);
      createUserNotification({
        userId: target.id,
        type: 'dm_group_invite',
        actorAlias: req.user.alias,
        actorName: req.user.display_name,
        title: `👥 Invitación al grupo «${name}»`,
        body: `@${req.user.alias} te invitó a un grupo. Acepta o rechaza en Mensajes → Solicitudes.`,
      });
      broadcast('dm_event', {
        kind: 'group_invite',
        groupId,
        senderId: req.user.id,
        targetUserId: target.id,
        senderAlias: req.user.alias,
        unreadDmCount: targetSummary.unreadCount,
        pendingDmRequestsCount: targetSummary.pendingRequestsCount,
      });
    }

    const groupRow = db.prepare('SELECT * FROM dm_groups WHERE id = ?').get(groupId);
    const msgs = db
      .prepare(
        `SELECT gm.*, u.alias AS sender_alias, u.display_name AS sender_name, u.avatar_url AS sender_avatar
         FROM dm_group_messages gm
         JOIN users u ON u.id = gm.sender_id
         WHERE gm.group_id = ?
         ORDER BY gm.id ASC`
      )
      .all(groupId)
      .map((m) => serializeGroupMessage(m, req.user.id, new Set()));

    res.status(201).json({
      ok: true,
      group: serializeGroup(groupRow, req.user.id),
      messages: msgs,
      message: `Grupo «${name}» creado. Se envió invitación a ${invitedTargets.length} ${invitedTargets.length === 1 ? 'persona' : 'personas'}.`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo crear el grupo.' });
  }
});

app.post('/api/chat/groups/:id/respond', requireAuth, (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const action = String(req.body?.action || '').trim().toLowerCase();
    if (!['accept', 'decline', 'leave'].includes(action)) {
      return res.status(400).json({ error: 'Acción inválida.' });
    }
    const membership = db
      .prepare('SELECT * FROM dm_group_members WHERE group_id = ? AND user_id = ?')
      .get(groupId, req.user.id);
    if (!membership) return res.status(404).json({ error: 'No perteneces a este grupo.' });

    if (action === 'accept') {
      db.prepare("UPDATE dm_group_members SET status = 'accepted', joined_at = datetime('now') WHERE group_id = ? AND user_id = ?").run(
        groupId,
        req.user.id
      );
      const groupRow = db.prepare('SELECT * FROM dm_groups WHERE id = ?').get(groupId);
      const unreadNotifications = clearGroupInviteNotifications(req.user.id, groupRow?.name || '');
      const summary = getDmUnreadSummary(req.user.id);
      return res.json({
        ok: true,
        status: 'accepted',
        group: serializeGroup(groupRow, req.user.id),
        totalUnread: summary.unreadCount,
        unreadNotifications,
        message: `Te uniste al grupo «${groupRow?.name || 'Grupo'}».`,
      });
    }

    const groupRow = db.prepare('SELECT * FROM dm_groups WHERE id = ?').get(groupId);
    db.prepare('DELETE FROM dm_group_members WHERE group_id = ? AND user_id = ?').run(groupId, req.user.id);
    const unreadNotifications = clearGroupInviteNotifications(req.user.id, groupRow?.name || '');
    const summary = getDmUnreadSummary(req.user.id);
    res.json({
      ok: true,
      status: action,
      totalUnread: summary.unreadCount,
      unreadNotifications,
      message: action === 'leave' ? 'Saliste del grupo.' : 'Invitación al grupo rechazada.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo procesar la acción del grupo.' });
  }
});

app.get('/api/chat/groups/:id/messages', requireAuth, (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const membership = db
      .prepare("SELECT * FROM dm_group_members WHERE group_id = ? AND user_id = ? AND status IN ('accepted', 'invited')")
      .get(groupId, req.user.id);
    if (!membership) return res.status(403).json({ error: 'No tienes acceso a este grupo.' });

    const groupRow = db.prepare('SELECT * FROM dm_groups WHERE id = ?').get(groupId);
    if (!groupRow) return res.status(404).json({ error: 'Grupo no encontrado.' });
    const unreadNotifications = clearGroupInviteNotifications(req.user.id, groupRow.name);

    const blockedIds = getBlockedUserIds(req.user.id);
    const revealRows = db
      .prepare('SELECT message_id, revealed, opened_once FROM dm_group_message_reveals WHERE user_id = ?')
      .all(req.user.id);
    const revealedSet = new Set(revealRows.filter((r) => r.revealed).map((r) => Number(r.message_id)));
    const openedOnceSet = new Set(revealRows.filter((r) => r.opened_once).map((r) => Number(r.message_id)));

    const rows = db
      .prepare(
        `SELECT gm.*, u.alias AS sender_alias, u.display_name AS sender_name, u.avatar_url AS sender_avatar
         FROM dm_group_messages gm
         JOIN users u ON u.id = gm.sender_id
         WHERE gm.group_id = ?
         ORDER BY gm.id ASC
         LIMIT 200`
      )
      .all(groupId)
      .filter((m) => !blockedIds.has(Number(m.sender_id)));

    const summary = getDmUnreadSummary(req.user.id);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      group: serializeGroup(groupRow, req.user.id),
      messages: rows.map((m) => serializeGroupMessage(m, req.user.id, revealedSet, openedOnceSet)),
      totalUnread: summary.unreadCount,
      unreadNotifications,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudieron cargar los mensajes del grupo.' });
  }
});

app.post('/api/chat/groups/:id/messages', requireAuth, (req, res, next) => {
  uploadChatMedia.single('media')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message || 'Archivo multimedia no válido.' });
    next();
  });
}, async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const membership = db
      .prepare('SELECT * FROM dm_group_members WHERE group_id = ? AND user_id = ?')
      .get(groupId, req.user.id);
    if (!membership || membership.status !== 'accepted') {
      if (req.file?.path) fs.rmSync(req.file.path, { force: true });
      return res.status(403).json({ error: 'Primero acepta la invitación para escribir en este grupo.' });
    }

    const bodyText = String(req.body?.body || '').trim().slice(0, 1500);
    const hasFile = Boolean(req.file);
    if (!bodyText && !hasFile) {
      return res.status(400).json({ error: 'Escribe un mensaje o adjunta una foto o video.' });
    }

    let mediaUrl = '';
    let mediaType = '';
    let mediaMime = '';
    let audioDuration = 0;
    let isSensitive = 0;
    let sensitivityReason = '';
    let sensitivitySource = '';

    if (hasFile) {
      mediaUrl = `/assets/uploads/${req.file.filename}`;
      const isAudio = isChatAudioUpload(req.file);
      mediaMime = String(req.file.mimetype || '').toLowerCase().split(';')[0].trim();
      if (isAudio && (!mediaMime || mediaMime === 'video/webm' || mediaMime === 'application/octet-stream')) {
        const ext = path.extname(req.file.filename).toLowerCase();
        mediaMime = ext === '.m4a' || ext === '.mp4' ? 'audio/mp4' : ext === '.ogg' ? 'audio/ogg' : ext === '.mp3' ? 'audio/mpeg' : 'audio/webm';
      }
      mediaType = isAudio ? 'audio' : mediaMime.startsWith('video/') ? 'video' : 'image';
      if (isAudio) {
        audioDuration = Math.max(0, Math.min(600, Math.round(Number(req.body?.audioDuration || 0))));
      } else {
        const verdict = await analyzeChatMedia({
          filePath: req.file.path,
          mimeType: mediaMime,
          originalName: req.file.originalname || '',
          mediaType,
          caption: bodyText,
          previewFrameBase64: String(req.body?.previewFrame || ''),
          clientSkinRatio: Number(req.body?.skinRatio || 0),
          clientCenterSkinRatio: Number(req.body?.centerSkinRatio || 0),
          senderMarkedSensitive: req.body?.markSensitive === 'true' || req.body?.markSensitive === true,
          recipientShieldMode: 'auto',
        });
        isSensitive = verdict.isSensitive ? 1 : 0;
        sensitivityReason = verdict.reason || '';
        sensitivitySource = verdict.source || 'normal';
      }
    }

    const viewOnce =
      hasFile && (req.body?.viewOnce === 'true' || req.body?.viewOnce === true || req.body?.viewOnce === '1') ? 1 : 0;

    const info = db
      .prepare(
        `INSERT INTO dm_group_messages
          (group_id, sender_id, body, media_url, media_type, media_mime, audio_duration, is_sensitive, sensitivity_reason, sensitivity_source, view_once)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(groupId, req.user.id, bodyText, mediaUrl, mediaType, mediaMime, audioDuration, isSensitive, sensitivityReason, sensitivitySource, viewOnce);

    const shortMedia = hasFile
      ? viewOnce
        ? isSensitive
          ? '🛡️ ① Contenido protegido (1 vez)'
          : mediaType === 'audio'
          ? '① Nota de voz (1 vez)'
          : mediaType === 'video'
          ? '① Video (ver 1 vez)'
          : '① Foto (ver 1 vez)'
        : isSensitive
        ? mediaType === 'video'
          ? '🛡️ Video protegido'
          : '🛡️ Foto protegida'
        : mediaType === 'audio'
        ? `🎤 Nota de voz${audioDuration > 0 ? ` (${Math.floor(audioDuration / 60)}:${String(audioDuration % 60).padStart(2, '0')})` : ''}`
        : mediaType === 'video'
        ? '🎥 Video'
        : '📷 Foto'
      : bodyText.slice(0, 90);
    const previewText = `${req.user.display_name.split(' ')[0]}: ${shortMedia}`;

    db.prepare("UPDATE dm_groups SET last_message_preview = ?, last_message_at = datetime('now') WHERE id = ?").run(
      previewText.slice(0, 120),
      groupId
    );

    const msgRow = db
      .prepare(
        `SELECT gm.*, u.alias AS sender_alias, u.display_name AS sender_name, u.avatar_url AS sender_avatar
         FROM dm_group_messages gm
         JOIN users u ON u.id = gm.sender_id
         WHERE gm.id = ?`
      )
      .get(info.lastInsertRowid);

    const peers = db
      .prepare("SELECT user_id FROM dm_group_members WHERE group_id = ? AND user_id != ? AND status = 'accepted'")
      .all(groupId, req.user.id);
    for (const p of peers) {
      if (isBlockedBetween(req.user.id, p.user_id)) continue;
      broadcast('dm_event', {
        kind: 'group_message',
        groupId,
        messageId: msgRow.id,
        senderId: req.user.id,
        targetUserId: p.user_id,
        senderAlias: req.user.alias,
        mediaType,
      });
    }

    const groupRow = db.prepare('SELECT * FROM dm_groups WHERE id = ?').get(groupId);
    res.status(201).json({
      ok: true,
      group: serializeGroup(groupRow, req.user.id),
      message: serializeGroupMessage(msgRow, req.user.id, new Set(), new Set()),
    });
  } catch (err) {
    if (req.file?.path) fs.rmSync(req.file.path, { force: true });
    res.status(500).json({ error: err.message || 'No se pudo enviar el mensaje al grupo.' });
  }
});

app.post('/api/chat/group-messages/:id/reveal', requireAuth, (req, res) => {
  try {
    const msgId = Number(req.params.id);
    const reveal = req.body?.reveal !== false;
    const msg = db
      .prepare(
        `SELECT gm.*, u.alias AS sender_alias, u.display_name AS sender_name, u.avatar_url AS sender_avatar
         FROM dm_group_messages gm
         JOIN users u ON u.id = gm.sender_id
         WHERE gm.id = ?`
      )
      .get(msgId);
    if (!msg) return res.status(404).json({ error: 'Mensaje de grupo no encontrado.' });
    const member = db
      .prepare("SELECT * FROM dm_group_members WHERE group_id = ? AND user_id = ? AND status = 'accepted'")
      .get(msg.group_id, req.user.id);
    if (!member) return res.status(403).json({ error: 'No perteneces a este grupo.' });

    db.prepare(
      `INSERT INTO dm_group_message_reveals (message_id, user_id, revealed)
       VALUES (?, ?, ?)
       ON CONFLICT(message_id, user_id) DO UPDATE SET revealed = excluded.revealed`
    ).run(msgId, req.user.id, reveal ? 1 : 0);

    const revealedSet = reveal ? new Set([msgId]) : new Set();
    res.json({
      ok: true,
      message: serializeGroupMessage(msg, req.user.id, revealedSet, new Set()),
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo actualizar la visibilidad.' });
  }
});

app.post('/api/chat/group-messages/:id/open-once', requireAuth, (req, res) => {
  try {
    const msgId = Number(req.params.id);
    const msg = db
      .prepare(
        `SELECT gm.*, u.alias AS sender_alias, u.display_name AS sender_name, u.avatar_url AS sender_avatar
         FROM dm_group_messages gm
         JOIN users u ON u.id = gm.sender_id
         WHERE gm.id = ?`
      )
      .get(msgId);
    if (!msg) return res.status(404).json({ error: 'Mensaje de grupo no encontrado.' });
    if (!msg.view_once) return res.status(400).json({ error: 'Este archivo no es de una sola vista.' });
    const member = db
      .prepare("SELECT * FROM dm_group_members WHERE group_id = ? AND user_id = ? AND status = 'accepted'")
      .get(msg.group_id, req.user.id);
    if (!member) return res.status(403).json({ error: 'No perteneces a este grupo.' });
    if (Number(msg.sender_id) === Number(req.user.id)) {
      return res.status(403).json({ error: 'Tú enviaste este archivo de una sola vista.' });
    }

    const prev = db
      .prepare('SELECT opened_once FROM dm_group_message_reveals WHERE message_id = ? AND user_id = ?')
      .get(msgId, req.user.id);
    if (prev?.opened_once) {
      return res.status(410).json({
        error: 'Ya abriste este archivo de una sola vista.',
        expired: true,
        message: serializeGroupMessage(msg, req.user.id, new Set([msgId]), new Set([msgId])),
      });
    }

    const diskPath = resolveUploadDiskPath(msg.media_url);
    if (!diskPath) {
      return res.status(410).json({ error: 'Este archivo ya expiró y no está disponible.', expired: true });
    }

    const fileBuf = fs.readFileSync(diskPath);
    const mime =
      msg.media_mime ||
      (msg.media_type === 'audio' ? 'audio/webm' : msg.media_type === 'video' ? 'video/mp4' : 'image/jpeg');
    const dataUrl = `data:${mime};base64,${fileBuf.toString('base64')}`;

    db.prepare(
      `INSERT INTO dm_group_message_reveals (message_id, user_id, revealed, opened_once)
       VALUES (?, ?, 1, 1)
       ON CONFLICT(message_id, user_id) DO UPDATE SET revealed = 1, opened_once = 1`
    ).run(msgId, req.user.id);

    res.json({
      ok: true,
      dataUrl,
      mediaType: msg.media_type || 'image',
      isSensitive: Boolean(msg.is_sensitive),
      message: serializeGroupMessage(msg, req.user.id, new Set([msgId]), new Set([msgId])),
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo abrir el archivo de una sola vista.' });
  }
});

// ---------- PROFILES, AVATAR & 4-PHOTO GALLERY ----------
app.get('/api/profiles/:alias', (req, res) => {
  const alias = normalizeAlias(req.params.alias);
  const user = db.prepare('SELECT * FROM users WHERE alias = ?').get(alias);
  if (!user) return res.status(404).json({ error: 'Participante no encontrado.' });
  if (req.user && isBlockedBetween(req.user.id, user.id)) {
    return res.status(403).json({
      blocked: true,
      error: 'Este perfil no está disponible debido a una restricción de bloqueo.',
    });
  }
  res.json({
    profile: buildProfilePayload(user, req.user),
    photoMeta: buildPhotosMeta(user, req.user),
  });
});

function sanitizeProfileBioLinks(rawInputs = []) {
  const arr = Array.isArray(rawInputs) ? rawInputs : [];
  const cleaned = [];
  const seen = new Set();
  for (const item of arr) {
    const rawUrl = typeof item === 'string' ? item : item?.url || '';
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) continue;
    if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
      return { error: 'Solo se permiten enlaces web seguros (http:// o https://).' };
    }
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    let parsed;
    try {
      parsed = new URL(candidate);
    } catch {
      return { error: `El enlace "${trimmed.slice(0, 40)}" no tiene un formato válido.` };
    }
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname || !parsed.hostname.includes('.')) {
      return { error: `El enlace "${trimmed.slice(0, 40)}" debe incluir un dominio válido (ej. instagram.com/tu_usuario).` };
    }
    const finalUrl = parsed.toString().slice(0, 260);
    if (seen.has(finalUrl.toLowerCase())) continue;
    seen.add(finalUrl.toLowerCase());
    const hostClean = parsed.hostname.replace(/^www\./i, '');
    const pathClean = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.replace(/\/$/, '') : '';
    const fallbackLabel = `${hostClean}${pathClean}`.slice(0, 38);
    const customLabel = typeof item === 'object' && item?.label ? String(item.label).trim().slice(0, 48) : '';
    cleaned.push({ url: finalUrl, label: customLabel || fallbackLabel });
    if (cleaned.length >= 2) break;
  }
  return { links: cleaned };
}

app.put('/api/profile/me', requireAuth, (req, res) => {
  const displayName = String(req.body.displayName ?? req.user.display_name).trim().slice(0, 60);
  const city = String(req.body.city ?? req.user.city).trim().slice(0, 60);
  const rawBio = String(req.body.bio ?? req.user.bio ?? '').trim();
  if (rawBio.length > 160) {
    return res.status(400).json({ error: 'La descripción del perfil permite un máximo de 160 caracteres (10 más que Instagram).' });
  }
  const bio = rawBio.slice(0, 160);
  const newAlias = req.body.alias ? normalizeAlias(req.body.alias) : req.user.alias;
  const gender = req.body.gender === 'hombre' ? 'hombre' : req.body.gender === 'mujer' ? 'mujer' : req.user.gender || 'mujer';
  const allowedThemes = ['femenino', 'masculino', 'lavanda', 'esmeralda', 'noche', 'vino', 'abismo', 'bosque'];
  const themePalette = allowedThemes.includes(String(req.body.themePalette || ''))
    ? String(req.body.themePalette)
    : req.user.theme_palette || (gender === 'hombre' ? 'masculino' : 'femenino');

  if (!displayName || displayName.length < 2) {
    return res.status(400).json({ error: 'El nombre debe tener al menos 2 caracteres.' });
  }
  if (!newAlias || newAlias.length < 3 || newAlias.length > 24) {
    return res.status(400).json({ error: 'Alias inválido (3 a 24 caracteres).' });
  }
  if (newAlias !== req.user.alias) {
    const taken = db.prepare('SELECT id FROM users WHERE alias = ? AND id != ?').get(newAlias, req.user.id);
    if (taken) return res.status(409).json({ error: `El alias @${newAlias} ya está en uso.` });
  }

  let nextLinksJson = req.user.bio_links_json || '[]';
  const hasLinksPayload =
    Array.isArray(req.body.bioLinks) ||
    Object.prototype.hasOwnProperty.call(req.body, 'bioLink1') ||
    Object.prototype.hasOwnProperty.call(req.body, 'bioLink2');

  if (hasLinksPayload) {
    const rawList = Array.isArray(req.body.bioLinks)
      ? req.body.bioLinks
      : [req.body.bioLink1, req.body.bioLink2];
    const nonEmptyCount = rawList.filter((x) => String(typeof x === 'string' ? x : x?.url || '').trim()).length;
    if (nonEmptyCount > 2) {
      return res.status(400).json({ error: 'Puedes agregar un máximo de 2 enlaces en tu perfil.' });
    }
    const parsedLinks = sanitizeProfileBioLinks(rawList);
    if (parsedLinks.error) {
      return res.status(400).json({ error: parsedLinks.error });
    }
    nextLinksJson = JSON.stringify(parsedLinks.links);
  }

  db.prepare(
    'UPDATE users SET display_name = ?, city = ?, bio = ?, bio_links_json = ?, alias = ?, gender = ?, theme_palette = ? WHERE id = ?'
  ).run(displayName, city, bio, nextLinksJson, newAlias, gender, themePalette, req.user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const pub = sanitizeUser(updated, { includePrivate: true });
  broadcast('profile_updated', {
    alias: pub.alias,
    displayName: pub.displayName,
    city: pub.city,
    avatarUrl: pub.avatarUrl,
    themePalette: pub.themePalette,
  });
  res.json({ user: pub });
});

app.put('/api/profile/theme', requireAuth, (req, res) => {
  const allowedThemes = ['femenino', 'masculino', 'lavanda', 'esmeralda', 'noche', 'vino', 'abismo', 'bosque'];
  const themePalette = String(req.body.themePalette || '').trim();
  if (!allowedThemes.includes(themePalette)) {
    return res.status(400).json({ error: 'Paleta de colores inválida.' });
  }
  const gender = req.body.gender === 'hombre' ? 'hombre' : req.body.gender === 'mujer' ? 'mujer' : req.user.gender || 'mujer';
  db.prepare('UPDATE users SET theme_palette = ?, gender = ? WHERE id = ?').run(themePalette, gender, req.user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updated, { includePrivate: true }) });
});

app.post('/api/profile/avatar', requireAuth, upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Selecciona una imagen para tu foto de perfil.' });
  const url = `/assets/uploads/${req.file.filename}`;
  db.prepare('UPDATE users SET avatar_url = ? WHERE id = ?').run(url, req.user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const pub = sanitizeUser(updated, { includePrivate: true });
  broadcast('profile_updated', { alias: pub.alias, displayName: pub.displayName, avatarUrl: url });
  res.json({ avatarUrl: url, user: pub });
});

app.post('/api/profile/gallery', requireAuth, (req, res, next) => {
  uploadProfileMedia.single('photo')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message || 'Archivo no válido (máx. 50 MB).' });
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Selecciona una foto o video para publicar.' });
    let gallery = [];
    try {
      gallery = JSON.parse(req.user.gallery_json || '[]');
    } catch {
      gallery = [];
    }
    if (!Array.isArray(gallery)) gallery = [];
    gallery = gallery.filter((u) => typeof u === 'string' && uploadUrlExists(u));

    const maxTotal = config.BRAND.maxGalleryTotalPhotos || 1000;
    if (gallery.length >= maxTotal) {
      fs.rmSync(req.file.path, { force: true });
      return res
        .status(400)
        .json({ error: `Has alcanzado el límite máximo de ${maxTotal} publicaciones en tu perfil.` });
    }

    const mime = String(req.file.mimetype || '').toLowerCase().split(';')[0].trim();
    const isVideo = mime.startsWith('video/') || isVideoGalleryUrl(req.file.filename);
    const caption = String(req.body?.caption || '').trim().slice(0, 400);
    const location = String(req.body?.location || '').trim().slice(0, 80);
    const rawFilter = String(req.body?.filterName || 'normal').trim().toLowerCase();
    const allowedFilters = new Set(['normal', 'clarendon', 'juno', 'lark', 'warm', 'noir', 'vintage', 'vivid']);
    const filterName = allowedFilters.has(rawFilter) ? rawFilter : 'normal';
    const allowComments = !(req.body?.allowComments === '0' || req.body?.allowComments === 'false' || req.body?.allowComments === false);
    const rawPos = String(req.body?.cropPosition || 'centre').trim().toLowerCase();
    const cropPosition = ['top', 'bottom', 'left', 'right', 'centre', 'center', 'attention'].includes(rawPos)
      ? rawPos === 'center'
        ? 'centre'
        : rawPos
      : 'centre';

    const rawVideoFormat = String(req.body?.videoFormat || '').trim().toLowerCase();
    const isHorizontalVideo = isVideo && (rawVideoFormat === 'horizontal' || rawVideoFormat === '16:9' || rawVideoFormat === '1920x1080');

    let finalUrl = `/assets/uploads/${req.file.filename}`;
    let posterUrl = '';
    let mediaType = isVideo ? (isHorizontalVideo ? 'video_horizontal' : 'reel') : 'photo';
    let width = isVideo ? (isHorizontalVideo ? 1920 : 1080) : 1080;
    let height = isVideo ? (isHorizontalVideo ? 1080 : 1920) : 1200;

    if (!isVideo) {
      // Standardize EVERY uploaded profile photo to high-resolution JPEG
      const outName = `post-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.jpg`;
      const outPath = path.join(config.UPLOADS_DIR, outName);
      try {
        await sharp(req.file.path)
          .rotate()
          .resize(1080, 1200, { fit: 'cover', position: cropPosition })
          .jpeg({ quality: 90, mozjpeg: true })
          .toFile(outPath);
        fs.rmSync(req.file.path, { force: true });
        finalUrl = `/assets/uploads/${outName}`;
      } catch (imgErr) {
        // If sharp cannot process an exotic format, keep original file safely
        console.warn('[Gallery Post] Sharp resize fallback:', imgErr?.message || imgErr);
      }
    } else {
      // Generate a crisp poster matching chosen video format (9:16 vertical or 16:9 1920x1080 horizontal)
      const posterName = `${isHorizontalVideo ? 'vid16x9' : 'reel'}-poster-${Date.now()}-${crypto.randomBytes(5).toString('hex')}.jpg`;
      const posterPath = path.join(config.UPLOADS_DIR, posterName);
      const okPoster = await extractVideoPoster(req.file.path, posterPath, {
        orientation: isHorizontalVideo ? 'horizontal' : 'vertical',
      });
      if (okPoster) {
        posterUrl = `/assets/uploads/${posterName}`;
      }
    }

    gallery.unshift(finalUrl);
    db.prepare('UPDATE users SET gallery_json = ? WHERE id = ?').run(JSON.stringify(gallery), req.user.id);
    db.prepare(
      `INSERT INTO gallery_media_meta (user_id, photo_url, media_type, caption, location, filter_name, allow_comments, poster_url, width, height)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, photo_url) DO UPDATE SET
         media_type = excluded.media_type,
         caption = excluded.caption,
         location = excluded.location,
         filter_name = excluded.filter_name,
         allow_comments = excluded.allow_comments,
         poster_url = excluded.poster_url,
         width = excluded.width,
         height = excluded.height`
    ).run(req.user.id, finalUrl, mediaType, caption, location, filterName, allowComments ? 1 : 0, posterUrl, width, height);

    const quota = getGalleryQuota(req.user.id, gallery);
    db.prepare('INSERT INTO gallery_photo_uploads (user_id, photo_url, month_key) VALUES (?, ?, ?)').run(
      req.user.id,
      finalUrl,
      quota.monthKey
    );
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    const photoMeta = buildPhotosMeta(updated, req.user);
    res.json({
      gallery,
      galleryQuota: quota,
      photoMeta,
      mediaType,
      url: finalUrl,
      posterUrl,
      user: sanitizeUser(updated, { includePrivate: true }),
    });
  } catch (err) {
    if (req.file?.path) fs.rmSync(req.file.path, { force: true });
    res.status(500).json({ error: err.message || 'No se pudo publicar tu foto o video.' });
  }
});

// Owner-only: Add or edit description (caption) on ANY published photo or video
app.patch('/api/profile/gallery/meta', requireAuth, (req, res) => {
  try {
    const photoUrl = String(req.body?.photoUrl || '').trim();
    const caption = String(req.body?.caption ?? '').trim().slice(0, 400);
    const hasLocation = Object.prototype.hasOwnProperty.call(req.body || {}, 'location');
    const location = hasLocation ? String(req.body?.location || '').trim().slice(0, 80) : null;

    if (!photoUrl) {
      return res.status(400).json({ error: 'Publicación inválida.' });
    }
    let gallery = [];
    try {
      gallery = JSON.parse(req.user.gallery_json || '[]');
    } catch {
      gallery = [];
    }
    if (!Array.isArray(gallery) || !gallery.includes(photoUrl)) {
      return res.status(403).json({ error: 'Solo el dueño de la cuenta puede editar la descripción de esta publicación.' });
    }

    const existing = db
      .prepare('SELECT * FROM gallery_media_meta WHERE user_id = ? AND photo_url = ?')
      .get(req.user.id, photoUrl);

    if (existing) {
      if (hasLocation) {
        db.prepare('UPDATE gallery_media_meta SET caption = ?, location = ? WHERE user_id = ? AND photo_url = ?').run(
          caption,
          location,
          req.user.id,
          photoUrl
        );
      } else {
        db.prepare('UPDATE gallery_media_meta SET caption = ? WHERE user_id = ? AND photo_url = ?').run(
          caption,
          req.user.id,
          photoUrl
        );
      }
    } else {
      const isVid = isVideoGalleryUrl(photoUrl);
      db.prepare(
        `INSERT INTO gallery_media_meta (user_id, photo_url, media_type, caption, location, filter_name, allow_comments, poster_url, width, height)
         VALUES (?, ?, ?, ?, ?, 'normal', 1, '', ?, ?)`
      ).run(req.user.id, photoUrl, isVid ? 'reel' : 'photo', caption, location || '', 1080, isVid ? 1920 : 1200);
    }

    const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    const photoMeta = buildPhotosMeta(updatedUser, req.user);
    broadcast('profile_updated', { alias: req.user.alias });
    res.json({
      ok: true,
      photoUrl,
      caption,
      mediaMeta: photoMeta[photoUrl] || { caption },
      photoMeta,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'No se pudo actualizar la descripción.' });
  }
});

app.delete('/api/profile/gallery/:index', requireAuth, (req, res) => {
  const idx = Number(req.params.index);
  let gallery = [];
  try {
    gallery = JSON.parse(req.user.gallery_json || '[]');
  } catch {
    gallery = [];
  }
  if (!Array.isArray(gallery)) gallery = [];
  gallery = gallery.filter((u) => typeof u === 'string' && uploadUrlExists(u));

  if (!Number.isInteger(idx) || idx < 0 || idx >= gallery.length) {
    return res.status(400).json({ error: 'Índice de publicación inválido.' });
  }
  const [removedUrl] = gallery.splice(idx, 1);
  const removedMeta = removedUrl
    ? db.prepare('SELECT poster_url FROM gallery_media_meta WHERE user_id = ? AND photo_url = ?').get(req.user.id, removedUrl)
    : null;
  db.prepare('UPDATE users SET gallery_json = ? WHERE id = ?').run(JSON.stringify(gallery), req.user.id);
  if (removedUrl) {
    db.prepare('DELETE FROM gallery_photo_uploads WHERE user_id = ? AND photo_url = ?').run(req.user.id, removedUrl);
    db.prepare('DELETE FROM gallery_media_meta WHERE user_id = ? AND photo_url = ?').run(req.user.id, removedUrl);
  }
  for (const targetUrl of [removedUrl, removedMeta?.poster_url]) {
    if (targetUrl && targetUrl.startsWith('/assets/uploads/')) {
      const filename = path.basename(targetUrl.split('?')[0]);
      if (filename && !filename.includes('..')) {
        fs.rmSync(path.join(config.UPLOADS_DIR, filename), { force: true });
      }
    }
  }
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const nextQuota = getGalleryQuota(req.user.id, gallery);
  const photoMeta = buildPhotosMeta(updated, req.user);
  res.json({ gallery, galleryQuota: nextQuota, photoMeta, user: sanitizeUser(updated, { includePrivate: true }) });
});

app.post('/api/profiles/:alias/follow', requireAuth, (req, res) => {
  const target = db.prepare('SELECT * FROM users WHERE alias = ?').get(normalizeAlias(req.params.alias));
  if (!target) return res.status(404).json({ error: 'Participante no encontrado.' });
  if (target.id === req.user.id) return res.status(400).json({ error: 'No puedes seguirte a ti mismo.' });
  if (isBlockedBetween(req.user.id, target.id)) {
    return res.status(403).json({ error: 'No puedes seguir a este usuario debido a un bloqueo activo.' });
  }

  const existing = db
    .prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?')
    .get(req.user.id, target.id);

  let following = false;
  if (existing) {
    db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(req.user.id, target.id);
    db.prepare('UPDATE users SET followers_count = MAX(0, followers_count - 1) WHERE id = ?').run(target.id);
  } else {
    db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(req.user.id, target.id);
    db.prepare('UPDATE users SET followers_count = followers_count + 1 WHERE id = ?').run(target.id);
    following = true;
  }

  const refreshed = db.prepare('SELECT * FROM users WHERE id = ?').get(target.id);
  if (following) {
    createUserNotification({
      userId: target.id,
      type: 'follow',
      actorAlias: req.user.alias,
      actorName: req.user.display_name,
      title: 'Nuevo seguidor en Lati2',
      body: `${req.user.display_name} (@${req.user.alias}) comenzó a seguirte.`,
    });
  }
  broadcast('follow_updated', {
    alias: refreshed.alias,
    followersCount: refreshed.followers_count,
  });
  res.json({ following, followersCount: refreshed.followers_count });
});

app.get('/api/profiles/:alias/followers', (req, res) => {
  const target = db.prepare('SELECT * FROM users WHERE alias = ?').get(normalizeAlias(req.params.alias));
  if (!target) return res.status(404).json({ error: 'Participante no encontrado.' });
  if (req.user && isBlockedBetween(req.user.id, target.id)) {
    return res.status(403).json({ blocked: true, error: 'Este perfil no está disponible.' });
  }

  const q = String(req.query.q || '').trim().toLowerCase();
  const params = [target.id];
  let whereSearch = '';
  if (q) {
    const like = `%${q.replace(/^@+/, '')}%`;
    whereSearch = ' AND (lower(u.display_name) LIKE ? OR lower(u.alias) LIKE ? OR lower(u.city) LIKE ?)';
    params.push(like, like, like);
  }

  const rows = db
    .prepare(
      `SELECT u.*, f.created_at AS followed_at
       FROM follows f
       JOIN users u ON u.id = f.follower_id
       WHERE f.following_id = ?${whereSearch}
       ORDER BY f.created_at DESC
       LIMIT 200`
    )
    .all(...params);

  const myFollowingSet = new Set(
    req.user
      ? db
          .prepare('SELECT following_id FROM follows WHERE follower_id = ?')
          .all(req.user.id)
          .map((r) => r.following_id)
      : []
  );

  const items = rows.map((u) => {
    const safe = sanitizeUser(u);
    return {
      id: safe.id,
      alias: safe.alias,
      displayName: safe.displayName,
      city: safe.city || 'Sin fronteras',
      avatarUrl: safe.avatarUrl || '/assets/demo/camila.jpg',
      giftsReceived: Number(safe.giftsReceived || 0),
      isRanked: Boolean(safe.isRanked),
      rankPosition: safe.rankPosition,
      isFollowing: myFollowingSet.has(u.id),
      isMe: Boolean(req.user && req.user.id === u.id),
    };
  });

  res.json({
    alias: target.alias,
    displayName: target.display_name,
    totalCount: Number(target.followers_count || items.length),
    listedCount: items.length,
    items,
  });
});

// ---------- USER GIFT INVENTORY (KEEP FOR SELF OR SEND LATER) ----------
app.get('/api/inventory', requireAuth, (req, res) => {
  const items = getUserInventory(req.user.id);
  const total = items.reduce((s, i) => s + Number(i.quantity || 0), 0);
  const pendingItems = getPendingInventoryOrders(req.user.id);
  const pendingTotal = pendingItems.reduce((s, i) => s + Number(i.quantity || 0), 0);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ items, total, pendingItems, pendingTotal });
});

app.post('/api/inventory/use', requireAuth, async (req, res) => {
  try {
    const giftSlug = String(req.body.giftSlug || '').trim();
    const targetMode = req.body.targetMode === 'self' ? 'self' : 'other';
    const quantity = Math.max(1, Math.min(200, Number(req.body.quantity || 1)));
    const message = String(req.body.message || '').trim().slice(0, 180);
    const isAnonymous = Boolean(req.body.isAnonymous);

    const invRow = db
      .prepare('SELECT * FROM user_gift_inventory WHERE user_id = ? AND gift_slug = ?')
      .get(req.user.id, giftSlug);
    if (!invRow || invRow.quantity < quantity) {
      return res.status(400).json({ error: 'No tienes suficientes unidades de este obsequio en tu inventario.' });
    }

    const gift = db.prepare('SELECT * FROM gifts_catalog WHERE slug = ?').get(giftSlug);
    if (!gift) return res.status(404).json({ error: 'Obsequio no encontrado.' });

    let recipient = req.user;
    if (targetMode === 'other') {
      const targetAlias = normalizeAlias(req.body.recipientAlias);
      recipient = db.prepare('SELECT * FROM users WHERE alias = ?').get(targetAlias);
      if (!recipient) return res.status(404).json({ error: 'Participante destino no encontrado.' });
    }

    db.prepare(
      "UPDATE user_gift_inventory SET quantity = MAX(0, quantity - ?), updated_at = datetime('now') WHERE user_id = ? AND gift_slug = ?"
    ).run(quantity, req.user.id, giftSlug);

    const credited = await creditGiftsToRecipient({
      senderUser: req.user,
      senderName: targetMode === 'self' ? req.user.display_name : req.user.display_name,
      recipientId: recipient.id,
      gift,
      quantity,
      message,
      isAnonymous: targetMode === 'self' ? false : isAnonymous,
      isFreeGift: false,
    });

    const inventory = getUserInventory(req.user.id);
    const inventoryTotal = inventory.reduce((s, i) => s + Number(i.quantity || 0), 0);
    const updatedMe = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

    res.json({
      ok: true,
      targetMode,
      credited,
      inventory,
      inventoryTotal,
      me: sanitizeUser(updatedMe, { includePrivate: true }),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- USER NOTIFICATIONS (FOLLOWS, GIFTS, LIKES, COMMENTS) ----------
app.get('/api/notifications', requireAuth, (req, res) => {
  pruneReadDmNotifications(req.user.id);
  const items = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40')
    .all(req.user.id);
  const unreadCount = getUnreadNotificationCount(req.user.id);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ items, unreadCount });
});

app.post('/api/notifications/read-all', requireAuth, (req, res) => {
  db.prepare("DELETE FROM notifications WHERE user_id = ? AND type IN ('dm_message', 'dm_accepted')").run(req.user.id);
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0').run(req.user.id);
  res.json({ ok: true, unreadCount: 0 });
});

// ---------- GALLERY PHOTO LIKES & COMMENTS ----------
app.get('/api/profiles/:alias/photos-meta', (req, res) => {
  const owner = db.prepare('SELECT id, gallery_json FROM users WHERE alias = ?').get(normalizeAlias(req.params.alias));
  if (!owner) return res.status(404).json({ error: 'Perfil no encontrado.' });
  let gallery = [];
  try { gallery = JSON.parse(owner.gallery_json || '[]'); } catch { gallery = []; }

  const meta = {};
  for (const url of gallery) {
    const likeCount = db
      .prepare('SELECT COUNT(*) AS c FROM photo_likes WHERE owner_user_id = ? AND photo_url = ?')
      .get(owner.id, url).c;
    const commentCount = db
      .prepare('SELECT COUNT(*) AS c FROM photo_comments WHERE owner_user_id = ? AND photo_url = ?')
      .get(owner.id, url).c;
    const likedByMe = req.user
      ? Boolean(
          db
            .prepare('SELECT 1 FROM photo_likes WHERE owner_user_id = ? AND photo_url = ? AND liker_user_id = ?')
            .get(owner.id, url, req.user.id)
        )
      : false;
    meta[url] = { likeCount, commentCount, likedByMe };
  }
  res.json({ meta });
});

app.get('/api/photos/comments', (req, res) => {
  const owner = db.prepare('SELECT id, alias, display_name, avatar_url FROM users WHERE alias = ?').get(normalizeAlias(req.query.alias));
  const photoUrl = String(req.query.photoUrl || '').trim();
  if (!owner || !photoUrl) return res.status(400).json({ error: 'Publicación no especificada.' });

  const likeCount = db
    .prepare('SELECT COUNT(*) AS c FROM photo_likes WHERE owner_user_id = ? AND photo_url = ?')
    .get(owner.id, photoUrl).c;
  const likedByMe = req.user
    ? Boolean(
        db
          .prepare('SELECT 1 FROM photo_likes WHERE owner_user_id = ? AND photo_url = ? AND liker_user_id = ?')
          .get(owner.id, photoUrl, req.user.id)
      )
    : false;
  const comments = db
    .prepare(
      `SELECT id, author_alias AS authorAlias, author_name AS authorName, author_avatar AS authorAvatar, content, created_at AS createdAt
       FROM photo_comments
       WHERE owner_user_id = ? AND photo_url = ?
       ORDER BY id ASC LIMIT 100`
    )
    .all(owner.id, photoUrl);
  const mm = db
    .prepare('SELECT * FROM gallery_media_meta WHERE user_id = ? AND photo_url = ?')
    .get(owner.id, photoUrl);
  const mediaType = mm?.media_type || (isVideoGalleryUrl(photoUrl) ? 'reel' : 'photo');
  const mediaMeta = {
    mediaType,
    caption: mm?.caption || '',
    location: mm?.location || '',
    filterName: mm?.filter_name || 'normal',
    allowComments: mm ? Boolean(mm.allow_comments) : true,
    posterUrl: mm?.poster_url || '',
    width: Number(mm?.width || 1080),
    height: Number(mm?.height || (mediaType === 'reel' ? 1920 : 1200)),
  };

  res.json({ likeCount, likedByMe, comments, mediaMeta });
});

app.post('/api/photos/like', requireAuth, (req, res) => {
  const owner = db.prepare('SELECT id, alias, display_name FROM users WHERE alias = ?').get(normalizeAlias(req.body.alias));
  const photoUrl = String(req.body.photoUrl || '').trim();
  if (!owner || !photoUrl) return res.status(400).json({ error: 'Publicación inválida.' });
  if (isBlockedBetween(req.user.id, owner.id)) {
    return res.status(403).json({ error: 'No puedes interactuar con este perfil.' });
  }

  const existing = db
    .prepare('SELECT id FROM photo_likes WHERE owner_user_id = ? AND photo_url = ? AND liker_user_id = ?')
    .get(owner.id, photoUrl, req.user.id);

  let liked = false;
  if (existing) {
    db.prepare('DELETE FROM photo_likes WHERE id = ?').run(existing.id);
  } else {
    db.prepare('INSERT INTO photo_likes (owner_user_id, photo_url, liker_user_id) VALUES (?, ?, ?)').run(
      owner.id,
      photoUrl,
      req.user.id
    );
    liked = true;
    if (owner.id !== req.user.id) {
      createUserNotification({
        userId: owner.id,
        type: 'like',
        actorAlias: req.user.alias,
        actorName: req.user.display_name,
        title: 'Nuevo me gusta en tu publicación',
        body: `A ${req.user.display_name} (@${req.user.alias}) le gustó una publicación de tu perfil.`,
      });
    }
  }

  const likeCount = db
    .prepare('SELECT COUNT(*) AS c FROM photo_likes WHERE owner_user_id = ? AND photo_url = ?')
    .get(owner.id, photoUrl).c;

  broadcast('photo_activity', { alias: owner.alias, photoUrl, likeCount });
  res.json({ liked, likeCount });
});

app.post('/api/photos/comment', requireAuth, (req, res) => {
  const owner = db.prepare('SELECT id, alias, display_name FROM users WHERE alias = ?').get(normalizeAlias(req.body.alias));
  const photoUrl = String(req.body.photoUrl || '').trim();
  const content = String(req.body.content || '').trim().slice(0, 260);
  if (!owner || !photoUrl) return res.status(400).json({ error: 'Publicación inválida.' });
  if (isBlockedBetween(req.user.id, owner.id)) {
    return res.status(403).json({ error: 'No puedes comentar en este perfil.' });
  }
  const mm = db
    .prepare('SELECT allow_comments FROM gallery_media_meta WHERE user_id = ? AND photo_url = ?')
    .get(owner.id, photoUrl);
  if (mm && !mm.allow_comments && Number(owner.id) !== Number(req.user.id)) {
    return res.status(403).json({ error: 'Los comentarios están desactivados en esta publicación.' });
  }
  if (!content) return res.status(400).json({ error: 'Escribe un comentario antes de enviar.' });

  const ins = db
    .prepare(
      `INSERT INTO photo_comments (owner_user_id, photo_url, author_user_id, author_alias, author_name, author_avatar, content)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(owner.id, photoUrl, req.user.id, req.user.alias, req.user.display_name, req.user.avatar_url || '', content);

  const comment = db
    .prepare(
      `SELECT id, author_alias AS authorAlias, author_name AS authorName, author_avatar AS authorAvatar, content, created_at AS createdAt
       FROM photo_comments WHERE id = ?`
    )
    .get(Number(ins.lastInsertRowid));

  if (owner.id !== req.user.id) {
    createUserNotification({
      userId: owner.id,
      type: 'comment',
      actorAlias: req.user.alias,
      actorName: req.user.display_name,
      title: 'Nuevo comentario en tu foto',
      body: `@${req.user.alias}: "${content.slice(0, 80)}"`,
    });
  }

  const commentCount = db
    .prepare('SELECT COUNT(*) AS c FROM photo_comments WHERE owner_user_id = ? AND photo_url = ?')
    .get(owner.id, photoUrl).c;

  broadcast('photo_activity', { alias: owner.alias, photoUrl, commentCount });
  res.status(201).json({ comment, commentCount });
});

// ---------- TOP LATIDOS GLOBAL (100K+ READY) ----------
app.get('/api/ranking', (req, res) => {
  const tab = req.query.tab === 'rising' ? 'rising' : 'ranked';
  const q = String(req.query.q || '').trim().toLowerCase().replace(/^@+/, '');
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(5, Number(req.query.limit || 20)));
  const offset = (page - 1) * limit;

  const isRankedFlag = tab === 'ranked' ? 1 : 0;
  const whereParts = ['is_ranked = ?'];
  const params = [isRankedFlag];

  if (req.user) {
    whereParts.push(
      'id NOT IN (SELECT blocked_id FROM user_blocks WHERE blocker_id = ? UNION SELECT blocker_id FROM user_blocks WHERE blocked_id = ?)'
    );
    params.push(req.user.id, req.user.id);
  }
  if (q) {
    const like = `%${q}%`;
    whereParts.push('(lower(alias) LIKE ? OR lower(display_name) LIKE ? OR lower(city) LIKE ?)');
    params.push(like, like, like);
  }

  const whereSql = `WHERE ${whereParts.join(' AND ')}`;
  const total = db.prepare(`SELECT COUNT(*) AS c FROM users ${whereSql}`).get(...params).c;
  const rows = db
    .prepare(`SELECT * FROM users ${whereSql} ORDER BY gifts_received DESC, followers_count DESC, id ASC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  res.json({
    tab,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    items: rows.map((r) => sanitizeUser(r)),
  });
});

// ---------- INSTAGRAM-STYLE PARTICIPANT FEED (ALL HEARTS + 1-2 PHOTOS + LIVE PROGRESS) ----------
app.get('/api/feed', (req, res) => {
  const filter = ['all', 'closest', 'top', 'new'].includes(req.query.filter) ? req.query.filter : 'all';
  const q = String(req.query.q || '').trim().toLowerCase().replace(/^@+/, '');
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(30, Math.max(6, Number(req.query.limit || 12)));
  const offset = (page - 1) * limit;

  const whereParts = [];
  const params = [];

  if (req.user) {
    whereParts.push(
      'id NOT IN (SELECT blocked_id FROM user_blocks WHERE blocker_id = ? UNION SELECT blocker_id FROM user_blocks WHERE blocked_id = ?)'
    );
    params.push(req.user.id, req.user.id);
  }

  if (filter === 'closest') {
    whereParts.push('is_ranked = 0');
  } else if (filter === 'top') {
    whereParts.push('is_ranked = 1');
  }

  if (q) {
    const like = `%${q}%`;
    whereParts.push('(lower(alias) LIKE ? OR lower(display_name) LIKE ? OR lower(city) LIKE ?)');
    params.push(like, like, like);
  }

  const whereSql = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';
  let orderSql = 'ORDER BY gifts_received DESC, followers_count DESC, id DESC';
  if (filter === 'closest') {
    orderSql = 'ORDER BY gifts_received DESC, followers_count DESC, id DESC';
  } else if (filter === 'new') {
    orderSql = 'ORDER BY id DESC';
  }

  const total = db.prepare(`SELECT COUNT(*) AS c FROM users ${whereSql}`).get(...params).c;
  const rows = db
    .prepare(`SELECT * FROM users ${whereSql} ${orderSql} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  const storyRows =
    page === 1
      ? req.user
        ? db
            .prepare(
              `SELECT * FROM users
               WHERE id NOT IN (SELECT blocked_id FROM user_blocks WHERE blocker_id = ? UNION SELECT blocker_id FROM user_blocks WHERE blocked_id = ?)
               ORDER BY is_ranked DESC, gifts_received DESC, id DESC LIMIT 14`
            )
            .all(req.user.id, req.user.id)
        : db.prepare('SELECT * FROM users ORDER BY is_ranked DESC, gifts_received DESC, id DESC LIMIT 14').all()
      : [];

  const myFollows = new Set();
  if (req.user) {
    db.prepare('SELECT following_id FROM follows WHERE follower_id = ?')
      .all(req.user.id)
      .forEach((f) => myFollows.add(f.following_id));
  }

  const mapFeedUser = (row) => {
    const u = sanitizeUser(row);
    const meta = buildPhotosMeta(row, req.user);
    const rawPhotos = Array.isArray(u.gallery) ? u.gallery.filter(Boolean) : [];
    const chosen = rawPhotos.slice(0, 2);
    if (chosen.length === 0 && u.avatarUrl) {
      chosen.push(u.avatarUrl);
    }
    const feedPhotos = chosen.map((url) => ({
      url,
      mediaType: meta[url]?.mediaType || (isVideoGalleryUrl(url) ? 'reel' : 'photo'),
      posterUrl: meta[url]?.posterUrl || '',
      filterName: meta[url]?.filterName || 'normal',
      caption: meta[url]?.caption || '',
      likeCount: meta[url]?.likeCount || 0,
      commentCount: meta[url]?.commentCount || 0,
      likedByMe: Boolean(meta[url]?.likedByMe),
    }));
    const pct = Math.min(100, Math.round((Number(u.giftsReceived || 0) / config.HEART_GOAL) * 100));
    return {
      ...u,
      heartPercent: Number(u.progressPct ?? pct),
      heartGoal: config.HEART_GOAL,
      feedPhotos,
      totalGalleryCount: rawPhotos.length,
      isFollowing: req.user ? myFollows.has(row.id) : false,
      isMe: req.user ? req.user.id === row.id : false,
    };
  };

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    filter,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasMore: offset + rows.length < total,
    stories: storyRows.map((r) => {
      const s = sanitizeUser(r);
      const pct = Math.min(100, Math.round((Number(s.giftsReceived || 0) / config.HEART_GOAL) * 100));
      return {
        alias: s.alias,
        displayName: s.displayName,
        avatarUrl: s.avatarUrl,
        giftsReceived: s.giftsReceived,
        heartPercent: Number(s.progressPct ?? pct),
        isRanked: s.isRanked,
        rankPosition: s.rankPosition,
      };
    }),
    items: rows.map(mapFeedUser),
  });
});

// ---------- FIRST FREE GIFT ----------
app.post('/api/gifts/send-free', requireAuth, async (req, res) => {
  try {
    if (!req.user.verified) {
      return res.status(403).json({ error: 'Primero confirma tu cuenta con el código enviado a tu correo.' });
    }
    if (!req.user.free_gift_available) {
      return res.status(400).json({ error: 'Ya usaste tu primer regalo gratis. Compra obsequios o un paquete con descuento.' });
    }

    const recipient = db.prepare('SELECT * FROM users WHERE alias = ?').get(normalizeAlias(req.body.recipientAlias));
    if (!recipient) return res.status(404).json({ error: 'No encontramos a ese participante.' });
    if (recipient.id === req.user.id) {
      return res.status(400).json({ error: 'Tu primer regalo gratis debe enviarse a otro participante.' });
    }
    if (isBlockedBetween(req.user.id, recipient.id)) {
      return res.status(403).json({ error: 'No puedes enviar obsequios a este perfil debido a un bloqueo activo.' });
    }

    const gift = db.prepare('SELECT * FROM gifts_catalog WHERE slug = ?').get(String(req.body.giftSlug || 'rosa-eterna'));
    if (!gift) return res.status(400).json({ error: 'Regalo no válido.' });

    db.prepare('UPDATE users SET free_gift_available = 0 WHERE id = ?').run(req.user.id);

    const credited = await creditGiftsToRecipient({
      senderUser: req.user,
      senderName: req.user.display_name,
      recipientId: recipient.id,
      gift,
      quantity: 1,
      message: String(req.body.message || '').trim().slice(0, 180),
      isAnonymous: Boolean(req.body.isAnonymous),
      isFreeGift: true,
      paymentId: null,
    });

    const refreshedMe = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    res.json({ ok: true, gift, me: sanitizeUser(refreshedMe, { includePrivate: true }), ...credited });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- SEND OR SAVE GIFT INSTANTLY USING PREPAID PACKAGE CREDITS ----------
app.post('/api/gifts/send-with-credits', requireAuth, async (req, res) => {
  try {
    const rawDelivery = String(req.body.deliveryMode || 'send_other').trim();
    const deliveryMode = ['send_other', 'keep_inventory', 'self_heart'].includes(rawDelivery)
      ? rawDelivery
      : 'send_other';
    const qty = Math.max(1, Math.min(200, Number(req.body.quantity || 1)));
    const currentCredits = Number(req.user.gift_credits || 0);
    if (currentCredits < qty) {
      return res.status(400).json({
        error: `Tienes ${currentCredits} obsequios en tu saldo. Necesitas ${qty} (puedes recargar un paquete con hasta 20% OFF).`,
      });
    }

    const gift = db.prepare('SELECT * FROM gifts_catalog WHERE slug = ?').get(String(req.body.giftSlug || 'rosa-eterna'));
    if (!gift) return res.status(400).json({ error: 'Regalo no válido.' });

    if (deliveryMode === 'keep_inventory') {
      db.prepare('UPDATE users SET gift_credits = gift_credits - ? WHERE id = ?').run(qty, req.user.id);
      const inventory = addGiftToInventory(req.user.id, gift.slug, qty);
      const inventoryTotal = inventory.reduce((s, i) => s + Number(i.quantity || 0), 0);
      const pendingInventory = getPendingInventoryOrders(req.user.id);
      const pendingInventoryTotal = pendingInventory.reduce((s, i) => s + Number(i.quantity || 0), 0);
      const refreshedMe = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
      return res.json({
        ok: true,
        deliveryMode,
        gift,
        usedCredits: qty,
        inventory,
        inventoryTotal,
        pendingInventory,
        pendingInventoryTotal,
        me: sanitizeUser(refreshedMe, { includePrivate: true }),
      });
    }

    let recipient = req.user;
    if (deliveryMode === 'send_other') {
      recipient = db.prepare('SELECT * FROM users WHERE alias = ?').get(normalizeAlias(req.body.recipientAlias));
      if (!recipient) return res.status(404).json({ error: 'Participante destino no encontrado.' });
      if (isBlockedBetween(req.user.id, recipient.id)) {
        return res.status(403).json({ error: 'No puedes enviar obsequios a este perfil debido a un bloqueo activo.' });
      }
    }

    db.prepare('UPDATE users SET gift_credits = gift_credits - ? WHERE id = ?').run(qty, req.user.id);

    const credited = await creditGiftsToRecipient({
      senderUser: req.user,
      senderName: req.user.display_name,
      recipientId: recipient.id,
      gift,
      quantity: qty,
      message: String(req.body.message || '').trim().slice(0, 180),
      isAnonymous: deliveryMode === 'self_heart' ? false : Boolean(req.body.isAnonymous),
      isFreeGift: false,
      paymentId: null,
    });

    const refreshedMe = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    res.json({
      ok: true,
      deliveryMode,
      gift,
      usedCredits: qty,
      me: sanitizeUser(refreshedMe, { includePrivate: true }),
      ...credited,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- BUY DISCOUNTED GIFT PACKAGES (10 / 20 / 50 / 100) ----------
app.post('/api/packages/checkout', requireAuth, upload.single('receipt'), async (req, res) => {
  try {
    const pkgSlug = String(req.body.packageSlug || '');
    const pkg = config.GIFT_PACKAGES.find((p) => p.slug === pkgSlug);
    if (!pkg) return res.status(400).json({ error: 'Paquete de obsequios no válido.' });

    const method = String(req.body.method || '');
    const network = String(req.body.network || '').trim();
    const referenceCode = String(req.body.referenceCode || '').trim().slice(0, 120);
    const instantSandbox = false;

    if (!['pago_movil', 'binance_usdt'].includes(method)) {
      return res.status(400).json({
        error:
          method === 'card_usd'
            ? 'Los pagos con tarjeta requieren una pasarela oficial conectada. Usa Pago Móvil o Binance USDT.'
            : 'Selecciona un método de pago válido.',
      });
    }
    if (method === 'pago_movil' && referenceCode.length < 4) {
      return res.status(400).json({ error: 'Ingresa la referencia de tu Pago Móvil.' });
    }
    if (method === 'binance_usdt') {
      const minBinanceUsd = config.PAYMENTS.binance.minUsd;
      if (pkg.priceUsd < minBinanceUsd) {
        return res.status(400).json({
          error: `Los pagos por Binance USDT están disponibles a partir de $${minBinanceUsd.toFixed(2).replace('.', ',')} USD. Usa Pago Móvil (Bs. BCV) o elige un paquete desde $${minBinanceUsd.toFixed(2).replace('.', ',')} USD.`,
        });
      }
      const targetNet = network === 'TRC20' ? 'TRC20' : 'BEP20';
      const currentSettings = getAllSettings();
      const targetWallet = targetNet === 'TRC20' ? currentSettings.binanceTrc20 : currentSettings.binanceBep20;
      if (!isRealBinanceWallet(targetWallet, targetNet)) {
        return res.status(400).json({
          error: `La billetera oficial USDT (${targetNet}) está en activación. Usa Pago Móvil por ahora.`,
        });
      }
      if (referenceCode.length < 4) {
        return res.status(400).json({ error: 'Ingresa el TxID o referencia de tu transferencia USDT.' });
      }
    }

    const exchangeRate = getCurrentBcvInfo().rate;
    const amountUsd = pkg.priceUsd;
    const amountBs = Math.round(amountUsd * exchangeRate * 100) / 100;
    const orderCode = `PKG-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const receiptUrl = req.file ? `/assets/uploads/${req.file.filename}` : '';
    const safeRef = referenceCode;

    const insertedPkg = db.prepare(
      `INSERT INTO payments (
        order_code, order_type, package_slug, user_id, payer_email, recipient_user_id,
        gift_slug, quantity, amount_usd, amount_bs, exchange_rate, method, network,
        reference_code, receipt_url, status, verified_at
      ) VALUES (?, 'package', ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL)`
    ).run(
      orderCode,
      pkg.slug,
      req.user.id,
      req.user.email,
      req.user.id,
      pkg.credits,
      amountUsd,
      amountBs,
      exchangeRate,
      method,
      network || (method === 'pago_movil' ? 'PAGO_MOVIL_PERSONAL' : 'BEP20'),
      safeRef,
      receiptUrl
    );

    const paymentId = Number(insertedPkg.lastInsertRowid);
    const agentResult = await runPaymentVerificationAgent({
      paymentId,
      orderCode,
      method,
      network: network || 'BEP20',
      referenceCode: safeRef,
      expectedUsd: amountUsd,
      expectedBs: amountBs,
      receiptAbsPath: req.file?.path || '',
      instantSandbox,
    });

    const autoApprove = Boolean(agentResult.autoApprove);
    const status = autoApprove ? 'approved' : 'pending';

    if (autoApprove) {
      db.prepare("UPDATE payments SET status = 'approved', verified_at = datetime('now') WHERE id = ?").run(paymentId);
      db.prepare('UPDATE users SET gift_credits = gift_credits + ? WHERE id = ?').run(pkg.credits, req.user.id);
    }

    const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

    await sendPseudoEmail({
      to: req.user.email,
      subject: autoApprove
        ? `💎 ¡${pkg.name} acreditado! +${pkg.credits} obsequios en tu saldo`
        : `⏳ Orden ${orderCode} (${pkg.name}) en verificación IA`,
      preheader: `Ahorraste ${pkg.discountPct}% ($${pkg.savingsUsd.toFixed(2)} USD)`,
      bodyHtml: `
        <h2 style="margin:0 0 12px;color:#E11D48;font-family:sans-serif;">${pkg.name} (${pkg.credits} obsequios)</h2>
        <p><strong>Orden:</strong> ${orderCode}</p>
        <p><strong>Descuento aplicado:</strong> ${pkg.discountPct}% OFF (ahorraste $${pkg.savingsUsd.toFixed(2)} USD)</p>
        <p><strong>Total:</strong> $${amountUsd.toFixed(2)} USD ${method === 'pago_movil' ? `(Bs. ${amountBs.toLocaleString('es-VE', { minimumFractionDigits: 2 })} a tasa BCV ${exchangeRate.toFixed(2)})` : ''}</p>
        <p><strong>Dictamen Agente IA:</strong> ${agentResult.reasoning}</p>
        <p><strong>Saldo actual disponible:</strong> ${updatedUser.gift_credits} obsequios.</p>
        <p style="font-size:12px;color:#66585D;">🔒 Pago único seguro: Lati2 no guarda tarjetas ni métodos de pago.</p>
      `,
      textBody: `Orden ${orderCode}: ${pkg.name} (+${pkg.credits} obsequios). Estado: ${status}. ${agentResult.reasoning}`,
    });

    res.status(201).json({
      ok: true,
      orderCode,
      status,
      package: pkg,
      amountUsd,
      amountBs,
      exchangeRate,
      paymentStored: false,
      agentVerdict: agentResult,
      me: sanitizeUser(updatedUser, { includePrivate: true }),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- DIRECT GIFT CHECKOUT (ONE-TIME PAYMENT + AI AGENT VERIFIER + DELIVERY CHOICE) ----------
app.post('/api/payments/checkout', upload.single('receipt'), async (req, res) => {
  try {
    const rawDelivery = String(req.body.deliveryMode || 'send_other').trim();
    const deliveryMode = ['send_other', 'keep_inventory', 'self_heart'].includes(rawDelivery)
      ? rawDelivery
      : 'send_other';
    const recipientAlias = normalizeAlias(req.body.recipientAlias);
    const giftSlug = String(req.body.giftSlug || '');
    let quantity = Math.max(1, Math.min(5000, Math.floor(Number(req.body.quantity || 1))));
    const rawCustomUsd = Number(String(req.body.customAmountUsd || '').replace(',', '.'));
    const hasCustomUsd = Number.isFinite(rawCustomUsd) && rawCustomUsd >= 1 && rawCustomUsd <= 50000;
    const method = String(req.body.method || '');
    const network = String(req.body.network || '').trim();
    const referenceCode = String(req.body.referenceCode || '').trim().slice(0, 120);
    const senderName = String(req.body.senderName || req.user?.display_name || '').trim().slice(0, 60);
    const payerEmail = String(req.body.payerEmail || req.user?.email || '').trim().toLowerCase();
    const message = String(req.body.message || '').trim().slice(0, 180);
    const isAnonymous = req.body.isAnonymous === true || req.body.isAnonymous === 'true';
    const instantSandbox = false;

    if (!['pago_movil', 'binance_usdt'].includes(method)) {
      return res.status(400).json({
        error:
          method === 'card_usd'
            ? 'Los pagos con tarjeta requieren una pasarela oficial conectada. Usa Pago Móvil o Binance USDT.'
            : 'Selecciona un método de pago válido.',
      });
    }

    let recipient = null;
    if (deliveryMode === 'keep_inventory' || deliveryMode === 'self_heart') {
      if (!req.user) {
        return res.status(401).json({ error: 'Inicia sesión para guardar regalos en tu inventario o enviarlos a tu propio corazón.' });
      }
      recipient = req.user;
    } else {
      recipient = db.prepare('SELECT * FROM users WHERE alias = ?').get(recipientAlias);
      if (!recipient) return res.status(404).json({ error: 'Participante destino no encontrado.' });
      if (req.user && isBlockedBetween(req.user.id, recipient.id)) {
        return res.status(403).json({ error: 'No puedes enviar obsequios a este perfil debido a un bloqueo activo.', blocked: true });
      }
    }

    const gift = db.prepare('SELECT * FROM gifts_catalog WHERE slug = ?').get(giftSlug);
    if (!gift) return res.status(400).json({ error: 'Regalo no encontrado.' });

    let amountUsd = Math.round(gift.price_usd * quantity * 100) / 100;
    if (hasCustomUsd) {
      amountUsd = Math.round(rawCustomUsd * 100) / 100;
      quantity = Math.max(1, Math.min(5000, Math.round(amountUsd / Math.max(1, Number(gift.price_usd || 1)))));
    }
    const exchangeRate = getCurrentBcvInfo().rate;
    const amountBs = Math.round(amountUsd * exchangeRate * 100) / 100;

    if (method === 'pago_movil' && referenceCode.length < 4) {
      return res.status(400).json({ error: 'Ingresa el número de referencia de tu Pago Móvil.' });
    }
    if (method === 'binance_usdt') {
      const minBinanceUsd = config.PAYMENTS.binance.minUsd;
      if (amountUsd < minBinanceUsd) {
        return res.status(400).json({
          error: `Los pagos por Binance USDT están disponibles a partir de $${minBinanceUsd.toFixed(2).replace('.', ',')} USD. Usa Pago Móvil (Bs. BCV) o aumenta tu compra a $${minBinanceUsd.toFixed(2).replace('.', ',')} USD o más.`,
        });
      }
      const targetNet = network === 'TRC20' ? 'TRC20' : 'BEP20';
      const currentSettings = getAllSettings();
      const targetWallet = targetNet === 'TRC20' ? currentSettings.binanceTrc20 : currentSettings.binanceBep20;
      if (!isRealBinanceWallet(targetWallet, targetNet)) {
        return res.status(400).json({
          error: `La billetera oficial USDT (${targetNet}) está en activación. Usa Pago Móvil por ahora.`,
        });
      }
      if (referenceCode.length < 4) {
        return res.status(400).json({ error: 'Ingresa el hash TxID de tu transferencia USDT.' });
      }
    }

    const orderCode = `LAT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const receiptUrl = req.file ? `/assets/uploads/${req.file.filename}` : '';
    const safeReference = referenceCode;

    const insertPay = db
      .prepare(
        `INSERT INTO payments (
          order_code, order_type, delivery_mode, user_id, payer_email, recipient_user_id, gift_slug, quantity,
          amount_usd, amount_bs, exchange_rate, method, network, reference_code,
          receipt_url, message, is_anonymous, status, verified_at
        ) VALUES (?, 'gift', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL)`
      )
      .run(
        orderCode,
        deliveryMode,
        req.user?.id || null,
        payerEmail,
        recipient.id,
        gift.slug,
        quantity,
        amountUsd,
        amountBs,
        exchangeRate,
        method,
        network || (method === 'pago_movil' ? 'PAGO_MOVIL_PERSONAL' : 'BEP20'),
        safeReference,
        receiptUrl,
        message,
        isAnonymous ? 1 : 0
      );

    const paymentId = Number(insertPay.lastInsertRowid);
    const agentResult = await runPaymentVerificationAgent({
      paymentId,
      orderCode,
      method,
      network: network || 'BEP20',
      referenceCode: safeReference,
      expectedUsd: amountUsd,
      expectedBs: amountBs,
      receiptAbsPath: req.file?.path || '',
      instantSandbox,
    });

    const autoApprove = Boolean(agentResult.autoApprove);
    const status = autoApprove ? 'approved' : 'pending';
    let credited = null;
    let inventoryData = null;

    if (autoApprove) {
      db.prepare("UPDATE payments SET status = 'approved', verified_at = datetime('now') WHERE id = ?").run(paymentId);
      if (deliveryMode === 'keep_inventory' && req.user) {
        addGiftToInventory(req.user.id, gift.slug, quantity);
        inventoryData = getUserInventory(req.user.id);
        createUserNotification({
          userId: req.user.id,
          type: 'inventory',
          title: `${gift.emoji} Guardado en tu inventario`,
          body: `${quantity} × ${gift.name} listo para usar en tu corazón o enviarlo cuando quieras.`,
        });
      } else {
        credited = await creditGiftsToRecipient({
          senderUser: req.user,
          senderName: deliveryMode === 'self_heart' ? req.user.display_name : senderName || 'Admirador',
          recipientId: recipient.id,
          gift,
          quantity,
          message: deliveryMode === 'self_heart' ? (message || 'Auto-regalo para mi corazón') : message,
          isAnonymous: deliveryMode === 'self_heart' ? false : isAnonymous,
          isFreeGift: false,
          paymentId,
        });
      }
    }

    const destLabel =
      deliveryMode === 'keep_inventory'
        ? 'tu Inventario Lati2'
        : deliveryMode === 'self_heart'
          ? 'tu propio corazón'
          : `@${recipient.alias}`;

    if (payerEmail) {
      await sendPseudoEmail({
        to: payerEmail,
        subject: autoApprove
          ? `✅ Recibo #${orderCode} — ${quantity} × ${gift.name} acreditado en ${destLabel}`
          : `⏳ Recibo #${orderCode} en verificación IA`,
        preheader: `${quantity}x ${gift.name} por $${amountUsd.toFixed(2)} USD`,
        bodyHtml: `
          <h2 style="margin:0 0 12px;font-family:sans-serif;color:#E11D48;">Comprobante ${orderCode}</h2>
          <p><strong>Obsequio:</strong> ${quantity} × ${gift.name} → <strong>${destLabel}</strong></p>
          <p><strong>Total:</strong> $${amountUsd.toFixed(2)} USD ${method === 'pago_movil' ? `(Bs. ${amountBs.toLocaleString('es-VE', { minimumFractionDigits: 2 })} a tasa BCV ${exchangeRate.toFixed(2)})` : ''}</p>
          <p><strong>Agente Verificador IA:</strong> ${agentResult.reasoning}</p>
          <p style="font-size:12px;color:#66585D;">🔒 Pago único seguro: ningún dato de tarjeta fue guardado.</p>
        `,
        textBody: `Orden ${orderCode}: ${quantity}x ${gift.name} → ${destLabel}. Estado: ${status}. ${agentResult.reasoning}`,
      });
    }

    const invList = req.user && deliveryMode === 'keep_inventory' ? (Array.isArray(inventoryData) ? inventoryData : getUserInventory(req.user.id)) : null;
    const invTotal = invList ? invList.reduce((s, it) => s + Number(it.quantity || 0), 0) : null;
    const pendingInv = req.user && deliveryMode === 'keep_inventory' ? getPendingInventoryOrders(req.user.id) : null;
    const pendingInvTotal = pendingInv ? pendingInv.reduce((s, it) => s + Number(it.quantity || 0), 0) : null;
    const unreadNotifications = req.user
      ? db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id).c
      : null;

    res.status(201).json({
      ok: true,
      orderCode,
      status,
      deliveryMode,
      amountUsd,
      amountBs,
      exchangeRate,
      method,
      paymentStored: false,
      agentVerdict: agentResult,
      credited,
      inventory: invList,
      inventoryTotal: invTotal,
      pendingInventory: pendingInv,
      pendingInventoryTotal: pendingInvTotal,
      unreadNotifications,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Error procesando el pago.' });
  }
});

// ---------- REAL-TIME BANK CREDIT WEBHOOK (SAFE AUTO-APPROVAL WITHOUT BANK PASSWORD) ----------
app.post('/api/agent/bank-notification', async (req, res) => {
  try {
    const secret = process.env.BANK_WEBHOOK_SECRET || '';
    const provided = req.headers['x-bank-webhook-secret'] || '';
    const isAuthedAdmin = Boolean(req.user?.is_admin);
    if (!isAuthedAdmin && (!secret || provided !== secret)) {
      return res.status(403).json({ error: 'Webhook no autorizado. Configura BANK_WEBHOOK_SECRET o inicia sesión como Admin.' });
    }

    const bank = String(req.body.bank || 'Pago Móvil').trim().slice(0, 60);
    const referenceCode = String(req.body.referenceCode || '').replace(/\D/g, '').slice(0, 30);
    const amountBs = Number(req.body.amountBs || 0);
    const senderPhone = String(req.body.senderPhone || '').trim().slice(0, 24);
    const rawText = String(req.body.rawText || '').slice(0, 500);

    if (referenceCode.length < 4 || !Number.isFinite(amountBs) || amountBs <= 0) {
      return res.status(400).json({ error: 'Se requiere referenceCode (mín. 4 dígitos) y amountBs válido.' });
    }

    const ins = db
      .prepare('INSERT INTO bank_credit_inbox (bank, reference_code, amount_bs, sender_phone, raw_text) VALUES (?, ?, ?, ?, ?)')
      .run(bank, referenceCode, amountBs, senderPhone, rawText);
    const inboxId = Number(ins.lastInsertRowid);

    // Automatically match any pending Pago Móvil order with same reference suffix & BCV amount
    const last4 = referenceCode.slice(-4);
    const pending = db
      .prepare(
        `SELECT * FROM payments
         WHERE method = 'pago_movil' AND status = 'pending'
           AND (reference_code = ? OR reference_code LIKE ?)
         ORDER BY id DESC LIMIT 5`
      )
      .all(referenceCode, `%${last4}`);

    let matchedOrder = null;
    for (const p of pending) {
      const diff = Math.abs(Number(p.amount_bs) - amountBs);
      if (diff <= Math.max(5, Number(p.amount_bs) * 0.015)) {
        db.prepare("UPDATE payments SET status = 'approved', verified_at = datetime('now') WHERE id = ?").run(p.id);
        db.prepare('UPDATE bank_credit_inbox SET matched_payment_id = ? WHERE id = ?').run(p.id, inboxId);

        if (p.order_type === 'package') {
          db.prepare('UPDATE users SET gift_credits = gift_credits + ? WHERE id = ?').run(p.quantity, p.user_id);
        } else if (p.delivery_mode === 'keep_inventory' && p.user_id) {
          addGiftToInventory(p.user_id, p.gift_slug, p.quantity);
          createUserNotification({
            userId: p.user_id,
            type: 'inventory',
            title: '🎁 Obsequio acreditado en tu inventario',
            body: `Tu pago ${p.order_code} fue verificado. Ya puedes usar o regalar tus ${p.quantity} obsequios.`,
          });
        } else {
          const gift = db.prepare('SELECT * FROM gifts_catalog WHERE slug = ?').get(p.gift_slug);
          const senderUser = p.user_id ? db.prepare('SELECT * FROM users WHERE id = ?').get(p.user_id) : null;
          if (gift) {
            await creditGiftsToRecipient({
              senderUser,
              senderName: senderUser?.display_name || 'Participante Verificado',
              recipientId: p.recipient_user_id,
              gift,
              quantity: p.quantity,
              message: p.message,
              isAnonymous: Boolean(p.is_anonymous),
              isFreeGift: false,
              paymentId: p.id,
            });
          }
        }
        matchedOrder = p.order_code;
        break;
      }
    }

    res.status(201).json({
      ok: true,
      inboxId,
      autoMatchedOrder: matchedOrder,
      message: matchedOrder
        ? `¡Abono bancario verificado y orden ${matchedOrder} aprobada automáticamente!`
        : 'Abono bancario registrado en el Agente IA; se acreditará apenas el usuario registre su referencia.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- PSEUDO-EMAIL OUTBOX (STRICT PRIVACY: AUTH ONLY & ZERO OTP LEAKS) ----------
app.get('/api/emails/outbox', (req, res) => {
  if (!req.user) {
    return res.json({ emails: [] });
  }
  let rows = [];
  if (req.user.is_admin) {
    rows = db
      .prepare(
        `SELECT id, from_address, to_address, subject, provider, status, created_at,
                CASE
                  WHEN subject LIKE '%Código de recuperación%' OR subject LIKE '%[SMS] Código de recuperación%'
                    THEN 'Código confidencial enviado por correo electrónico (oculto por seguridad).'
                  ELSE text_body
                END AS text_body
         FROM emails_log
         ORDER BY id DESC LIMIT 35`
      )
      .all();
  } else {
    rows = db
      .prepare(
        `SELECT id, from_address, to_address, subject, provider, status, created_at,
                CASE
                  WHEN subject LIKE '%Código de recuperación%' OR subject LIKE '%[SMS] Código de recuperación%'
                    THEN 'Código confidencial enviado por correo electrónico (oculto por seguridad).'
                  ELSE text_body
                END AS text_body
         FROM emails_log
         WHERE lower(to_address) = ?
         ORDER BY id DESC LIMIT 20`
      )
      .all(req.user.email.toLowerCase());
  }
  res.json({ emails: rows });
});

// ---------- ADMIN: PAYMENTS, AI AGENT, SECURITY SENTINEL, 24H AUDIT & DRIVE BACKUP ----------
app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  const payments = db
    .prepare(
      `SELECT p.*, u.alias AS recipient_alias, u.display_name AS recipient_name,
              COALESCE(g.name, p.package_slug) AS item_name
       FROM payments p
       LEFT JOIN users u ON u.id = p.recipient_user_id
       LEFT JOIN gifts_catalog g ON g.slug = p.gift_slug
       ORDER BY CASE WHEN p.status = 'pending' THEN 0 ELSE 1 END, p.id DESC
       LIMIT 50`
    )
    .all();

  const totals = db
    .prepare(
      `SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(CASE WHEN status = 'approved' THEN amount_usd ELSE 0 END), 0) AS revenue_usd,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) AS pending_count
       FROM payments`
    )
    .get();

  const drive = await getDriveStatus();
  const security = getSecurityOverview();
  const paymentAgent = getAgentDashboardData();
  const bcvInfo = getCurrentBcvInfo();

  res.json({ settings: getAllSettings(), bcvInfo, totals, payments, drive, security, paymentAgent });
});

app.post('/api/admin/payments/:id/approve', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(id);
    if (!payment || payment.status !== 'pending') {
      return res.status(400).json({ error: 'Orden no disponible para aprobación.' });
    }

    db.prepare("UPDATE payments SET status = 'approved', verified_at = datetime('now') WHERE id = ?").run(id);

    if (payment.order_type === 'package') {
      db.prepare('UPDATE users SET gift_credits = gift_credits + ? WHERE id = ?').run(payment.quantity, payment.user_id);
      return res.json({ ok: true, orderType: 'package', creditsAdded: payment.quantity });
    }

    if (payment.delivery_mode === 'keep_inventory' && payment.user_id) {
      addGiftToInventory(payment.user_id, payment.gift_slug, payment.quantity);
      createUserNotification({
        userId: payment.user_id,
        type: 'inventory',
        title: '🎁 Obsequio acreditado en tu inventario',
        body: `Tu orden ${payment.order_code} fue aprobada. Ya tienes ${payment.quantity} obsequio(s) listos.`,
      });
      return res.json({ ok: true, orderType: 'inventory', quantity: payment.quantity });
    }

    const gift = db.prepare('SELECT * FROM gifts_catalog WHERE slug = ?').get(payment.gift_slug);
    const senderUser = payment.user_id ? db.prepare('SELECT * FROM users WHERE id = ?').get(payment.user_id) : null;
    const credited = await creditGiftsToRecipient({
      senderUser,
      senderName: senderUser?.display_name || 'Participante Verificado',
      recipientId: payment.recipient_user_id,
      gift,
      quantity: payment.quantity,
      message: payment.message,
      isAnonymous: Boolean(payment.is_anonymous),
      isFreeGift: false,
      paymentId: payment.id,
    });
    res.json({ ok: true, orderType: 'gift', credited });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/payments/:id/reject', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(id);
  if (!payment || payment.status !== 'pending') {
    return res.status(400).json({ error: 'Orden no disponible para rechazo.' });
  }
  db.prepare("UPDATE payments SET status = 'rejected', verified_at = datetime('now') WHERE id = ?").run(id);
  res.json({ ok: true });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const map = {
    brandName: 'brand_name',
    bcvRate: 'bcv_rate',
    pagoMovilBank: 'pago_movil_bank',
    pagoMovilPhone: 'pago_movil_phone',
    pagoMovilId: 'pago_movil_id',
    pagoMovilHolder: 'pago_movil_holder',
    binancePayId: 'binance_pay_id',
    binanceTrc20: 'binance_trc20',
    binanceBep20: 'binance_bep20',
    mailFromName: 'mail_from_name',
    mailFromAddress: 'mail_from_address',
    supportNotifyEmail: 'support_notify_email',
  };
  for (const [bodyKey, dbKey] of Object.entries(map)) {
    if (req.body[bodyKey] !== undefined) {
      setSetting(dbKey, String(req.body[bodyKey]).trim());
    }
  }
  res.json({ ok: true, settings: getAllSettings() });
});

// ============================================================================
// DYNAMIC AI GIFT MESSAGE GENERATOR (Cards, Letters, Poems & Every Gift!)
// ============================================================================
const AI_GIFT_POOLS = {
  motivador: [
    'Nunca dudes de la luz que tienes: cada paso que das inspira a más personas de las que imaginas.',
    'Tu energía y disciplina te están llevando exactamente a donde mereces brillar. ¡Sigue imparable!',
    'Que este detalle te recuerde que lo mejor de tu historia apenas está comenzando.',
    'Cuando alguien trabaja con el corazón, los resultados llegan solos. ¡Vas directo a la cima!',
    'Hoy celebro tu constancia, tu vibra bonita y todo lo grande que estás construyendo.',
    'Cree siempre en tu talento: tienes algo único que no se parece a nadie más.',
    'Cada día sumas motivos para sentirte orgulloso/a de quién eres. ¡No te detengas nunca!',
    'Tu actitud convierte cualquier reto en victoria. Aquí tienes un latido extra de impulso.',
    'El mundo necesita más personas auténticas como tú. ¡Sigue brillando sin miedo!',
    'Paso a paso, sueño a sueño: estás haciendo que lo increíble parezca fácil.',
  ],
  romantico: [
    'Hay perfiles que se ven y personas que se quedan en la mente… tú iluminas todo en segundos.',
    'Si los latidos hablaran, este llevaría tu nombre escrito en cada pulso.',
    'Entre miles de historias, tu sonrisa siempre encuentra la manera de robarse el protagonismo.',
    'Te envío este detalle con un latido sincero: haces que el día se sienta mucho más bonito.',
    'No hacía falta una fecha especial para recordarte lo increíble y especial que eres.',
    'Hay miradas que encienden chispas y personas como tú que encienden constelaciones enteras.',
    'Un pequeño gesto para alguien que merece recibir cosas hermosas todos los días.',
    'Que este obsequio te saque esa sonrisa que hace que todo valga la pena.',
    'Llevas una magia sutil que atrapa sin esfuerzo. ¡Qué gusto coincidir contigo en Lati2!',
    'Si pudiera elegir un lugar favorito hoy, sería justo donde estés sonriendo.',
  ],
  progreso: [
    'Cada meta grande empieza con un paso valiente: este año es tuyo para crecer y conquistar.',
    'Tu evolución se nota en cada detalle. Sigue apostando por tus proyectos, ¡vas en ascenso!',
    'El éxito acompaña a quienes no se rinden cuando otros dudan. ¡Directo al Top Latidos!',
    'Que este impulso multiplique tus logros, tus metas y todas las puertas que estás abriendo.',
    'Invierte siempre en tu crecimiento: hoy siembras disciplina y mañana cosechas grandeza.',
    'Ver tu avance motiva a toda la comunidad. ¡Sigue rompiendo tus propios récords!',
    'Las grandes conquistas nacen de decisiones valientes. ¡Sigue subiendo de nivel!',
    'Tu visión clara y tu constancia ya están dando frutos. ¡A por esa cima sin límites!',
    'Que nunca te falten ideas brillantes, salud y personas que celebren cada uno de tus triunfos.',
    'Vas construyendo una versión imparable de ti mismo/a. ¡El futuro te aplaude!',
  ],
  admiracion: [
    'Admiro profundamente tu estilo, tu carisma y la autenticidad que transmites en cada publicación.',
    'Tienes una presencia magnética que destaca de forma natural. ¡Mis respetos y aplausos!',
    'Da gusto seguir a alguien con tanta clase, creatividad y buena energía.',
    'Tu contenido siempre aporta frescura y personalidad. ¡Te mereces estar en el Top Latidos!',
    'Brillas sin necesidad de copiar a nadie: tu sello personal es tu mayor superpoder.',
    'Qué elegancia y qué vibra tan genuina la tuya. ¡Sigue conquistando corazones!',
    'Pocas personas logran transmitir tanta luz a través de una pantalla. ¡Eres increíble!',
    'Este detalle es un aplauso sincero a tu talento y a todo lo que proyectas.',
  ],
  celebracion: [
    '¡A brindar por ti, por tus logros y por todas las alegrías que vienen en camino!',
    'Hoy se celebra tu vibra, tu talento y cada latido que estás sumando hacia la cima.',
    '¡Salud por tus nuevos comienzos, tus victorias recientes y todo lo bonito que viene!',
    'Que la vida te siga regalando motivos para sonreír, crecer y festejar en grande.',
    '¡Un brindis virtual por alguien que merece celebrarse hoy y siempre!',
    'Fuegos artificiales para tu corazón: ¡que este sea solo el comienzo de una racha gloriosa!',
    'Celebro tu presencia en Lati2 y te deseo éxitos multiplicados por mil.',
  ],
};

function pickFreshFallbackGiftMessage(tone, previousMessage = '') {
  const validTones = Object.keys(AI_GIFT_POOLS);
  const chosenTone = validTones.includes(tone)
    ? tone
    : validTones[crypto.randomInt(0, validTones.length)];
  const pool = AI_GIFT_POOLS[chosenTone];
  const prevClean = String(previousMessage || '').trim().toLowerCase();
  const candidates = pool.filter((m) => m.toLowerCase() !== prevClean);
  const list = candidates.length ? candidates : pool;
  return {
    tone: chosenTone,
    message: list[crypto.randomInt(0, list.length)],
  };
}

app.post('/api/gifts/ai-message', async (req, res) => {
  try {
    const giftSlug = String(req.body?.giftSlug || '').trim();
    const giftName = String(req.body?.giftName || '').trim().slice(0, 60);
    const rawTone = String(req.body?.tone || 'auto').trim().toLowerCase();
    const recipientName = String(req.body?.recipientName || '').trim().slice(0, 40);
    const previousMessage = String(req.body?.previousMessage || '').trim().slice(0, 200);

    const toneMap = {
      motivador: 'motivador e inspirador',
      romantico: 'romántico, elegante y respetuoso',
      progreso: 'de progreso personal, éxito y superación',
      admiracion: 'de admiración genuina y carisma',
      celebracion: 'festivo y de celebración',
    };
    const toneKeys = Object.keys(toneMap);
    const effectiveTone = toneMap[rawTone]
      ? rawTone
      : toneKeys[crypto.randomInt(0, toneKeys.length)];

    const geminiKey = process.env.GEMINI_API_KEY || '';
    if (geminiKey) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const prompt = `Escribe UNA sola dedicatoria breve y original en español (máximo 145 caracteres, sin comillas ni hashtags) para acompañar el obsequio "${giftName || giftSlug || 'detalle especial'}" en la red social Lati2${recipientName ? ` dirigido a ${recipientName}` : ''}. Tono: ${toneMap[effectiveTone]}. Debe ser diferente a: "${previousMessage || 'ninguno'}". Responde únicamente con el texto de la dedicatoria.`;
        const gRes = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${geminiKey}`,
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 1.05, maxOutputTokens: 80 },
            }),
            signal: controller.signal,
          }
        );
        clearTimeout(timer);
        if (gRes.ok) {
          const data = await gRes.json();
          const rawText = String(data?.candidates?.[0]?.content?.parts?.[0]?.text || '')
            .replace(/^["'«“]+|["'»”]+$/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 165);
          if (rawText.length >= 16 && rawText.toLowerCase() !== previousMessage.toLowerCase()) {
            return res.json({ ok: true, message: rawText, tone: effectiveTone, source: 'gemini-ai' });
          }
        }
      } catch {
        // Graceful fallback to curated non-repeating Spanish pool below
      }
    }

    const picked = pickFreshFallbackGiftMessage(effectiveTone, previousMessage);
    res.json({ ok: true, message: picked.message, tone: picked.tone, source: 'lati2-ai-curated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// REAL-TIME SUPPORT CHAT (Mi Cuenta -> Soporte + Email Alerts + Admin Reply)
// ============================================================================
app.get('/api/support/messages', requireAuth, (req, res) => {
  const uid = req.user.id;
  const rows = db
    .prepare(
      `SELECT id, user_id, sender_role, category, body, is_read, created_at
       FROM support_messages
       WHERE user_id = ?
       ORDER BY id ASC
       LIMIT 120`
    )
    .all(uid);
  // Mark incoming support replies as read when the user opens Soporte
  if (req.query.markRead === '1') {
    db.prepare("UPDATE support_messages SET is_read = 1 WHERE user_id = ? AND sender_role = 'support' AND is_read = 0").run(uid);
  }
  const unreadSupport = db
    .prepare("SELECT COUNT(*) AS c FROM support_messages WHERE user_id = ? AND sender_role = 'support' AND is_read = 0")
    .get(uid)?.c || 0;
  const settings = getAllSettings();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    messages: rows,
    unreadCount: unreadSupport,
    supportEmail: settings.supportNotifyEmail || settings.mailFromAddress,
    emailDeliveryReady: isRealEmailConfigured(),
  });
});

app.post('/api/support/messages', requireAuth, async (req, res) => {
  try {
    const uid = req.user.id;
    const body = String(req.body?.body || '').trim().slice(0, 800);
    const rawCat = String(req.body?.category || 'general').trim().toLowerCase();
    const category = ['pagos', 'cuenta', 'obsequios', 'reporte', 'general'].includes(rawCat)
      ? rawCat
      : 'general';
    if (!body) {
      return res.status(400).json({ error: 'Escribe tu consulta o mensaje para soporte.' });
    }

    const prevCount = db.prepare('SELECT COUNT(*) AS c FROM support_messages WHERE user_id = ?').get(uid)?.c || 0;
    const ins = db
      .prepare('INSERT INTO support_messages (user_id, sender_role, category, body, is_read) VALUES (?, ?, ?, ?, 0)')
      .run(uid, 'user', category, body);

    // First-time friendly instant acknowledgment so the user sees immediate confirmation
    let autoMsg = null;
    if (prevCount === 0) {
      const ackText =
        '¡Hola! Recibimos tu mensaje en Soporte Lati2 en tiempo real. Ya enviamos una notificación al equipo y te responderemos aquí mismo muy pronto.';
      const ackIns = db
        .prepare("INSERT INTO support_messages (user_id, sender_role, category, body, is_read) VALUES (?, 'system', ?, ?, 1)")
        .run(uid, category, ackText);
      autoMsg = db.prepare('SELECT * FROM support_messages WHERE id = ?').get(ackIns.lastInsertRowid);
    }

    const created = db.prepare('SELECT * FROM support_messages WHERE id = ?').get(ins.lastInsertRowid);
    const settings = getAllSettings();
    const targetEmail = settings.supportNotifyEmail || settings.mailFromAddress || 'notificaciones@lati2.app';

    // Real-time SSE broadcast for live support panels
    broadcast('support_event', {
      userId: uid,
      alias: req.user.alias,
      senderRole: 'user',
      category,
      messageId: created.id,
      createdAt: created.created_at,
    });

    // Notify admin in-app bell too
    const adminRow = db.prepare('SELECT id FROM users WHERE is_admin = 1 ORDER BY id ASC LIMIT 1').get();
    if (adminRow && adminRow.id !== uid) {
      createUserNotification(adminRow.id, {
        type: 'support',
        actorAlias: req.user.alias,
        actorName: req.user.display_name,
        title: `Soporte [${category.toUpperCase()}]: @${req.user.alias}`,
        body: body.slice(0, 140),
      });
    }

    // Fire-and-forget email notification to the configured Lati2 support inbox
    sendPseudoEmail({
      to: targetEmail,
      subject: `🛟 Nuevo ticket de Soporte (${category.toUpperCase()}) · @${req.user.alias}`,
      preheader: `${req.user.display_name} escribió al soporte de Lati2`,
      bodyHtml: `
        <h2 style="margin:0 0 12px;color:#161423;">Nuevo mensaje de Soporte en Tiempo Real</h2>
        <p><strong>Usuario:</strong> ${req.user.display_name} (@${req.user.alias})</p>
        <p><strong>Correo del usuario:</strong> ${req.user.email}</p>
        <p><strong>Categoría:</strong> ${category.toUpperCase()}</p>
        <blockquote style="margin:14px 0;padding:12px 16px;background:#F6F4FD;border-left:3px solid #7C3AED;border-radius:8px;">
          ${body.replace(/</g, '&lt;').replace(/\n/g, '<br>')}
        </blockquote>
        <p style="font-size:13px;color:#555;">Responde directamente desde el Panel Administrador de Lati2 (Mi Cuenta → Administración → Soporte en Tiempo Real).</p>
      `,
      textBody: `Soporte Lati2 (${category}) de @${req.user.alias} (${req.user.email}): ${body}`,
    }).catch(() => {});

    res.json({
      ok: true,
      message: created,
      autoMessage: autoMsg,
      emailNotifiedTo: targetEmail,
      emailDeliveryReady: isRealEmailConfigured(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/support', requireAdmin, (_req, res) => {
  const threads = db
    .prepare(
      `SELECT u.id AS userId, u.alias, u.display_name AS displayName, u.email, u.avatar_url AS avatarUrl,
              MAX(sm.id) AS lastMessageId,
              MAX(sm.created_at) AS lastAt,
              SUM(CASE WHEN sm.sender_role = 'user' AND sm.is_read = 0 THEN 1 ELSE 0 END) AS unreadCount
       FROM support_messages sm
       JOIN users u ON u.id = sm.user_id
       GROUP BY u.id
       ORDER BY lastMessageId DESC
       LIMIT 60`
    )
    .all();

  const detailed = threads.map((t) => {
    const msgs = db
      .prepare('SELECT id, sender_role, category, body, is_read, created_at FROM support_messages WHERE user_id = ? ORDER BY id ASC LIMIT 60')
      .all(t.userId);
    return { ...t, messages: msgs };
  });

  res.setHeader('Cache-Control', 'no-store');
  res.json({ threads: detailed });
});

app.post('/api/admin/support/:userId/reply', requireAdmin, async (req, res) => {
  try {
    const targetUid = Number(req.params.userId);
    const body = String(req.body?.body || '').trim().slice(0, 800);
    if (!targetUid || !body) {
      return res.status(400).json({ error: 'Escribe la respuesta de soporte.' });
    }
    const targetUser = db.prepare('SELECT * FROM users WHERE id = ?').get(targetUid);
    if (!targetUser) return res.status(404).json({ error: 'Usuario no encontrado.' });

    db.prepare("UPDATE support_messages SET is_read = 1 WHERE user_id = ? AND sender_role = 'user'").run(targetUid);
    const ins = db
      .prepare("INSERT INTO support_messages (user_id, sender_role, category, body, is_read) VALUES (?, 'support', 'soporte', ?, 0)")
      .run(targetUid, body);
    const reply = db.prepare('SELECT * FROM support_messages WHERE id = ?').get(ins.lastInsertRowid);

    broadcast('support_event', {
      userId: targetUid,
      alias: targetUser.alias,
      senderRole: 'support',
      messageId: reply.id,
      createdAt: reply.created_at,
    });

    createUserNotification(targetUid, {
      type: 'support',
      actorAlias: 'soporte_lati2',
      actorName: 'Soporte Lati2',
      title: 'Respuesta de Soporte Lati2',
      body: body.slice(0, 140),
    });

    sendPseudoEmail({
      to: targetUser.email,
      subject: '💬 Soporte Lati2 respondió tu mensaje',
      preheader: body.slice(0, 100),
      bodyHtml: `
        <h2 style="margin:0 0 12px;color:#161423;">Respuesta de Soporte Lati2</h2>
        <p>Hola <strong>${targetUser.display_name}</strong> (@${targetUser.alias}),</p>
        <blockquote style="margin:14px 0;padding:12px 16px;background:#F6F4FD;border-left:3px solid #E11D48;border-radius:8px;">
          ${body.replace(/</g, '&lt;').replace(/\n/g, '<br>')}
        </blockquote>
        <p>Puedes continuar la conversación en tiempo real desde <strong>Mi Cuenta → Soporte</strong>.</p>
      `,
      textBody: `Soporte Lati2 respondió: ${body}`,
    }).catch(() => {});

    res.json({ ok: true, reply });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/security/audit', requireAdmin, async (_req, res) => {
  try {
    const report = await runSelfAudit('manual_admin');
    res.json({ ok: true, report, security: getSecurityOverview() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/security/test-alert', requireAdmin, async (req, res) => {
  try {
    await logSecurityEvent({
      severity: 'HIGH',
      eventType: 'SENTINEL_DRILL_TEST',
      ipAddress: getClientIp(req),
      reqPath: '/api/admin/security/test-alert',
      detail: 'Simulación controlada de alerta del Centinela anti-hackeo e integridad de código.',
      autoAction: 'Notificación de alerta enviada al buzón oficial del administrador',
      notifyAdmin: true,
    });
    res.json({ ok: true, security: getSecurityOverview() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/drive-backup', requireAdmin, async (_req, res) => {
  try {
    const result = await backupSnapshotToDrive();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- BINANCE USDT WALLET QR CODE (ON-CHAIN PRIVATE ADDRESS) ----------
app.get('/api/qr-wallet', async (req, res) => {
  try {
    const network = String(req.query.network || 'BEP20').toUpperCase();
    const settings = getAllSettings();
    const address = network === 'TRC20' ? settings.binanceTrc20 : settings.binanceBep20;
    if (!isRealBinanceWallet(address, network === 'TRC20' ? 'TRC20' : 'BEP20')) {
      return res.status(404).send('Wallet USDT oficial en activación');
    }
    const png = await QRCode.toBuffer(address, {
      type: 'png',
      width: 240,
      margin: 1,
      color: { dark: '#1C1926', light: '#FFFFFF' },
    });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'no-store');
    res.send(png);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// ---------- REAL STRIPE HOSTED CHECKOUT (ZERO CARD STORAGE / PCI COMPLIANT) ----------
app.post('/api/stripe/create-session', async (req, res) => {
  try {
    if (!config.PAYMENTS.stripe.enabled) {
      return res.status(503).json({
        error: 'La pasarela oficial de tarjeta aún no está vinculada. Usa Pago Móvil o Binance USDT.',
        stripeEnabled: false,
      });
    }

    const mode = req.body.mode === 'package' ? 'package' : 'gift';
    const rawDelivery = String(req.body.deliveryMode || 'send_other').trim();
    const deliveryMode = ['send_other', 'keep_inventory', 'self_heart'].includes(rawDelivery) ? rawDelivery : 'send_other';
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const origin = `${proto}://${req.get('host')}`;
    const exchangeRate = getCurrentBcvInfo().rate;
    let amountUsd = 1.00;
    let productName = 'Obsequio Lati2';
    let recipientId = null;
    let giftSlug = 'rosa-eterna';
    let quantity = 1;
    let packageSlug = '';
    const senderName = String(req.body.senderName || req.user?.display_name || 'Admirador').trim().slice(0, 60);
    const payerEmail = String(req.body.payerEmail || req.user?.email || '').trim().toLowerCase();
    const message = String(req.body.message || '').trim().slice(0, 180);
    const isAnonymous = Boolean(req.body.isAnonymous);

    if (mode === 'package') {
      if (!req.user) return res.status(401).json({ error: 'Inicia sesión para comprar paquetes.' });
      const pkg = config.GIFT_PACKAGES.find((p) => p.slug === String(req.body.packageSlug || ''));
      if (!pkg) return res.status(400).json({ error: 'Paquete no válido.' });
      amountUsd = pkg.priceUsd;
      productName = `Lati2 — ${pkg.name} (${pkg.credits} obsequios)`;
      recipientId = req.user.id;
      quantity = pkg.credits;
      packageSlug = pkg.slug;
    } else {
      let recipient = null;
      if (deliveryMode === 'keep_inventory' || deliveryMode === 'self_heart') {
        if (!req.user) return res.status(401).json({ error: 'Inicia sesión para guardar en tu inventario o enviarte obsequios.' });
        recipient = req.user;
      } else {
        recipient = db.prepare('SELECT * FROM users WHERE alias = ?').get(normalizeAlias(req.body.recipientAlias));
        if (!recipient) return res.status(404).json({ error: 'Participante destino no encontrado.' });
      }
      const gift = db.prepare('SELECT * FROM gifts_catalog WHERE slug = ?').get(String(req.body.giftSlug || 'rosa-eterna'));
      if (!gift) return res.status(400).json({ error: 'Regalo no encontrado.' });
      quantity = Math.max(1, Math.min(200, Number(req.body.quantity || 1)));
      amountUsd = Math.round(gift.price_usd * quantity * 100) / 100;
      productName =
        deliveryMode === 'keep_inventory'
          ? `Lati2 — ${quantity} × ${gift.name} (Mi Inventario)`
          : `Lati2 — ${quantity} × ${gift.name} para @${recipient.alias}`;
      recipientId = recipient.id;
      giftSlug = gift.slug;
    }

    const orderCode = `STR-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const amountBs = Math.round(amountUsd * exchangeRate * 100) / 100;
    const insertPay = db.prepare(
      `INSERT INTO payments (
        order_code, order_type, delivery_mode, package_slug, user_id, payer_email, recipient_user_id,
        gift_slug, quantity, amount_usd, amount_bs, exchange_rate, method, network,
        reference_code, receipt_url, message, is_anonymous, status, verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'card_usd', 'STRIPE_CHECKOUT', ?, '', ?, ?, 'pending', NULL)`
    ).run(
      orderCode,
      mode,
      deliveryMode,
      packageSlug,
      req.user?.id || null,
      payerEmail,
      recipientId,
      mode === 'package' ? '' : giftSlug,
      quantity,
      amountUsd,
      amountBs,
      exchangeRate,
      orderCode,
      message,
      isAnonymous ? 1 : 0
    );
    const paymentId = Number(insertPay.lastInsertRowid);

    const form = new URLSearchParams();
    form.append('mode', 'payment');
    form.append('payment_method_types[0]', 'card');
    form.append('line_items[0][price_data][currency]', 'usd');
    form.append('line_items[0][price_data][product_data][name]', productName);
    form.append('line_items[0][price_data][unit_amount]', String(Math.round(amountUsd * 100)));
    form.append('line_items[0][quantity]', '1');
    form.append('client_reference_id', orderCode);
    form.append('metadata[paymentId]', String(paymentId));
    form.append('metadata[senderName]', senderName);
    if (payerEmail) form.append('customer_email', payerEmail);
    form.append('success_url', `${origin}/?stripe_session_id={CHECKOUT_SESSION_ID}`);
    form.append('cancel_url', `${origin}/?stripe_cancelled=1`);

    const stripeResp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.PAYMENTS.stripe.secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });
    const session = await stripeResp.json();
    if (!stripeResp.ok || !session.url) {
      return res.status(502).json({ error: session?.error?.message || 'No se pudo iniciar Stripe Checkout.' });
    }

    db.prepare('UPDATE payments SET reference_code = ? WHERE id = ?').run(session.id, paymentId);
    res.json({ ok: true, checkoutUrl: session.url, sessionId: session.id, orderCode });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/stripe/verify-session', async (req, res) => {
  try {
    if (!config.PAYMENTS.stripe.enabled) return res.status(503).json({ error: 'Stripe no configurado.' });
    const sessionId = String(req.query.session_id || '').trim();
    if (!sessionId.startsWith('cs_')) return res.status(400).json({ error: 'Sesión inválida.' });

    const stripeResp = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
      headers: { Authorization: `Bearer ${config.PAYMENTS.stripe.secretKey}` },
    });
    const session = await stripeResp.json();
    if (!stripeResp.ok || session.payment_status !== 'paid') {
      return res.status(402).json({ error: 'El pago aún no aparece confirmado en Stripe.' });
    }

    const pay = db.prepare('SELECT * FROM payments WHERE reference_code = ?').get(sessionId);
    if (!pay) return res.status(404).json({ error: 'Orden no encontrada.' });
    if (pay.status === 'approved') {
      return res.json({ ok: true, alreadyCredited: true, orderCode: pay.order_code });
    }

    db.prepare("UPDATE payments SET status = 'approved', verified_at = datetime('now') WHERE id = ?").run(pay.id);
    if (pay.order_type === 'package') {
      db.prepare('UPDATE users SET gift_credits = gift_credits + ? WHERE id = ?').run(pay.quantity, pay.user_id);
      return res.json({ ok: true, orderType: 'package', credits: pay.quantity, orderCode: pay.order_code });
    }

    if (pay.delivery_mode === 'keep_inventory' && pay.user_id) {
      addGiftToInventory(pay.user_id, pay.gift_slug, pay.quantity);
      const inv = getUserInventory(pay.user_id);
      return res.json({ ok: true, orderType: 'inventory', orderCode: pay.order_code, inventory: inv.items, inventoryTotal: inv.total });
    }

    const gift = db.prepare('SELECT * FROM gifts_catalog WHERE slug = ?').get(pay.gift_slug);
    const senderUser = pay.user_id ? db.prepare('SELECT * FROM users WHERE id = ?').get(pay.user_id) : null;
    const credited = await creditGiftsToRecipient({
      senderUser,
      senderName: session.metadata?.senderName || senderUser?.display_name || 'Admirador',
      recipientId: pay.recipient_user_id,
      gift,
      quantity: pay.quantity,
      message: pay.message,
      isAnonymous: Boolean(pay.is_anonymous),
      isFreeGift: false,
      paymentId: pay.id,
    });
    res.json({ ok: true, orderType: 'gift', orderCode: pay.order_code, credited });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- DOWNLOAD PAGE QR CODE & CLEAN /descargar ROUTE ----------
app.get('/api/qr-download', async (req, res) => {
  try {
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.get('host');
    const url = `${proto}://${host}/descargar`;
    const png = await QRCode.toBuffer(url, {
      type: 'png',
      width: 240,
      margin: 1,
      color: { dark: '#1C1926', light: '#FFFFFF' },
    });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'no-store');
    res.send(png);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Static assets & Shareable /u/:alias OpenGraph route
const PUBLIC_DIR = path.join(config.ROOT_DIR, 'public');

// Serve persistent uploaded user photos from volume (/data/uploads on Railway) FIRST
app.use(
  '/assets/uploads',
  express.static(config.UPLOADS_DIR, {
    maxAge: '7d',
    fallthrough: true,
    setHeaders(res) {
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    },
  })
);

app.use((req, res, next) => {
  if ((req.method === 'GET' || req.method === 'HEAD') && /\.(js|css)$/i.test(req.path) && req.query && req.query.v && !/\/sw\.js$/i.test(req.path)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  }
  next();
});

app.use(
  express.static(PUBLIC_DIR, {
    setHeaders(res, filePath) {
      if (res.getHeader('Cache-Control')) return;
      if (/\.(html|js|css)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      } else if (/\.(jpg|jpeg|png|webp|svg|gif|ico)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=604800');
      }
    },
  })
);

// Missing static assets MUST return 404 — NEVER fall through to index.html (prevents Safari broken-image decode hangs)
app.use('/assets', (_req, res) => res.status(404).end());

app.get('/descargar', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  const indexPath = path.join(PUBLIC_DIR, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  html = html
    .replace(/<title>.*?<\/title>/, '<title>Lati2 — Haz que el mundo haga latir tu corazón</title>')
    .replace(
      /<meta property="og:title" content="[^"]*">/,
      '<meta property="og:title" content="Lati2 — ¿Lograrás llenar tu corazón y conquistar el Top Latidos?">'
    )
    .replace(
      /<meta property="og:description" content="[^"]*">/,
      '<meta property="og:description" content="Prueba el corazón líquido interactivo, recibe tu 1er regalo gratis e instala Lati2 en iPhone o Android.">'
    );
  res.send(html);
});

app.get(['/terminos', '/privacidad', '/normas'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(PUBLIC_DIR, 'terminos.html'));
});

function getPublicOrigin(req) {
  const host = String(req.get('host') || '').trim();
  const xfProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const isRailway = /\.railway\.app$/i.test(host) || /\.up\.railway\.app$/i.test(host);
  const proto = xfProto || (isRailway ? 'https' : req.protocol || 'https');
  if (host) return `${proto}://${host}`;
  return String(config.APP_URL || 'https://lati2-production.up.railway.app').replace(/\/+$/, '');
}

app.get(['/og/card/:alias.jpg', '/og/card/:alias.jpeg', '/og/card/:alias'], async (req, res) => {
  try {
    const rawAlias = String(req.params.alias || '').replace(/\.(jpg|jpeg|png)$/i, '');
    const alias = normalizeAlias(rawAlias);
    const user = db.prepare('SELECT * FROM users WHERE alias = ?').get(alias);
    const settings = getAllSettings();
    const origin = getPublicOrigin(req);
    const subject = user
      ? sanitizeUser(user)
      : {
          alias: alias || 'lati2',
          displayName: settings.brandName || 'Lati2',
          city: 'Sin fronteras',
          giftsReceived: 200,
          isRanked: true,
          rankPosition: 1,
          avatarUrl: '/assets/brand/app-icon.jpg',
          theme: 'femenino',
        };
    const jpeg = await renderUserOgCardJpeg(subject, {
      origin,
      brandName: settings.brandName || 'Lati2',
    });
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(jpeg);
  } catch (err) {
    console.error('[OG Card] Error rendering card:', err?.message || err);
    res.sendFile(path.join(PUBLIC_DIR, 'assets', 'brand', 'app-icon.jpg'));
  }
});

app.get('/u/:alias', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  const alias = normalizeAlias(req.params.alias);
  const user = db.prepare('SELECT * FROM users WHERE alias = ?').get(alias);
  const indexPath = path.join(PUBLIC_DIR, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');

  if (user) {
    const settings = getAllSettings();
    const s = sanitizeUser(user);
    const origin = getPublicOrigin(req);
    const profileUrl = `${origin}/u/${encodeURIComponent(s.alias)}`;
    const avHash = crypto.createHash('md5').update(`${s.avatarUrl || ''}|${s.displayName}|${s.theme || ''}`).digest('hex').slice(0, 8);
    const cardImageUrl = `${origin}/og/card/${encodeURIComponent(s.alias)}.jpg?v=${s.giftsReceived}_${avHash}`;
    const title = `❤️ Llena el corazón de ${s.displayName} (@${s.alias}) — ${settings.brandName}`;
    const g = String(s.gender || '').toLowerCase();
    const helpPhrase =
      g === 'female' || g === 'mujer' || g === 'femenino'
        ? `¡Ayúdala en ${settings.brandName}!`
        : g === 'male' || g === 'hombre' || g === 'masculino'
        ? `¡Ayúdalo en ${settings.brandName}!`
        : `¡Impulsa su corazón en ${settings.brandName}!`;
    const desc = s.isRanked
      ? `¡Puesto #${s.rankPosition} en Top Latidos con ${s.giftsReceived} regalos! Toca esta tarjeta para ir directo a su perfil en ${settings.brandName}.`
      : `Lleva ${s.giftsReceived} de 200 regalos para entrar al Top Latidos sin fronteras. Toca esta tarjeta para ir directo a su perfil. ${helpPhrase}`;
    const escAttr = (v) => String(v || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

    const richOgTags = [
      `<meta property="og:site_name" content="${escAttr(settings.brandName || 'Lati2')}">`,
      `<meta property="og:url" content="${escAttr(profileUrl)}">`,
      `<meta property="og:image" content="${escAttr(cardImageUrl)}">`,
      `<meta property="og:image:secure_url" content="${escAttr(cardImageUrl)}">`,
      `<meta property="og:image:type" content="image/jpeg">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      `<meta property="og:image:alt" content="${escAttr(`Tarjeta de contacto de ${s.displayName} (@${s.alias}) en Lati2`)}">`,
      `<meta name="twitter:title" content="${escAttr(title)}">`,
      `<meta name="twitter:description" content="${escAttr(desc)}">`,
      `<meta name="twitter:image" content="${escAttr(cardImageUrl)}">`,
      `<link rel="canonical" href="${escAttr(profileUrl)}">`,
    ].join('\n  ');

    html = html
      .replace(/<title>.*?<\/title>/, `<title>${title.replace(/</g, '&lt;')}</title>`)
      .replace(
        /<meta property="og:title" content="[^"]*">/,
        `<meta property="og:title" content="${escAttr(title)}">`
      )
      .replace(
        /<meta property="og:description" content="[^"]*">/,
        `<meta property="og:description" content="${escAttr(desc)}">`
      )
      .replace(/<meta property="og:image" content="[^"]*">/, richOgTags);
  }
  res.send(html);
});

app.use((req, res, next) => {
  if (
    req.method === 'GET' &&
    !req.path.startsWith('/api/') &&
    !req.path.startsWith('/assets/') &&
    !req.path.startsWith('/og/') &&
    !/\.(jpg|jpeg|png|webp|gif|svg|ico|js|css|map|json|woff2?|ttf|mp3|wav)$/i.test(req.path)
  ) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  }
  next();
});

app.use((err, _req, res, _next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'El archivo pesa demasiado (máx. 50 MB). Intenta con un archivo más ligero.' });
  }
  res.status(400).json({ error: err.message || 'Solicitud inválida.' });
});

startBcvAutoSync();
startSecurityWatchdogs();

app.listen(config.PORT, '0.0.0.0', () => {
  console.log(`❤️  ${config.BRAND.name} corriendo con Centinela de Seguridad en http://localhost:${config.PORT}`);
  prewarmNsfwModel();
});
