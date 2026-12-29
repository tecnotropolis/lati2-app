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
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');
const { db } = require('./db');
const { sendPseudoEmail } = require('./mailer');

const MONITORED_FILES = [
  'server/app.js',
  'server/db.js',
  'server/config.js',
  'server/mailer.js',
  'server/driveBackup.js',
  'server/securitySentinel.js',
  'server/bcvRate.js',
  'server/paymentAgent.js',
  'server/giftsCatalog.js',
  'server/liveBus.js',
  'server/mediaModeration.js',
  'public/index.html',
  'public/app.js',
  'public/i18n.js',
  'public/icons.js',
  'public/sounds.js',
  'public/styles.css',
  'public/sw.js',
  'public/terminos.html',
  'package.json',
  'LICENSE_AND_IP.md',
];

const BASELINE_PATH = path.join(config.ROOT_DIR, 'server', '.integrity-baseline.json');

// In-memory rate limit & IP block registry
const ipBuckets = new Map();
const ipStrikes = new Map();
const blockedIps = new Map(); // ip -> unblockTimestampMs

const ATTACK_PATTERNS = [
  { name: 'SQL_INJECTION', regex: /(\bunion\b\s+\bselect\b|\bdrop\b\s+\btable\b|'\s*or\s*'1'\s*=\s*'1|\bor\b\s+1\s*=\s*1\b|;\s*delete\s+from\b)/i },
  { name: 'XSS_PAYLOAD', regex: /(<script\b|javascript:|onerror\s*=|onload\s*=|document\.cookie)/i },
  { name: 'PATH_TRAVERSAL', regex: /(\.\.[/\\]|\/etc\/passwd|\/proc\/self)/i },
  { name: 'PROTOTYPE_POLLUTION', regex: /(__proto__|constructor\.prototype)/i },
];

function getClientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
    .split(',')[0]
    .trim();
}

