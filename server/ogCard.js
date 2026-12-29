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
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const QRCode = require('qrcode');
const config = require('./config');

const PUBLIC_DIR = path.join(config.ROOT_DIR, 'public');
const FALLBACK_AVATAR = path.join(PUBLIC_DIR, 'assets', 'brand', 'app-icon.jpg');

// Lightweight in-memory LRU cache (max 250 cards) so WhatsApp/FB/IG crawlers get instant responses
const CARD_CACHE = new Map();
const MAX_CACHE_ENTRIES = 250;

const PALETTES = {
  femenino: {
    bg1: '#17091D',
    bg2: '#3B0E3F',
    bg3: '#7C1549',
    orb1: '#FF3D8B',
    orb2: '#FF7A59',
    orb3: '#A855F7',
    accent1: '#FF2E7E',
    accent2: '#FF7B54',
    liquidTop: '#FF6BB0',
    liquidMid: '#E11D6D',
    liquidBot: '#9B0F50',
    pillText: '#FFD6E8',
  },
  masculino: {
    bg1: '#071326',
    bg2: '#0E244D',
    bg3: '#143B7B',
    orb1: '#2563EB',
    orb2: '#06B6D4',
    orb3: '#6366F1',
    accent1: '#3B82F6',
    accent2: '#06B6D4',
    liquidTop: '#38BDF8',
    liquidMid: '#2563EB',
    liquidBot: '#1E3A8A',
    pillText: '#BAE6FD',
  },
  lavanda: {
    bg1: '#140B29',
    bg2: '#2B1156',
    bg3: '#53198F',
    orb1: '#A855F7',
    orb2: '#EC4899',
    orb3: '#38BDF8',
    accent1: '#A855F7',
    accent2: '#EC4899',
    liquidTop: '#C084FC',
    liquidMid: '#9333EA',
    liquidBot: '#581C87',
    pillText: '#F3E8FF',
  },
  esmeralda: {
    bg1: '#061B1A',
    bg2: '#0B3532',
    bg3: '#0E584E',
    orb1: '#10B981',
    orb2: '#06B6D4',
    orb3: '#F59E0B',
    accent1: '#10B981',
    accent2: '#06B6D4',
    liquidTop: '#34D399',
    liquidMid: '#059669',
    liquidBot: '#065F46',
    pillText: '#D1FAE5',
  },
};

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveAvatarDiskPath(avatarUrl) {
  const raw = String(avatarUrl || '').trim();
  if (raw.startsWith('/assets/uploads/')) {
    const filename = path.basename(raw);
    const volPath = path.join(config.UPLOADS_DIR, filename);
    if (fs.existsSync(volPath)) return volPath;
    const pubPath = path.join(PUBLIC_DIR, 'assets', 'uploads', filename);
    if (fs.existsSync(pubPath)) return pubPath;
  } else if (raw.startsWith('/assets/')) {
    const cleanRel = raw.replace(/^\/+/, '').replace(/\.\./g, '');
    const pubPath = path.join(PUBLIC_DIR, cleanRel);
    if (fs.existsSync(pubPath)) return pubPath;
  }
  return FALLBACK_AVATAR;
}

async function buildCircularAvatarBuffer(avatarUrl, size = 196) {
  const filePath = resolveAvatarDiskPath(avatarUrl);
  const circleMask = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#ffffff"/></svg>`
  );
  try {
    return await sharp(filePath)
      .rotate()
      .resize(size, size, { fit: 'cover', position: 'attention' })
      .composite([{ input: circleMask, blend: 'dest-in' }])
      .png()
      .toBuffer();
  } catch {
    return await sharp(FALLBACK_AVATAR)
      .resize(size, size, { fit: 'cover' })
      .composite([{ input: circleMask, blend: 'dest-in' }])
      .png()
      .toBuffer();
  }
}

async function buildQrBuffer(url, size = 148) {
  const qrPng = await QRCode.toBuffer(url, {
    type: 'png',
    width: size,
    margin: 1,
    color: { dark: '#170B22', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });
  return sharp(qrPng).resize(size, size).png().toBuffer();
}

function pickPaletteKey(user) {
  const theme = String(user?.theme || '').toLowerCase();
  if (PALETTES[theme]) return theme;
  const g = String(user?.gender || '').toLowerCase();
  if (g === 'male' || g === 'hombre' || g === 'masculino') return 'masculino';
  return 'femenino';
}

/**
 * Render a 1200x630 JPEG Open Graph Contact Card for WhatsApp, Facebook, Instagram & X.
 * Always stays well under WhatsApp's 300KB limit while showcasing the user's real photo,
 * liquid heart progress, scannable QR code, and direct profile URL.
 */
function cleanSvgText(raw) {
  let s = String(raw || '');
  // Convert Regional Indicator flag emoji pairs (e.g. 🇻🇪 -> VE) into clean ASCII ISO codes
  s = s.replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, (pair) => {
    const cps = [...pair].map((ch) => ch.codePointAt(0) - 0x1f1e6 + 65);
    return String.fromCharCode(...cps);
  });
  // Remove any remaining non-BMP emoji/pictographs that DejaVu Sans lacks
  s = s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '');
  return s.replace(/\s+/g, ' ').trim();
}

