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
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');
const { VALENTINE_GIFTS } = require('./giftsCatalog');

fs.mkdirSync(path.dirname(config.DB_PATH), { recursive: true });
fs.mkdirSync(config.UPLOADS_DIR, { recursive: true });

const db = new DatabaseSync(config.DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA busy_timeout = 8000;
  PRAGMA wal_autocheckpoint = 1000;
  PRAGMA temp_store = MEMORY;
  PRAGMA cache_size = -64000;
  PRAGMA foreign_keys = ON;
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    alias TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT UNIQUE NOT NULL,
    city TEXT DEFAULT 'Caracas',
    bio TEXT DEFAULT '',
    password_hash TEXT NOT NULL,
    avatar_url TEXT DEFAULT '',
    gallery_json TEXT DEFAULT '[]',
    verified INTEGER DEFAULT 0,
    verification_code TEXT DEFAULT '',
    free_gift_available INTEGER DEFAULT 1,
    gift_credits INTEGER DEFAULT 0,
    gifts_received INTEGER DEFAULT 0,
    gifts_sent INTEGER DEFAULT 0,
    followers_count INTEGER DEFAULT 0,
    is_ranked INTEGER DEFAULT 0,
    ranked_at TEXT,
    is_admin INTEGER DEFAULT 0,
    failed_logins INTEGER DEFAULT 0,
    locked_until TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_users_ranking
    ON users (is_ranked DESC, gifts_received DESC, followers_count DESC, id ASC);
  CREATE INDEX IF NOT EXISTS idx_users_gifts
    ON users (gifts_received DESC, id ASC);
  CREATE INDEX IF NOT EXISTS idx_users_alias
    ON users (alias);

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

  CREATE TABLE IF NOT EXISTS gifts_catalog (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    emoji TEXT NOT NULL,
    accent TEXT NOT NULL,
    description TEXT NOT NULL,
    price_usd REAL NOT NULL DEFAULT 1.00,
    animation_type TEXT NOT NULL DEFAULT 'petals'
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code TEXT UNIQUE NOT NULL,
    order_type TEXT NOT NULL DEFAULT 'gift',
    package_slug TEXT DEFAULT '',
    user_id INTEGER,
    payer_email TEXT DEFAULT '',
    recipient_user_id INTEGER,
    gift_slug TEXT DEFAULT '',
    quantity INTEGER NOT NULL DEFAULT 1,
    amount_usd REAL NOT NULL,
    amount_bs REAL DEFAULT 0,
    exchange_rate REAL DEFAULT 0,
    method TEXT NOT NULL,
    network TEXT DEFAULT '',
    reference_code TEXT DEFAULT '',
    receipt_url TEXT DEFAULT '',
    message TEXT DEFAULT '',
    is_anonymous INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now')),
    verified_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS gift_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_user_id INTEGER,
    sender_alias TEXT DEFAULT 'invitado',
    sender_name TEXT NOT NULL,
    recipient_user_id INTEGER NOT NULL,
    gift_slug TEXT NOT NULL,
    gift_name TEXT NOT NULL,
    gift_emoji TEXT NOT NULL,
    message TEXT DEFAULT '',
    is_anonymous INTEGER DEFAULT 0,
    is_free_gift INTEGER DEFAULT 0,
    payment_id INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (sender_user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL
  );
  CREATE INDEX IF NOT EXISTS idx_gift_tx_recipient ON gift_transactions(recipient_user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS follows (
    follower_id INTEGER NOT NULL,
    following_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (follower_id, following_id),
    FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS emails_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_address TEXT NOT NULL,
    to_address TEXT NOT NULL,
    subject TEXT NOT NULL,
    html_body TEXT NOT NULL,
    text_body TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'pseudo-sandbox',
    status TEXT NOT NULL DEFAULT 'delivered',
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_emails_created ON emails_log(created_at DESC);

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS security_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    severity TEXT NOT NULL,
    event_type TEXT NOT NULL,
    ip_address TEXT DEFAULT '',
    path TEXT DEFAULT '',
    detail TEXT NOT NULL,
    auto_action TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_sec_events_created ON security_events(created_at DESC);

  CREATE TABLE IF NOT EXISTS security_audits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trigger_type TEXT NOT NULL,
    integrity_ok INTEGER NOT NULL DEFAULT 1,
    tampered_files_json TEXT DEFAULT '[]',
    issues_found INTEGER NOT NULL DEFAULT 0,
    issues_fixed INTEGER NOT NULL DEFAULT 0,
    summary_json TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS user_gift_inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    gift_slug TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, gift_slug)
  );
  CREATE INDEX IF NOT EXISTS idx_inv_user ON user_gift_inventory(user_id);

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    actor_alias TEXT DEFAULT '',
    actor_name TEXT DEFAULT '',
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_notif_user_read ON notifications(user_id, is_read, created_at DESC);

  CREATE TABLE IF NOT EXISTS photo_likes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    liker_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(owner_user_id, photo_url, liker_user_id)
  );
  CREATE INDEX IF NOT EXISTS idx_photo_likes_lookup ON photo_likes(owner_user_id, photo_url);

  CREATE TABLE IF NOT EXISTS photo_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    author_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    author_alias TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_avatar TEXT DEFAULT '',
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_photo_comments_lookup ON photo_comments(owner_user_id, photo_url, created_at DESC);

  CREATE TABLE IF NOT EXISTS gallery_media_meta (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    media_type TEXT NOT NULL DEFAULT 'photo',
    caption TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    filter_name TEXT NOT NULL DEFAULT 'normal',
    allow_comments INTEGER NOT NULL DEFAULT 1,
    poster_url TEXT NOT NULL DEFAULT '',
    width INTEGER NOT NULL DEFAULT 1080,
    height INTEGER NOT NULL DEFAULT 1200,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, photo_url)
  );
  CREATE INDEX IF NOT EXISTS idx_gallery_media_meta_user ON gallery_media_meta(user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS password_recovery_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channel TEXT NOT NULL,
    destination TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_recovery_user ON password_recovery_codes(user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS user_blocks (
    blocker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (blocker_id, blocked_id)
  );
  CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked ON user_blocks(blocked_id);

  CREATE TABLE IF NOT EXISTS dm_threads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user1_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user2_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    initiator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',
    accepted_at TEXT,
    last_message_preview TEXT DEFAULT '',
    last_message_at TEXT DEFAULT (datetime('now')),
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user1_id, user2_id)
  );
  CREATE INDEX IF NOT EXISTS idx_dm_threads_u1 ON dm_threads(user1_id, last_message_at DESC);
  CREATE INDEX IF NOT EXISTS idx_dm_threads_u2 ON dm_threads(user2_id, last_message_at DESC);

  CREATE TABLE IF NOT EXISTS dm_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    thread_id INTEGER NOT NULL REFERENCES dm_threads(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT DEFAULT '',
    media_url TEXT DEFAULT '',
    media_type TEXT DEFAULT '',
    media_mime TEXT DEFAULT '',
    is_sensitive INTEGER NOT NULL DEFAULT 0,
    sensitivity_reason TEXT DEFAULT '',
    sensitivity_source TEXT DEFAULT '',
    recipient_revealed INTEGER NOT NULL DEFAULT 0,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_dm_messages_thread ON dm_messages(thread_id, id ASC);
  CREATE INDEX IF NOT EXISTS idx_dm_messages_unread ON dm_messages(recipient_id, is_read);

  CREATE TABLE IF NOT EXISTS dm_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    avatar_emoji TEXT DEFAULT '💖',
    creator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    last_message_preview TEXT DEFAULT '',
    last_message_at TEXT DEFAULT (datetime('now')),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS dm_group_members (
    group_id INTEGER NOT NULL REFERENCES dm_groups(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member',
    status TEXT NOT NULL DEFAULT 'invited',
    joined_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (group_id, user_id)
  );
  CREATE INDEX IF NOT EXISTS idx_dm_group_members_user ON dm_group_members(user_id, status);

  CREATE TABLE IF NOT EXISTS dm_group_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id INTEGER NOT NULL REFERENCES dm_groups(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT DEFAULT '',
    media_url TEXT DEFAULT '',
    media_type TEXT DEFAULT '',
    media_mime TEXT DEFAULT '',
    is_sensitive INTEGER NOT NULL DEFAULT 0,
    sensitivity_reason TEXT DEFAULT '',
    sensitivity_source TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_dm_group_msgs_group ON dm_group_messages(group_id, id ASC);

  CREATE TABLE IF NOT EXISTS dm_group_message_reveals (
    message_id INTEGER NOT NULL REFERENCES dm_group_messages(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    revealed INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (message_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS gallery_photo_uploads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    month_key TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_gallery_uploads_user_month ON gallery_photo_uploads(user_id, month_key);
`);

// Safe incremental migrations for existing databases
function ensureColumn(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
  if (!cols.includes(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

ensureColumn('users', 'dm_media_shield', "TEXT DEFAULT 'auto'");
ensureColumn('users', 'bio_links_json', "TEXT DEFAULT '[]'");

ensureColumn('users', 'gift_credits', 'INTEGER DEFAULT 0');
ensureColumn('users', 'failed_logins', 'INTEGER DEFAULT 0');
ensureColumn('users', 'locked_until', 'TEXT');
ensureColumn('users', 'gender', "TEXT DEFAULT 'mujer'");
ensureColumn('users', 'theme_palette', "TEXT DEFAULT 'femenino'");
ensureColumn('users', 'terms_accepted_at', 'TEXT');
ensureColumn('users', 'terms_version', "TEXT DEFAULT ''");
ensureColumn('users', 'terms_accepted_ip', "TEXT DEFAULT ''");
ensureColumn('payments', 'order_type', "TEXT NOT NULL DEFAULT 'gift'");
ensureColumn('payments', 'package_slug', "TEXT DEFAULT ''");
ensureColumn('payments', 'delivery_mode', "TEXT NOT NULL DEFAULT 'send_other'");
ensureColumn('password_recovery_codes', 'attempts', 'INTEGER DEFAULT 0');
ensureColumn('dm_messages', 'view_once', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('dm_messages', 'viewed_once_at', 'TEXT');
ensureColumn('dm_messages', 'audio_duration', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('dm_group_messages', 'view_once', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('dm_group_messages', 'audio_duration', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('dm_group_message_reveals', 'opened_once', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('dm_threads', 'user1_archived', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('dm_threads', 'user2_archived', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('dm_threads', 'user1_deleted_at', 'TEXT');
ensureColumn('dm_threads', 'user2_deleted_at', 'TEXT');
ensureColumn('dm_threads', 'user1_cleared_before_id', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('dm_threads', 'user2_cleared_before_id', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('dm_group_members', 'is_archived', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('dm_group_members', 'cleared_before_id', 'INTEGER NOT NULL DEFAULT 0');

// Real-Time Support Messages Table (Mi Cuenta -> Soporte + Email Alerts)
db.exec(`
  CREATE TABLE IF NOT EXISTS support_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    sender_role TEXT NOT NULL DEFAULT 'user',
    category TEXT NOT NULL DEFAULT 'general',
    body TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
  CREATE INDEX IF NOT EXISTS idx_support_messages_user ON support_messages(user_id, id);
`);

// Security scrub: redact any historical password recovery codes from emails_log
try {
  db.prepare(
    `UPDATE emails_log
     SET text_body = 'Código confidencial enviado exclusivamente por correo electrónico (oculto por seguridad).',
         html_body = '<p>Código confidencial enviado exclusivamente por correo electrónico (oculto por seguridad).</p>'
     WHERE subject LIKE '%Código de recuperación%' OR subject LIKE '%[SMS] Código de recuperación%'`
  ).run();
} catch { /* ok */ }

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, key] = String(storedHash || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

function generateVerificationCode() {
  return String(crypto.randomInt(100000, 999999));
}

function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

function setSetting(key, value) {
  db.prepare(`
    INSERT INTO app_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, String(value));
}

function getAllSettings() {
  return {
    brandName: getSetting('brand_name', config.BRAND.name),
    bcvRate: Number(getSetting('bcv_rate', String(config.PAYMENTS.defaultBcvRate))),
    pagoMovilBank: getSetting('pago_movil_bank', config.PAYMENTS.pagoMovil.bank),
    pagoMovilPhone: getSetting('pago_movil_phone', config.PAYMENTS.pagoMovil.phone),
    pagoMovilId: getSetting('pago_movil_id', config.PAYMENTS.pagoMovil.documentId),
    pagoMovilHolder: getSetting('pago_movil_holder', config.PAYMENTS.pagoMovil.holder),
    binancePayId: getSetting('binance_pay_id', config.PAYMENTS.binance.binancePayId),
    binanceTrc20: getSetting('binance_trc20', config.PAYMENTS.binance.trc20Address),
    binanceBep20: getSetting('binance_bep20', config.PAYMENTS.binance.bep20Address),
    mailFromName: getSetting('mail_from_name', config.MAIL.fromName),
    mailFromAddress: getSetting('mail_from_address', config.MAIL.fromAddress),
    supportNotifyEmail: getSetting(
      'support_notify_email',
      process.env.SUPPORT_NOTIFY_EMAIL || 'gerenciamercadeo.vipphone@gmail.com'
    ),
    driveFolderId: getSetting('drive_folder_id', ''),
    lastDriveBackupAt: getSetting('last_drive_backup_at', ''),
  };
}

function computeUserRank(user) {
  if (!user || !user.is_ranked) return null;
  const row = db
    .prepare(
      `SELECT COUNT(*) + 1 AS rank
       FROM users
       WHERE is_ranked = 1
         AND (
           gifts_received > ?
           OR (gifts_received = ? AND followers_count > ?)
           OR (gifts_received = ? AND followers_count = ? AND id < ?)
         )`
    )
    .get(
      user.gifts_received,
      user.gifts_received,
      user.followers_count,
      user.gifts_received,
      user.followers_count,
      user.id
    );
  return row ? Number(row.rank) : null;
}

const LEGACY_UPLOADS_DIR = path.join(config.ROOT_DIR, 'public', 'assets', 'uploads');

function uploadUrlExists(url) {
  if (!url || typeof url !== 'string') return false;
  if (!url.startsWith('/assets/uploads/')) return true;
  const filename = path.basename(url.split('?')[0]);
  if (!filename || filename.includes('..')) return false;
  return (
    fs.existsSync(path.join(config.UPLOADS_DIR, filename)) ||
    fs.existsSync(path.join(LEGACY_UPLOADS_DIR, filename))
  );
}

const MONTHS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

function getCurrentGalleryMonthInfo(nowDate = new Date()) {
  // Venezuela time (UTC-4) for natural calendar-month resets
  const veDate = new Date(nowDate.getTime() - 4 * 60 * 60 * 1000);
  const year = veDate.getUTCFullYear();
  const monthIdx = veDate.getUTCMonth(); // 0..11
  const monthNum = String(monthIdx + 1).padStart(2, '0');
  const nextMonthIdx = (monthIdx + 1) % 12;
  const monthLabel = MONTHS_ES[monthIdx] || monthNum;
  const nextMonthLabel = MONTHS_ES[nextMonthIdx] || '';
  return {
    monthKey: `${year}-${monthNum}`,
    monthLabel,
    nextResetLabel: `1 de ${nextMonthLabel}`,
  };
}

function getGalleryQuota(userId, activeGalleryUrls = null) {
  const monthlyLimit = 999;
  const maxTotal = config.BRAND.maxGalleryTotalPhotos || 1000;
  const info = getCurrentGalleryMonthInfo();
  const totalCount = Array.isArray(activeGalleryUrls) ? activeGalleryUrls.length : 0;
  return {
    unlimited: true,
    uploadedThisMonth: totalCount,
    monthlyLimit,
    remainingThisMonth: Math.max(0, maxTotal - totalCount),
    maxTotal,
    monthKey: info.monthKey,
    monthLabel: info.monthLabel,
    nextResetLabel: info.nextResetLabel,
  };
}

function sanitizeUser(row, { includePrivate = false } = {}) {
  if (!row) return null;
  let gallery = [];
  try {
    gallery = JSON.parse(row.gallery_json || '[]');
  } catch {
    gallery = [];
  }
  if (!Array.isArray(gallery)) gallery = [];
  gallery = gallery.filter((u) => typeof u === 'string' && uploadUrlExists(u));

  const safeAvatarUrl =
    row.avatar_url && uploadUrlExists(row.avatar_url)
      ? row.avatar_url
      : '/assets/brand/app-icon.jpg';

  const goal = config.BRAND.heartGoal;
  const progressPct = Math.min(100, Math.round((row.gifts_received / goal) * 1000) / 10);
  const remaining = Math.max(0, goal - row.gifts_received);

  let bioLinks = [];
  try {
    const rawLinks = JSON.parse(row.bio_links_json || '[]');
    if (Array.isArray(rawLinks)) {
      bioLinks = rawLinks
        .filter((item) => item && typeof item.url === 'string' && /^https?:\/\//i.test(item.url))
        .slice(0, 2)
        .map((item) => ({
          url: String(item.url).slice(0, 260),
          label: String(item.label || '').slice(0, 48),
        }));
    }
  } catch {
    bioLinks = [];
  }

  const out = {
    id: row.id,
    alias: row.alias,
    displayName: row.display_name,
    city: row.city,
    bio: String(row.bio || '').slice(0, 160),
    bioLinks,
    avatarUrl: safeAvatarUrl,
    gallery,
    verified: Boolean(row.verified),
    giftsReceived: row.gifts_received,
    giftsSent: row.gifts_sent,
    followersCount: row.followers_count,
    isRanked: Boolean(row.is_ranked),
    rankPosition: row.is_ranked ? computeUserRank(row) : null,
    heartGoal: goal,
    progressPct,
    remainingToRank: remaining,
    gender: row.gender || 'mujer',
    themePalette: row.theme_palette || (row.gender === 'hombre' ? 'masculino' : 'femenino'),
    createdAt: row.created_at,
  };

  if (includePrivate) {
    out.email = row.email;
    out.phone = row.phone;
    out.freeGiftAvailable = Boolean(row.free_gift_available);
    out.giftCredits = Number(row.gift_credits || 0);
    out.isAdmin = Boolean(row.is_admin);
    out.dmMediaShield = row.dm_media_shield === 'strict' ? 'strict' : 'auto';
    out.galleryQuota = getGalleryQuota(row.id, gallery);
  }
  return out;
}

function seedDatabase() {
  const upsertGift = db.prepare(`
    INSERT INTO gifts_catalog (slug, name, category, emoji, accent, description, price_usd, animation_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      category = excluded.category,
      emoji = excluded.emoji,
      accent = excluded.accent,
      description = excluded.description,
      price_usd = excluded.price_usd,
      animation_type = excluded.animation_type
  `);

  for (const g of VALENTINE_GIFTS) {
    upsertGift.run(
      g.slug,
      g.name,
      g.category,
      g.emoji,
      g.accent,
      g.description,
      g.price_usd,
      g.animation_type
    );
  }

  // Upgrade default brand settings to Lati2 if untouched from v1
  if (getSetting('brand_name', '') === 'Latido' || !getSetting('brand_name', '')) {
    setSetting('brand_name', 'Lati2');
  }
  if (getSetting('mail_from_address', '') === 'notificaciones@latido.app' || !getSetting('mail_from_address', '')) {
    setSetting('mail_from_name', 'Lati2 Notificaciones');
    setSetting('mail_from_address', 'notificaciones@lati2.app');
  }
  if (Number(getSetting('bcv_rate', '0')) < 100) {
    setSetting('bcv_rate', String(config.PAYMENTS.defaultBcvRate));
  }
  if (getSetting('pago_movil_id', '') === 'J-50123456-0' || !getSetting('pago_movil_id', '')) {
    setSetting('pago_movil_id', config.PAYMENTS.pagoMovil.documentId);
    setSetting('pago_movil_holder', config.PAYMENTS.pagoMovil.holder);
  }
  const curTrc = getSetting('binance_trc20', '');
  if (!curTrc || /lati2usdt|latidodemo|demo/i.test(curTrc)) {
    setSetting('binance_trc20', config.PAYMENTS.binance.trc20Address);
  }
  const curBep = getSetting('binance_bep20', '');
  if (!curBep || /lati2usdt|latidodemo|demo/i.test(curBep)) {
    setSetting('binance_bep20', config.PAYMENTS.binance.bep20Address);
  }

  const defaults = {
    brand_name: config.BRAND.name,
    bcv_rate: String(config.PAYMENTS.defaultBcvRate),
    pago_movil_bank: config.PAYMENTS.pagoMovil.bank,
    pago_movil_phone: config.PAYMENTS.pagoMovil.phone,
    pago_movil_id: config.PAYMENTS.pagoMovil.documentId,
    pago_movil_holder: config.PAYMENTS.pagoMovil.holder,
    binance_pay_id: config.PAYMENTS.binance.binancePayId,
    binance_trc20: config.PAYMENTS.binance.trc20Address,
    binance_bep20: config.PAYMENTS.binance.bep20Address,
    mail_from_name: config.MAIL.fromName,
    mail_from_address: config.MAIL.fromAddress,
  };
  for (const [k, v] of Object.entries(defaults)) {
    db.prepare('INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)').run(k, v);
  }

  const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (count > 0) return;

  const insertUser = db.prepare(`
    INSERT INTO users (
      alias, display_name, email, phone, city, bio, password_hash,
      avatar_url, gallery_json, verified, free_gift_available, gift_credits,
      gifts_received, gifts_sent, followers_count, is_ranked, ranked_at, is_admin
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const demoPass = hashPassword('Lati2Demo2026!');
  const adminPass = hashPassword('LatidoAdmin2026!');

  const demoUsers = [
    {
      alias: 'valen_ccs',
      name: 'Valentina Mendoza',
      email: 'valentina@demo.lati2.app',
      phone: '+584121112201',
      city: 'Caracas, 🇻🇪',
      bio: 'Amante de los atardeceres frente al Ávila. ¡Gracias por llenar mi corazón en Top Latidos!',
      avatar: '/assets/demo/valentina.jpg',
      gallery: ['/assets/demo/valentina.jpg', '/assets/demo/sunset.jpg', '/assets/demo/camila.jpg'],
      gifts: 284,
      sent: 19,
      followers: 1420,
      ranked: 1,
      admin: 0,
      credits: 10,
    },
    {
      alias: 'mateo_vlc',
      name: 'Mateo Salazar',
      email: 'mateo@demo.lati2.app',
      phone: '+584141112202',
      city: 'Madrid, 🇪🇸',
      bio: 'Música, café y buenas vibras sin fronteras. Rumbo al #1 del Top Latidos.',
      avatar: '/assets/demo/mateo.jpg',
      gallery: ['/assets/demo/mateo.jpg', '/assets/demo/sunset.jpg'],
      gifts: 241,
      sent: 14,
      followers: 1185,
      ranked: 1,
      admin: 0,
      credits: 5,
    },
    {
      alias: 'camila_maracaibo',
      name: 'Camila Rincón',
      email: 'camila@demo.lati2.app',
      phone: '+584241112203',
      city: 'Miami, 🇺🇸',
      bio: 'Cada rosa cuenta desde cualquier país. Comparte mi alias en tu estado y te devuelvo un latido.',
      avatar: '/assets/demo/camila.jpg',
      gallery: ['/assets/demo/camila.jpg', '/assets/demo/sunset.jpg', '/assets/demo/valentina.jpg'],
      gifts: 212,
      sent: 11,
      followers: 960,
      ranked: 1,
      admin: 0,
      credits: 0,
    },
    {
      alias: 'sofia_bqto',
      name: 'Sofía Herrera',
      email: 'sofia@demo.lati2.app',
      phone: '+584121112204',
      city: 'Barquisimeto, 🇻🇪',
      bio: '¡Solo me faltan 2 regalos para llenar mi corazón y entrar al Top Latidos!',
      avatar: '/assets/demo/camila.jpg',
      gallery: ['/assets/demo/camila.jpg', '/assets/demo/sunset.jpg'],
      gifts: 198,
      sent: 8,
      followers: 615,
      ranked: 0,
      admin: 0,
      credits: 0,
    },
    {
      alias: 'diego_merida',
      name: 'Diego Paredes',
      email: 'diego@demo.lati2.app',
      phone: '+584161112205',
      city: 'Bogotá, 🇨🇴',
      bio: 'Llenando el corazón paso a paso rumbo al Top Latidos.',
      avatar: '/assets/demo/mateo.jpg',
      gallery: ['/assets/demo/mateo.jpg'],
      gifts: 154,
      sent: 6,
      followers: 430,
      ranked: 0,
      admin: 0,
      credits: 0,
    },
    {
      alias: 'andrea_margarita',
      name: 'Andrea Villalobos',
      email: 'andrea@demo.lati2.app',
      phone: '+584241112206',
      city: 'CDMX, 🇲🇽',
      bio: 'Sol, playa y regalos en Lati2 sin fronteras.',
      avatar: '/assets/demo/valentina.jpg',
      gallery: ['/assets/demo/valentina.jpg', '/assets/demo/sunset.jpg'],
      gifts: 92,
      sent: 5,
      followers: 289,
      ranked: 0,
      admin: 0,
      credits: 0,
    },
    {
      alias: 'admin_latido',
      name: 'Administrador Lati2',
      email: 'admin@latido.app',
      phone: '+584120000001',
      city: 'Global · Lati2',
      bio: 'Cuenta oficial de administración, seguridad Centinela y respaldos.',
      avatar: '/assets/demo/sunset.jpg',
      gallery: ['/assets/demo/sunset.jpg'],
      gifts: 205,
      sent: 25,
      followers: 850,
      ranked: 1,
      admin: 1,
      credits: 50,
    },
  ];

  for (const u of demoUsers) {
    insertUser.run(
      u.alias,
      u.name,
      u.email,
      u.phone,
      u.city,
      u.bio,
      u.admin ? adminPass : demoPass,
      u.avatar,
      JSON.stringify(u.gallery),
      1,
      0,
      u.credits,
      u.gifts,
      u.sent,
      u.followers,
      u.ranked,
      u.ranked ? new Date().toISOString() : null,
      u.admin
    );
  }
}

function migrateDemoGlobalTopLatidos() {
  const updates = [
    ['valen_ccs', 'Caracas, 🇻🇪', 'Amante de los atardeceres frente al Ávila. ¡Gracias por llenar mi corazón en Top Latidos!'],
    ['mateo_vlc', 'Madrid, 🇪🇸', 'Música, café y buenas vibras sin fronteras. Rumbo al #1 del Top Latidos.'],
    ['camila_maracaibo', 'Miami, 🇺🇸', 'Cada rosa cuenta desde cualquier país. Comparte mi alias en tu estado y te devuelvo un latido.'],
    ['sofia_bqto', 'Barquisimeto, 🇻🇪', '¡Solo me faltan 2 regalos para llenar mi corazón y entrar al Top Latidos!'],
    ['diego_merida', 'Bogotá, 🇨🇴', 'Llenando el corazón paso a paso rumbo al Top Latidos.'],
    ['andrea_margarita', 'CDMX, 🇲🇽', 'Sol, playa y regalos en Lati2 sin fronteras.'],
  ];
  const stmt = db.prepare(
    "UPDATE users SET city = ?, bio = ? WHERE alias = ? AND email LIKE '%@demo.%'"
  );
  for (const [alias, city, bio] of updates) {
    stmt.run(city, bio, alias);
  }
  db.prepare(
    "UPDATE users SET city = 'Global · Lati2', display_name = 'Administrador Lati2' WHERE alias = 'admin_latido'"
  ).run();
}

function syncGiftCatalogPrices() {
  const upsert = db.prepare(`
    INSERT INTO gifts_catalog (slug, name, category, emoji, accent, description, price_usd, animation_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      category = excluded.category,
      emoji = excluded.emoji,
      accent = excluded.accent,
      description = excluded.description,
      price_usd = excluded.price_usd,
      animation_type = excluded.animation_type
  `);
  for (const g of VALENTINE_GIFTS) {
    upsert.run(g.slug, g.name, g.category, g.emoji, g.accent, g.description, g.price_usd, g.animation_type);
  }
}

function seedInitialFollows() {
  const existing = db.prepare('SELECT COUNT(*) AS c FROM follows').get().c;
  if (existing > 0) return;
  const users = db.prepare('SELECT id, alias FROM users').all();
  const byAlias = new Map(users.map((u) => [u.alias, u.id]));
  const pairs = [
    ['valen_ccs', 'sofia_bqto'],
    ['mateo_vlc', 'sofia_bqto'],
    ['camila_maracaibo', 'sofia_bqto'],
    ['diego_merida', 'sofia_bqto'],
    ['andrea_margarita', 'sofia_bqto'],
    ['admin_latido', 'sofia_bqto'],
    ['sofia_bqto', 'valen_ccs'],
    ['mateo_vlc', 'valen_ccs'],
    ['camila_maracaibo', 'valen_ccs'],
    ['diego_merida', 'valen_ccs'],
    ['andrea_margarita', 'valen_ccs'],
    ['valen_ccs', 'admin_latido'],
    ['sofia_bqto', 'admin_latido'],
    ['mateo_vlc', 'admin_latido'],
    ['camila_maracaibo', 'admin_latido'],
    ['andrea_margarita', 'admin_latido'],
    ['diego_merida', 'admin_latido'],
    ['valen_ccs', 'mateo_vlc'],
    ['sofia_bqto', 'mateo_vlc'],
    ['valen_ccs', 'camila_maracaibo'],
  ];
  const ins = db.prepare('INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)');
  for (const [followerAlias, followingAlias] of pairs) {
    const fId = byAlias.get(followerAlias);
    const tId = byAlias.get(followingAlias);
    if (fId && tId && fId !== tId) ins.run(fId, tId);
  }
}

seedDatabase();
migrateDemoGlobalTopLatidos();
syncGiftCatalogPrices();
seedInitialFollows();

module.exports = {
  db,
  hashPassword,
  verifyPassword,
  generateSessionToken,
  generateVerificationCode,
  getSetting,
  setSetting,
  getAllSettings,
  computeUserRank,
  sanitizeUser,
  uploadUrlExists,
  getGalleryQuota,
  getCurrentGalleryMonthInfo,
};