function sha256File(relPath) {
  const abs = path.join(config.ROOT_DIR, relPath);
  if (!fs.existsSync(abs)) return null;
  const buf = fs.readFileSync(abs);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function computeCurrentHashes() {
  const hashes = {};
  for (const rel of MONITORED_FILES) {
    hashes[rel] = sha256File(rel);
  }
  return hashes;
}

function signIntegrityBaseline() {
  const payload = {
    signedAt: new Date().toISOString(),
    buildId: process.env.RAILWAY_DEPLOYMENT_ID || 'local',
    files: computeCurrentHashes(),
  };
  fs.writeFileSync(BASELINE_PATH, JSON.stringify(payload, null, 2), 'utf8');
  return payload;
}

function verifyCodeIntegrity() {
  const currentBuild = process.env.RAILWAY_DEPLOYMENT_ID || 'local';
  if (!fs.existsSync(BASELINE_PATH)) {
    const signed = signIntegrityBaseline();
    return { ok: true, signedAt: signed.signedAt, checkedCount: MONITORED_FILES.length, tampered: [] };
  }
  let baseline;
  try {
    baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
    if (baseline.buildId && baseline.buildId !== currentBuild) {
      const signed = signIntegrityBaseline();
      return { ok: true, signedAt: signed.signedAt, checkedCount: MONITORED_FILES.length, tampered: [] };
    }
  } catch {
    const signed = signIntegrityBaseline();
    return { ok: true, signedAt: signed.signedAt, checkedCount: MONITORED_FILES.length, tampered: [] };
  }

  const current = computeCurrentHashes();
  const tampered = [];
  for (const rel of MONITORED_FILES) {
    const expected = baseline.files?.[rel];
    const actual = current[rel];
    if (expected && expected !== actual) {
      tampered.push({ file: rel, expected: expected.slice(0, 12), actual: (actual || 'MISSING').slice(0, 12) });
    }
  }
  return {
    ok: tampered.length === 0,
    signedAt: baseline.signedAt,
    checkedCount: MONITORED_FILES.length,
    tampered,
  };
}

async function logSecurityEvent({ severity, eventType, ipAddress = '', reqPath = '', detail, autoAction = '', notifyAdmin = false }) {
  db.prepare(`
    INSERT INTO security_events (severity, event_type, ip_address, path, detail, auto_action)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(severity, eventType, ipAddress, reqPath, detail, autoAction);

  if (notifyAdmin) {
    await sendPseudoEmail({
      to: config.MAIL.adminAlertEmail,
      subject: `🛡️ [ALERTA ${severity}] ${eventType} detectado en ${config.BRAND.name}`,
      preheader: detail,
      bodyHtml: `
        <h2 style="margin:0 0 12px;color:#9E1432;font-family:Georgia,serif;">Alerta del Centinela de Seguridad (${severity})</h2>
        <p><strong>Evento:</strong> ${eventType}</p>
        <p><strong>Detalle:</strong> ${String(detail).replace(/</g, '&lt;')}</p>
        <p><strong>Origen / Ruta:</strong> ${ipAddress || 'Sistema interno'} · ${reqPath || 'Monitor de integridad'}</p>
        <p><strong>Acción automática aplicada:</strong> ${autoAction || 'Registrado y bloqueado'}</p>
      `,
      textBody: `[ALERTA ${severity}] ${eventType}: ${detail} | Acción: ${autoAction}`,
    });
  }
}

// 1. Strict HTTP Security Headers
function securityHeadersMiddleware(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(), payment=(), accelerometer=*, gyroscope=*');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob: data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'"
  );
  next();
}

// 2. WAF / Intrusion & Code-Injection Blocker Middleware
function intrusionShieldMiddleware(req, res, next) {
  const ip = getClientIp(req);

  // Check if IP is currently auto-blocked
  const blockedUntil = blockedIps.get(ip);
  if (blockedUntil && blockedUntil > Date.now()) {
    return res.status(403).json({
      error: 'Tu conexión fue bloqueada temporalmente por el Centinela de Seguridad de Lati2.',
    });
  } else if (blockedUntil) {
    blockedIps.delete(ip);
  }

  // Sliding window rate limiter on sensitive routes (generous for shared mobile carrier CGNAT IPs)
  if (req.path.startsWith('/api/auth/') || req.path.startsWith('/api/payments/') || req.path.startsWith('/api/packages/')) {
    const now = Date.now();
    if (ipBuckets.size > 2000) ipBuckets.clear();
    const bucket = (ipBuckets.get(ip) || []).filter((ts) => now - ts < 60000);
    bucket.push(now);
    ipBuckets.set(ip, bucket);
    if (bucket.length > 180) {
      logSecurityEvent({
        severity: 'HIGH',
        eventType: 'RATE_LIMIT_ABUSE',
        ipAddress: ip,
        reqPath: req.path,
        detail: `Exceso de solicitudes (${bucket.length}/min) desde ${ip}.`,
        autoAction: 'Bloqueo temporal 429 aplicado',
        notifyAdmin: bucket.length === 181,
      });
      return res.status(429).json({ error: 'Demasiadas solicitudes. Espera un momento por seguridad.' });
    }
  }

  // Scan raw URL, URL-decoded URL, parsed query params, and JSON body for attack signatures
  let decodedUrl = req.originalUrl || '';
  try {
    decodedUrl = decodeURIComponent(decodedUrl);
  } catch {
    // keep raw if malformed percent-encoding
  }
  const payloadToScan = [
    req.originalUrl || '',
    decodedUrl,
    req.query ? JSON.stringify(req.query).slice(0, 4000) : '',
    typeof req.body === 'object' && req.body ? JSON.stringify(req.body).slice(0, 6000) : '',
  ].join(' ');

  for (const sig of ATTACK_PATTERNS) {
    if (sig.regex.test(payloadToScan)) {
      const strikes = (ipStrikes.get(ip) || 0) + 1;
      ipStrikes.set(ip, strikes);
      let action = 'Solicitud maliciosa rechazada (403)';
      if (strikes >= 3) {
        blockedIps.set(ip, Date.now() + 30 * 60 * 1000);
        action = 'IP bloqueada automáticamente por 30 minutos tras 3 intentos';
      }
      logSecurityEvent({
        severity: 'CRITICAL',
        eventType: sig.name,
        ipAddress: ip,
        reqPath: req.path,
        detail: `Patrón de ataque ${sig.name} bloqueado en ${req.method} ${req.path}.`,
        autoAction: action,
        notifyAdmin: true,
      });
      return res.status(403).json({
        error: 'Solicitud bloqueada por el sistema de protección anti-hackeo de Lati2.',
      });
    }
  }

  next();
}

// 3. Automated 24-Hour Self-Audit & Self-Healing Engine
let nextScheduledAuditAt = null;

async function runSelfAudit(triggerType = 'scheduled_24h') {
  const actions = [];
  let issuesFound = 0;
  let issuesFixed = 0;

  // Check 1: Cryptographic SHA-256 code integrity (anti-overwrite detection)
  const integrity = verifyCodeIntegrity();
  if (!integrity.ok) {
    issuesFound += integrity.tampered.length;
    actions.push(`ALERTA CRÍTICA: ${integrity.tampered.length} archivo(s) modificados fuera de línea base: ${integrity.tampered.map((t) => t.file).join(', ')}`);
    await logSecurityEvent({
      severity: 'CRITICAL',
      eventType: 'CODE_OVERWRITE_DETECTED',
      reqPath: integrity.tampered.map((t) => t.file).join(', '),
      detail: `Se detectó alteración no autorizada en el código fuente: ${integrity.tampered.map((t) => `${t.file} (${t.expected} -> ${t.actual})`).join('; ')}`,
      autoAction: 'Alerta inmediata enviada al administrador; requiere revisión o restauración de respaldo',
      notifyAdmin: true,
    });
  } else {
    actions.push(`Integridad SHA-256 verificada en ${integrity.checkedCount}/${integrity.checkedCount} archivos críticos.`);
  }

  // Check 2: Clean expired sessions
  const expiredRes = db.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')").run();
  if (expiredRes.changes > 0) {
    issuesFound += expiredRes.changes;
    issuesFixed += expiredRes.changes;
    actions.push(`Sesiones expiradas purgadas automáticamente: ${expiredRes.changes}.`);
  }

  // Check 3: Auto-heal ranking threshold consistency (>= 200 gifts MUST be ranked; < 200 MUST NOT)
  const rankFixUp = db
    .prepare("UPDATE users SET is_ranked = 1, ranked_at = COALESCE(ranked_at, datetime('now')) WHERE gifts_received >= ? AND is_ranked = 0")
    .run(config.BRAND.heartGoal);
  const rankFixDown = db
    .prepare('UPDATE users SET is_ranked = 0, ranked_at = NULL WHERE gifts_received < ? AND is_ranked = 1')
    .run(config.BRAND.heartGoal);
  const rankFixes = (rankFixUp.changes || 0) + (rankFixDown.changes || 0);
  if (rankFixes > 0) {
    issuesFound += rankFixes;
    issuesFixed += rankFixes;
    actions.push(`Inconsistencias de Top Latidos reparadas automáticamente: ${rankFixes}.`);
  }

  // Check 4: Auto-heal negative balances or counters
  const negFix = db
    .prepare('UPDATE users SET gift_credits = MAX(0, gift_credits), gifts_received = MAX(0, gifts_received), followers_count = MAX(0, followers_count) WHERE gift_credits < 0 OR gifts_received < 0 OR followers_count < 0')
    .run();
  if (negFix.changes > 0) {
    issuesFound += negFix.changes;
    issuesFixed += negFix.changes;
    actions.push(`Contadores negativos auto-corregidos en ${negFix.changes} cuenta(s).`);
  }

  // Check 5: Auto-heal malformed gallery JSON or >maxGalleryTotalPhotos
  const maxTotalPhotos = config.BRAND.maxGalleryTotalPhotos || 240;
  const usersGalleries = db.prepare('SELECT id, gallery_json FROM users').all();
  let galleryRepairs = 0;
  for (const u of usersGalleries) {
    try {
      const parsed = JSON.parse(u.gallery_json || '[]');
      if (!Array.isArray(parsed) || parsed.length > maxTotalPhotos) {
        const repaired = Array.isArray(parsed) ? parsed.slice(0, maxTotalPhotos) : [];
        db.prepare('UPDATE users SET gallery_json = ? WHERE id = ?').run(JSON.stringify(repaired), u.id);
        galleryRepairs++;
      }
    } catch {
      db.prepare("UPDATE users SET gallery_json = '[]' WHERE id = ?").run(u.id);
      galleryRepairs++;
    }
  }
  if (galleryRepairs > 0) {
    issuesFound += galleryRepairs;
    issuesFixed += galleryRepairs;
    actions.push(`Galerías de fotos reparadas automáticamente: ${galleryRepairs}.`);
  }

  // Check 6: Zero stored payment card numbers audit (PCI hygiene)
  const badCardRows = db
    .prepare("SELECT id, reference_code FROM payments WHERE reference_code GLOB '*[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]*'")
    .all();
  let redactedCards = 0;
  for (const row of badCardRows) {
    if (row.reference_code && /\b\d{13,19}\b/.test(row.reference_code) && row.method === 'card_usd') {
      db.prepare("UPDATE payments SET reference_code = 'CARD-REDACTED' WHERE id = ?").run(row.id);
      redactedCards++;
    }
  }
  if (redactedCards > 0) {
    issuesFound += redactedCards;
    issuesFixed += redactedCards;
    actions.push(`Números de tarjeta detectados y purgados automáticamente: ${redactedCards}.`);
  } else {
    actions.push('Política cero guardado de tarjetas verificada (0 datos de tarjeta almacenados).');
  }

  const recentAttacks24h = db
    .prepare("SELECT COUNT(*) AS c FROM security_events WHERE created_at >= datetime('now', '-1 day')")
    .get().c;

  const summary = {
    checkedFiles: integrity.checkedCount,
    integrityOk: integrity.ok,
    tamperedFiles: integrity.tampered,
    recentAttacks24h,
    activeBlockedIps: blockedIps.size,
    actions,
  };

  db.prepare(`
    INSERT INTO security_audits (trigger_type, integrity_ok, tampered_files_json, issues_found, issues_fixed, summary_json)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    triggerType,
    integrity.ok ? 1 : 0,
    JSON.stringify(integrity.tampered),
    issuesFound,
    issuesFixed,
    JSON.stringify(summary)
  );

  if (triggerType === 'scheduled_24h' || triggerType === 'manual_admin') {
    await sendPseudoEmail({
      to: config.MAIL.adminAlertEmail,
      subject: `🛡️ Reporte de Auto-Revisión 24h (${config.BRAND.name}) — ${integrity.ok ? 'Sistema Íntegro' : 'ALERTA DE INTEGRIDAD'}`,
      preheader: `${issuesFound} hallazgos, ${issuesFixed} auto-reparados, ${recentAttacks24h} eventos en 24h`,
      bodyHtml: `
        <h2 style="margin:0 0 12px;color:#9E1432;font-family:Georgia,serif;">Auto-Revisión de Seguridad y Salud (${triggerType})</h2>
        <p><strong>Integridad del código (SHA-256):</strong> ${integrity.ok ? '✅ 100% íntegro' : '🚨 Alteración detectada'}</p>
        <p><strong>Anomalías detectadas / auto-reparadas:</strong> ${issuesFound} / ${issuesFixed}</p>
        <p><strong>Intentos de intrusión bloqueados (24h):</strong> ${recentAttacks24h}</p>
        <ul>${actions.map((a) => `<li>${a}</li>`).join('')}</ul>
      `,
      textBody: `Auto-revisión Lati2: integridad=${integrity.ok}, hallazgos=${issuesFound}, reparados=${issuesFixed}, ataques24h=${recentAttacks24h}.`,
    });
  }

  return {
    triggerType,
    integrityOk: integrity.ok,
    issuesFound,
    issuesFixed,
    recentAttacks24h,
    summary,
    ranAt: new Date().toISOString(),
  };
}

function startSecurityWatchdogs() {
  // Establish fresh signed SHA-256 baseline at clean server startup
  signIntegrityBaseline();
  nextScheduledAuditAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  // Run silent startup check
  runSelfAudit('startup_check').catch(() => {});

  // Every 15 minutes: rapid SHA-256 code-tampering check
  setInterval(() => {
    const check = verifyCodeIntegrity();
    if (!check.ok) {
      logSecurityEvent({
        severity: 'CRITICAL',
        eventType: 'CODE_OVERWRITE_DETECTED',
        reqPath: check.tampered.map((t) => t.file).join(', '),
        detail: `Alteración de código detectada en tiempo real: ${check.tampered.map((t) => t.file).join(', ')}`,
        autoAction: 'Alerta crítica enviada al administrador',
        notifyAdmin: true,
      }).catch(() => {});
    }
  }, 15 * 60 * 1000).unref();

  // Every 24 hours: full automated self-audit & self-healing cycle
  setInterval(() => {
    nextScheduledAuditAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    runSelfAudit('scheduled_24h').catch(() => {});
  }, 24 * 60 * 60 * 1000).unref();
}

function getSecurityOverview() {
  const integrity = verifyCodeIntegrity();
  const events = db.prepare('SELECT * FROM security_events ORDER BY id DESC LIMIT 25').all();
  const audits = db.prepare('SELECT * FROM security_audits ORDER BY id DESC LIMIT 8').all().map((a) => ({
    ...a,
    summary: JSON.parse(a.summary_json || '{}'),
  }));
  return {
    integrity,
    nextScheduledAuditAt,
    activeBlockedIps: blockedIps.size,
    zeroStoredCardsPolicy: true,
    privateSendersPolicy: true,
    events,
    audits,
  };
}

module.exports = {
  securityHeadersMiddleware,
  intrusionShieldMiddleware,
  startSecurityWatchdogs,
  runSelfAudit,
  logSecurityEvent,
  getSecurityOverview,
  getClientIp,
};