async function renderUserOgCardJpeg(user, { origin, brandName = 'Lati2' }) {
  const alias = String(user.alias || 'lati2');
  const displayName = cleanSvgText(user.displayName || user.display_name || alias).slice(0, 22) || alias;
  const city = cleanSvgText(user.city || 'Sin fronteras').slice(0, 22) || 'Sin fronteras';
  const gifts = Math.max(0, Number(user.giftsReceived ?? user.gifts_received ?? 0));
  const goal = config.BRAND.heartGoal || 200;
  const isRanked = Boolean(user.isRanked || gifts >= goal);
  const rankPos = Number(user.rankPosition || 0);
  const palKey = pickPaletteKey(user);
  const pal = PALETTES[palKey] || PALETTES.femenino;
  const cleanHost = String(origin || 'https://lati2-production.up.railway.app').replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const profileUrl = `${String(origin || 'https://lati2-production.up.railway.app').replace(/\/+$/, '')}/u/${encodeURIComponent(alias)}`;
  const shortUrlText = `${cleanHost}/u/${alias}`.slice(0, 46);

  const cacheKey = `v2|${alias}|${displayName}|${city}|${gifts}|${rankPos}|${user.avatarUrl || user.avatar_url || ''}|${palKey}|${cleanHost}`;
  const cached = CARD_CACHE.get(cacheKey);
  if (cached) return cached;

  const pct = Math.min(1, Math.max(0.16, gifts / goal));
  const pctLabel = Math.min(100, Math.round((gifts / goal) * 100));
  // Heart centered nicely left of QR inside right glass panel (646..1130)
  const hCx = 788;
  const hCy = 242;
  const fillTopY = Math.round(hCy + 82 - pct * 172);
  const barX = 686;
  const barW = 404;
  const barFillW = Math.max(24, Math.round(barW * Math.min(1, gifts / goal)));

  const statusPill = isRanked && rankPos > 0
    ? `TOP LATIDOS #${rankPos}`
    : `${pctLabel}% HACIA TOP LATIDOS`;

  const aliasCityText = `@${alias} · ${city}`.slice(0, 29);
  const fontStack = 'DejaVu Sans, Liberation Sans, Arial, sans-serif';

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${pal.bg1}"/>
      <stop offset="52%" stop-color="${pal.bg2}"/>
      <stop offset="100%" stop-color="${pal.bg3}"/>
    </linearGradient>
    <radialGradient id="orbA" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="${pal.orb1}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${pal.orb1}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orbB" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="${pal.orb2}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${pal.orb2}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orbC" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="${pal.orb3}" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="${pal.orb3}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="frameRim" x1="36" y1="32" x2="1164" y2="598" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.46"/>
      <stop offset="50%" stop-color="${pal.accent1}" stop-opacity="0.88"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.35"/>
    </linearGradient>
    <linearGradient id="ring" x1="70" y1="140" x2="290" y2="360" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${pal.accent1}"/>
      <stop offset="50%" stop-color="#FDE047"/>
      <stop offset="100%" stop-color="${pal.accent2}"/>
    </linearGradient>
    <linearGradient id="ctaGrad" x1="76" y1="422" x2="604" y2="494" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${pal.accent1}"/>
      <stop offset="100%" stop-color="${pal.accent2}"/>
    </linearGradient>
    <linearGradient id="liqGrad" x1="0" y1="${hCy - 95}" x2="0" y2="${hCy + 95}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${pal.liquidTop}"/>
      <stop offset="55%" stop-color="${pal.liquidMid}"/>
      <stop offset="100%" stop-color="${pal.liquidBot}"/>
    </linearGradient>
    <linearGradient id="barGrad" x1="${barX}" y1="0" x2="${barX + barW}" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${pal.accent1}"/>
      <stop offset="100%" stop-color="${pal.accent2}"/>
    </linearGradient>
    <clipPath id="heartClip">
      <path d="M ${hCx} ${hCy + 82}
        C ${hCx - 108} ${hCy + 14}, ${hCx - 122} ${hCy - 78}, ${hCx - 50} ${hCy - 96}
        C ${hCx - 16} ${hCy - 105}, ${hCx} ${hCy - 72}, ${hCx} ${hCy - 55}
        C ${hCx} ${hCy - 72}, ${hCx + 16} ${hCy - 105}, ${hCx + 50} ${hCy - 96}
        C ${hCx + 122} ${hCy - 78}, ${hCx + 108} ${hCy + 14}, ${hCx} ${hCy + 82} Z"/>
    </clipPath>
  </defs>

  <!-- Rich Mesh Background + Aurora Orbs -->
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="170" cy="110" r="320" fill="url(#orbA)"/>
  <circle cx="1050" cy="150" r="300" fill="url(#orbB)"/>
  <circle cx="660" cy="540" r="310" fill="url(#orbC)"/>

  <!-- Subtle ECG Heartbeat Background Line near bottom -->
  <path d="M 0 564 L 220 564 L 242 536 L 264 588 L 288 522 L 310 578 L 332 564 L 1200 564"
        fill="none" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Frosted Glass Main Card -->
  <rect x="36" y="32" width="1128" height="566" rx="40" fill="#120E1E" fill-opacity="0.54" stroke="url(#frameRim)" stroke-width="2.5"/>

  <!-- Top Brand Header (Left) -->
  <g transform="translate(76, 66)">
    <rect x="0" y="0" width="154" height="44" rx="22" fill="#FFFFFF" fill-opacity="0.12" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="1.2"/>
    <path d="M 27 32 C 18 26, 15 19, 19 14 C 22 11, 26 12, 27 16 C 28 12, 32 11, 35 14 C 39 19, 36 26, 27 32 Z" fill="url(#ctaGrad)"/>
    <text x="48" y="29" fill="#FFFFFF" font-family="${fontStack}" font-size="22" font-weight="700" letter-spacing="-0.5">${escapeXml(brandName)}</text>
  </g>

  <!-- Live Top Latidos Status Pill -->
  <g transform="translate(246, 66)">
    <rect x="0" y="0" width="276" height="44" rx="22" fill="${pal.accent1}" fill-opacity="0.20" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="1.2"/>
    <circle cx="24" cy="22" r="5.5" fill="#4ADE80"/>
    <text x="40" y="28" fill="#FFFFFF" font-family="${fontStack}" font-size="14" font-weight="700" letter-spacing="0.6">${escapeXml(statusPill)}</text>
  </g>

  <!-- Glowing Avatar Ring (Actual Circular Photo Composited on Top at x=88, y=156) -->
  <circle cx="186" cy="254" r="105" fill="none" stroke="url(#ring)" stroke-width="6"/>
  <circle cx="186" cy="254" r="98" fill="#1D152B"/>

  <!-- User Display Name + Handle Pill (Right of Avatar) -->
  <text x="318" y="226" fill="#FFFFFF" font-family="${fontStack}" font-size="44" font-weight="700" letter-spacing="-1">${escapeXml(displayName)}</text>
  <rect x="318" y="246" width="${Math.min(316, Math.max(184, Math.round(aliasCityText.length * 10.8) + 42))}" height="38" rx="19" fill="#FFFFFF" fill-opacity="0.14"/>
  <text x="336" y="271" fill="${pal.pillText}" font-family="${fontStack}" font-size="17" font-weight="700">${escapeXml(aliasCityText)}</text>

  <text x="318" y="324" fill="#FFFFFF" fill-opacity="0.88" font-family="${fontStack}" font-size="19" font-weight="400">Llena mi corazón con un regalo y</text>
  <text x="318" y="352" fill="#FFFFFF" fill-opacity="0.88" font-family="${fontStack}" font-size="19" font-weight="400">súbeme al Top Latidos en vivo.</text>

  <!-- Glowing Direct Profile CTA Button -->
  <rect x="76" y="422" width="528" height="72" rx="36" fill="url(#ctaGrad)"/>
  <text x="340" y="467" text-anchor="middle" fill="#FFFFFF" font-family="${fontStack}" font-size="23" font-weight="700">Toca aquí para ver perfil y regalar  &#8594;</text>

  <!-- Visible Direct Profile Link -->
  <text x="84" y="538" fill="#FFFFFF" fill-opacity="0.72" font-family="${fontStack}" font-size="17" font-weight="600">${escapeXml(shortUrlText)}</text>

  <!-- Right Glass Panel: Liquid Heart + Counter + QR -->
  <rect x="646" y="64" width="484" height="502" rx="32" fill="#FFFFFF" fill-opacity="0.07" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="1.5"/>

  <!-- Luminous Liquid Heart Backdrop -->
  <path d="M ${hCx} ${hCy + 82}
    C ${hCx - 108} ${hCy + 14}, ${hCx - 122} ${hCy - 78}, ${hCx - 50} ${hCy - 96}
    C ${hCx - 16} ${hCy - 105}, ${hCx} ${hCy - 72}, ${hCx} ${hCy - 55}
    C ${hCx} ${hCy - 72}, ${hCx + 16} ${hCy - 105}, ${hCx + 50} ${hCy - 96}
    C ${hCx + 122} ${hCy - 78}, ${hCx + 108} ${hCy + 14}, ${hCx} ${hCy + 82} Z"
    fill="#FFFFFF" fill-opacity="0.12"/>

  <!-- Clipped Liquid Fill inside Heart -->
  <g clip-path="url(#heartClip)">
    <path d="M ${hCx - 150} ${fillTopY + 6}
      Q ${hCx - 55} ${fillTopY - 12}, ${hCx} ${fillTopY + 4}
      Q ${hCx + 58} ${fillTopY + 18}, ${hCx + 150} ${fillTopY - 6}
      L ${hCx + 150} ${hCy + 130}
      L ${hCx - 150} ${hCy + 130} Z"
      fill="url(#liqGrad)"/>
    <path d="M ${hCx - 130} ${fillTopY + 6}
      Q ${hCx - 55} ${fillTopY - 12}, ${hCx} ${fillTopY + 4}
      Q ${hCx + 58} ${fillTopY + 18}, ${hCx + 130} ${fillTopY - 6}"
      fill="none" stroke="#FFFFFF" stroke-opacity="0.72" stroke-width="3"/>
    <ellipse cx="${hCx - 48}" cy="${hCy - 52}" rx="24" ry="11" transform="rotate(-32 ${hCx - 48} ${hCy - 52})" fill="#FFFFFF" fill-opacity="0.34"/>
  </g>

  <!-- Crisp Heart Outline -->
  <path d="M ${hCx} ${hCy + 82}
    C ${hCx - 108} ${hCy + 14}, ${hCx - 122} ${hCy - 78}, ${hCx - 50} ${hCy - 96}
    C ${hCx - 16} ${hCy - 105}, ${hCx} ${hCy - 72}, ${hCx} ${hCy - 55}
    C ${hCx} ${hCy - 72}, ${hCx + 16} ${hCy - 105}, ${hCx + 50} ${hCy - 96}
    C ${hCx + 122} ${hCy - 78}, ${hCx + 108} ${hCy + 14}, ${hCx} ${hCy + 82} Z"
    fill="none" stroke="#FFFFFF" stroke-opacity="0.92" stroke-width="4"/>

  <!-- Scannable QR Code White Card (Right Side of Panel) -->
  <rect x="928" y="138" width="166" height="196" rx="22" fill="#FFFFFF"/>
  <text x="1011" y="320" text-anchor="middle" fill="#170B22" font-family="${fontStack}" font-size="13" font-weight="700">ESCANEA QR</text>

  <!-- Gift Count & Full-Width Progress Bar (Centered across Right Panel) -->
  <text x="888" y="400" text-anchor="middle" fill="#FFFFFF" font-family="${fontStack}" font-size="42" font-weight="700">${gifts} / ${goal}</text>
  <text x="888" y="428" text-anchor="middle" fill="${pal.pillText}" font-family="${fontStack}" font-size="15" font-weight="700" letter-spacing="0.8">REGALOS RECIBIDOS</text>

  <rect x="${barX}" y="448" width="${barW}" height="12" rx="6" fill="#FFFFFF" fill-opacity="0.16"/>
  <rect x="${barX}" y="448" width="${barFillW}" height="12" rx="6" fill="url(#barGrad)"/>

  <!-- Direct Link Tag at bottom of Right Panel -->
  <text x="888" y="518" text-anchor="middle" fill="#FFFFFF" fill-opacity="0.80" font-family="${fontStack}" font-size="16" font-weight="600">Tarjeta oficial de contacto · Lati2</text>
</svg>`;

  const [avatarPng, qrPng] = await Promise.all([
    buildCircularAvatarBuffer(user.avatarUrl || user.avatar_url, 196),
    buildQrBuffer(profileUrl, 148),
  ]);

  const jpegBuf = await sharp(Buffer.from(svg))
    .composite([
      { input: avatarPng, left: 88, top: 156 },
      { input: qrPng, left: 937, top: 148 },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();

  if (CARD_CACHE.size >= MAX_CACHE_ENTRIES) {
    const firstKey = CARD_CACHE.keys().next().value;
    if (firstKey) CARD_CACHE.delete(firstKey);
  }
  CARD_CACHE.set(cacheKey, jpegBuf);
  return jpegBuf;
}

module.exports = { renderUserOgCardJpeg };
