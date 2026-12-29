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
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');

const GIFT_PACKAGES = [
  {
    slug: 'pack-10',
    name: 'Pack Chispa',
    credits: 10,
    discountPct: 5,
    regularUsd: 10.0,
    priceUsd: 9.5,
    savingsUsd: 0.5,
    badge: '5% OFF',
    tagline: 'Ideal para empezar a impulsar corazones sin pagar uno por uno.',
  },
  {
    slug: 'pack-20',
    name: 'Pack Romance',
    credits: 20,
    discountPct: 10,
    regularUsd: 20.0,
    priceUsd: 18.0,
    savingsUsd: 2.0,
    badge: '10% OFF',
    tagline: 'Tu saldo listo para regalar obsequios al instante.',
  },
  {
    slug: 'pack-50',
    name: 'Pack Estelar',
    credits: 50,
    discountPct: 15,
    regularUsd: 50.0,
    priceUsd: 42.5,
    savingsUsd: 7.5,
    badge: '15% OFF · Popular',
    tagline: 'Ahorra $7,50 USD y sube rápidamente a tu favorito al Top Latidos.',
  },
  {
    slug: 'pack-100',
    name: 'Pack Corona VIP',
    credits: 100,
    discountPct: 20,
    regularUsd: 100.0,
    priceUsd: 80.0,
    savingsUsd: 20.0,
    badge: '20% OFF · Mejor valor',
    tagline: 'Máximo descuento: 100 obsequios listos para enviar al instante.',
  },
];

const DB_PATH = process.env.DB_PATH || path.join(ROOT_DIR, 'server', 'latido.sqlite');
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(path.dirname(DB_PATH), 'uploads');

module.exports = {
  ROOT_DIR,
  PORT: Number(process.env.PORT || 3000),
  APP_URL: process.env.APP_URL || 'http://localhost:3000',
  DB_PATH,
  UPLOADS_DIR,

  BRAND: {
    name: process.env.BRAND_NAME || 'Lati2',
    tagline: 'Top Latidos · Sin fronteras',
    country: 'Global · Sin fronteras',
    heartGoal: 200,
    giftPriceUsd: 1.0,
    maxGalleryPhotos: 1000,
    maxGalleryPhotosPerMonth: 999,
    maxGalleryTotalPhotos: 1000,
    maxCapacityUsers: 100000,
  },

  GIFT_PACKAGES,

  PAYMENTS: {
    defaultBcvRate: Number(process.env.BCV_RATE || 948.9664),
    pagoMovil: {
      bank: process.env.PAGO_MOVIL_BANK || 'Banco de Venezuela (0102)',
      phone: process.env.PAGO_MOVIL_PHONE || '0414-251-3869',
      documentId: process.env.PAGO_MOVIL_ID || 'V-17440055',
      holder: process.env.PAGO_MOVIL_HOLDER || 'Lati2 Pagos Verificados',
    },
    binance: {
      // On-chain USDT deposit addresses never expose your Binance username or personal name
      trc20Address: process.env.BINANCE_TRC20 || 'TQHH3PFAXoKSHzUQwbH43mB65jsn1Mu5Md',
      bep20Address: process.env.BINANCE_BEP20 || '0xfc0b24a907023aba72b952566fa90b456fdeb56e',
      binancePayId: process.env.BINANCE_PAY_ID || '',
      minUsd: Number(process.env.BINANCE_MIN_USD || 10),
    },
    stripe: {
      enabled: Boolean(process.env.STRIPE_SECRET_KEY),
      secretKey: process.env.STRIPE_SECRET_KEY || '',
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '',
    },
  },

  MAIL: {
    fromName: process.env.MAIL_FROM_NAME || 'Lati2 Notificaciones',
    fromAddress: process.env.MAIL_FROM_ADDRESS || 'notificaciones@lati2.app',
    securityFromAddress: process.env.SECURITY_FROM_ADDRESS || 'seguridad@lati2.app',
    adminAlertEmail: process.env.ADMIN_ALERT_EMAIL || 'admin@latido.app',
    replyTo: process.env.MAIL_REPLY_TO || 'no-responder@lati2.app',
    resendApiKey: process.env.RESEND_API_KEY || '',
    brevoApiKey: process.env.BREVO_API_KEY || '',
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: Number(process.env.SMTP_PORT || 587),
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
  },

  DRIVE: {
    folderName: process.env.DRIVE_BACKUP_FOLDER || 'Lati2_Backups',
    cliPath: '/opt/antigravity/bin/gdrive',
  },
};
