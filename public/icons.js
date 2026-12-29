/**
 * ============================================================================
 * LATI2 — PROPIEDAD INTELECTUAL Y TITULARIDAD EXCLUSIVA
 * ----------------------------------------------------------------------------
 * Titular exclusivo: Marlon Julio Pérez Gómez — C.I. V-17.440.055 — Venezolano.
 * Copyright (c) 2026 Marlon Julio Pérez Gómez. Todos los derechos reservados.
 * ============================================================================
 */
window.LATI2_ICONS = (() => {
  const ui = {
    heart: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20.6c-.4 0-.8-.15-1.15-.42C6.7 16.95 3 13.7 3 9.35 3 6.22 5.42 4 8.35 4c1.58 0 2.98.76 3.65 1.94C12.67 4.76 14.07 4 15.65 4 18.58 4 21 6.22 21 9.35c0 4.35-3.7 7.6-7.85 10.83-.35.27-.75.42-1.15.42Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/></svg>`,
    heartSolid: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21c-.45 0-.9-.16-1.25-.45C6.45 17.15 2.5 13.75 2.5 9.1 2.5 5.85 5.05 3.5 8.15 3.5c1.72 0 3.22.84 3.85 2.15C12.63 4.34 14.13 3.5 15.85 3.5c3.1 0 5.65 2.35 5.65 5.6 0 4.65-3.95 8.05-8.25 11.45-.35.29-.8.45-1.25.45Z"/></svg>`,
    trophy: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7.5 4h9v4.8a4.5 4.5 0 0 1-9 0V4Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M7.5 6H5a1.5 1.5 0 0 0-1.5 1.5v.8A3.2 3.2 0 0 0 6.7 11.5h.9M16.5 6H19a1.5 1.5 0 0 1 1.5 1.5v.8a3.2 3.2 0 0 1-3.2 3.2h-.9M12 13.3v4.2M8.5 20h7a1.2 1.2 0 0 0-1.2-2.5H9.7A1.2 1.2 0 0 0 8.5 20Z" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    gift: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="8" width="17" height="4" rx="1.6" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8"/><path d="M5.2 12v6.6A2.4 2.4 0 0 0 7.6 21h8.8a2.4 2.4 0 0 0 2.4-2.4V12" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 8v13M12 8H8.8a2.3 2.3 0 1 1 0-4.6C11.1 3.4 12 8 12 8Zm0 0h3.2a2.3 2.3 0 1 0 0-4.6C12.9 3.4 12 8 12 8Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8.2" r="3.8" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.85"/><path d="M4.8 19.6c.9-3.1 3.6-4.9 7.2-4.9s6.3 1.8 7.2 4.9" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/></svg>`,
    crown: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3.5 18.2h17l-1.4-9.7-4.1 3.8-3-5.8-3 5.8-4.1-3.8-1.4 9.7Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    camera: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.5 8.5A2.5 2.5 0 0 1 7 6h1.6l1.3-1.8a1.5 1.5 0 0 1 1.2-.6h1.8a1.5 1.5 0 0 1 1.2.6L15.4 6H17a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 17 19H7a2.5 2.5 0 0 1-2.5-2.5v-8Z" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12.5" r="3.2" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="3" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 4.5 6.2v5.4c0 4.8 3.2 8.4 7.5 9.6 4.3-1.2 7.5-4.8 7.5-9.6V6.2L12 3Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="m9.2 12.1 2 2 3.8-4" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    share: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4v10.5M8.2 7.8 12 4l3.8 3.8" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 13.5v4A2.5 2.5 0 0 0 8 20h8a2.5 2.5 0 0 0 2.5-2.5v-4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
    whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-4.3A8.5 8.5 0 1 1 20 11.5Z" fill="currentColor" fill-opacity="0.12"/><path d="M9.5 9.2c.2-.4.5-.4.8-.3l.9.5c.2.1.3.4.2.6l-.4.8c.6 1 1.4 1.8 2.4 2.4l.8-.4c.2-.1.5 0 .6.2l.5.9c.1.3.1.6-.3.8-.8.5-1.9.4-3-.1-1.6-.8-2.9-2.1-3.7-3.7-.5-1.1-.6-2.2-.1-3Z"/></svg>`,
    instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" fill="currentColor" fill-opacity="0.12"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>`,
    facebook: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h-3a4 4 0 0 0-4 4v3H6v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2V3Z" fill="currentColor" fill-opacity="0.14"/></svg>`,
    imageCard: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4.5" y="3" width="15" height="18" rx="3.2" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.85"/><path d="m8 15.2 2.8-3.1 2.4 2.6 1.8-1.9 2.2 2.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.8" cy="8.4" r="1.3" fill="currentColor"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3.2" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.85"/><path d="m4.5 7.5 7.5 5.4 7.5-5.4" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    // SCULPTED LUXURY APPLE-SF SOLID GLYPHS (Header & DM Actions — Ultra-Clean, Zero Wireframe!)
    wallet: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5.2 4.5A2.7 2.7 0 0 0 2.5 7.2v9.6a2.7 2.7 0 0 0 2.7 2.7h13.6a2.7 2.7 0 0 0 2.7-2.7v-1.3h-4.6a3.5 3.5 0 0 1 0-7h4.6V7.2a2.7 2.7 0 0 0-2.7-2.7H5.2Z"/><path d="M16.9 10a2 2 0 1 0 0 4h4.6v-4h-4.6Zm.3 2.8a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6Z" opacity="0.92"/></svg>`,
    spark: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.4c.4 0 .75.26.86.65l1.82 6.07 6.07 1.82a.9.9 0 0 1 0 1.72l-6.07 1.82-1.82 6.07a.9.9 0 0 1-1.72 0l-1.82-6.07-6.07-1.82a.9.9 0 0 1 0-1.72l6.07-1.82 1.82-6.07c.11-.39.46-.65.86-.65Z"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.2A8 8 0 1 0 18.8 16.5"/><path d="M20 4.5v6.5h-6.5"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="3" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><path d="M6 15.2H5.4A2.4 2.4 0 0 1 3 12.8V5.4A2.4 2.4 0 0 1 5.4 3h7.4a2.4 2.4 0 0 1 2.4 2.4V6" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`,
    bot: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="7" width="16" height="12" rx="4" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.85"/><path d="M12 3v4M9.5 15.8h5" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/><circle cx="9.2" cy="12.5" r="1.2" fill="currentColor"/><circle cx="14.8" cy="12.5" r="1.2" fill="currentColor"/></svg>`,
    cloud: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M17.5 19H7.2a4.4 4.4 0 0 1-.5-8.77A5.8 5.8 0 0 1 17.9 11a3.6 3.6 0 0 1-.4 8Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/></svg>`,
    volumeOn: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11.6 4.8c.8-.65 1.9-.08 1.9.95v12.5c0 1.03-1.1 1.6-1.9.95L7.8 16H5.2A2.2 2.2 0 0 1 3 13.8v-3.6A2.2 2.2 0 0 1 5.2 8h2.6l3.8-3.2Z" fill="currentColor"/><path d="M16.5 8.8a4.6 4.6 0 0 1 0 6.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M19.3 6.3a8.1 8.1 0 0 1 0 11.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" opacity="0.55"/></svg>`,
    volumeOff: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11.6 4.8c.8-.65 1.9-.08 1.9.95v12.5c0 1.03-1.1 1.6-1.9.95L7.8 16H5.2A2.2 2.2 0 0 1 3 13.8v-3.6A2.2 2.2 0 0 1 5.2 8h2.6l3.8-3.2Z" fill="currentColor" opacity="0.65"/><path d="m16.4 9.4 4.6 4.6m0-4.6-4.6 4.6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>`,
    bell: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.8a1.4 1.4 0 0 1 1.4 1.4v.48c3.32.63 5.7 3.5 5.7 6.97v2.45c0 .93.36 1.82 1.01 2.49.55.56.15 1.51-.64 1.51H4.53c-.79 0-1.19-.95-.64-1.51a3.55 3.55 0 0 0 1.01-2.49v-2.45c0-3.47 2.38-6.34 5.7-6.97V4.2A1.4 1.4 0 0 1 12 2.8Z"/><path d="M9.4 19.6a2.7 2.7 0 0 0 5.2 0H9.4Z" opacity="0.72"/></svg>`,
    comment: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.2c5.2 0 9.4 3.7 9.4 8.3 0 4.6-4.2 8.3-9.4 8.3-1.35 0-2.64-.26-3.82-.74L3.9 20.8c-.65.27-1.3-.36-1.05-1.02l1.28-3.36A7.67 7.67 0 0 1 2.6 11.5C2.6 6.9 6.8 3.2 12 3.2Z"/></svg>`,
    grid: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="3.5" width="7.2" height="7.2" rx="2.4" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.85"/><rect x="13.3" y="3.5" width="7.2" height="7.2" rx="2.4" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.85"/><rect x="13.3" y="13.3" width="7.2" height="7.2" rx="2.4" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.85"/><rect x="3.5" y="13.3" width="7.2" height="7.2" rx="2.4" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.85"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20h8.5" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/><path d="M16.5 3.8a2.2 2.2 0 0 1 3.1 3.1L8.2 18.3l-4.2 1.1 1.1-4.2L16.5 3.8Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/></svg>`,
    bag: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.2 7.5h11.6l1 11A2.2 2.2 0 0 1 16.6 21H7.4a2.2 2.2 0 0 1-2.2-2.5l1-11Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M9 7.5V6.2a3 3 0 0 1 6 0v1.3" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/></svg>`,
    globe: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.8" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.85"/><path d="M3.6 9.2h16.8M3.6 14.8h16.8M12 3.2a13 13 0 0 1 0 17.6M12 3.2a13 13 0 0 0 0 17.6" stroke="currentColor" stroke-width="1.65"/></svg>`,
    ban: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.8" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.85"/><path d="m6 6 12 12" stroke="currentColor" stroke-width="1.95" stroke-linecap="round"/></svg>`,
    dm: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.2c5.2 0 9.4 3.7 9.4 8.3 0 4.6-4.2 8.3-9.4 8.3-1.35 0-2.64-.26-3.82-.74L3.9 20.8c-.65.27-1.3-.36-1.05-1.02l1.28-3.36A7.67 7.67 0 0 1 2.6 11.5C2.6 6.9 6.8 3.2 12 3.2Zm-3.2 7.2a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm3.2 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm3.2 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z"/></svg>`,
    // Sculpted Solid Luxury Paper-Plane DM Icon (Apple / Telegram / Instagram Flagship!)
    send: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.05 3.6c.7-.24 1.38.44 1.14 1.14l-5.7 16.55c-.3.86-1.48.94-1.88.12l-3.02-6.17a.6.6 0 0 1 .12-.7l5.42-5.42a.75.75 0 0 0-1.06-1.06l-5.42 5.42a.6.6 0 0 1-.7.12L3.78 10.6c-.82-.4-.74-1.58.12-1.88L21.05 3.6Z"/></svg>`,
    users: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9.2" cy="8.2" r="3.4"/><path d="M3 18.8c.55-2.9 3-4.6 6.2-4.6s5.65 1.7 6.2 4.6a1.1 1.1 0 0 1-1.08 1.2H4.08A1.1 1.1 0 0 1 3 18.8Z"/><circle cx="16.8" cy="9.2" r="2.6" opacity="0.72"/><path d="M16.2 14.3c2.4.2 4.35 1.55 4.8 3.9a.95.95 0 0 1-.94 1.1h-3.1" opacity="0.72"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.85"/><circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.85"/></svg>`,
    eyeOff: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9.9 4.5A10 10 0 0 1 12 4.3c6 0 9.5 7.7 9.5 7.7a16.5 16.5 0 0 1-2.2 3.1M6.7 6.7A16.8 16.8 0 0 0 2.5 12s3.5 7.7 9.5 7.7a9.7 9.7 0 0 0 5.3-1.6M14.1 14.1a3 3 0 1 1-4.2-4.2" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/><path d="m3.5 3.5 17 17" stroke="currentColor" stroke-width="1.95" stroke-linecap="round"/></svg>`,
    paperclip: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4.8" width="18" height="14.4" rx="3.6" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.85"/><circle cx="8.6" cy="9.8" r="1.5" fill="currentColor"/><path d="m20.5 15.2-4.2-4.2a1.5 1.5 0 0 0-2.1 0L7.8 17.5" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18.5 12H5.5M11.5 18l-6-6 6-6"/></svg>`,
    headset: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 13a8 8 0 0 1 16 0v4.5a2.5 2.5 0 0 1-2.5 2.5H16v-6h4M4 13v4.5A2.5 2.5 0 0 0 6.5 20H8v-6H4" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  };

  // ============================================================================
  // 100 COMPACT VIVID 3D GLOSSY GIFT LOGOS (Every store product has its own vibrant jewel emblem!)
  // ============================================================================
  const MOTIFS = {
    letter: `<rect x="8.5" y="13" width="23" height="15" rx="3.2" fill="#FFFFFF"/><path d="M9.5 14.2 20 21.6l10.5-7.4" stroke="#E11D48" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="21.5" r="3" fill="#F43F5E"/><path d="M18.9 21.3c0-.7.6-1.1 1.1-.5.5-.6 1.1-.2 1.1.5 0 .8-1.1 1.5-1.1 1.5s-1.1-.7-1.1-1.5Z" fill="#FFF"/>`,
    spark: `<path d="M20 7.5 22.8 16.5 31.5 19.5 22.8 22.5 20 31.5 17.2 22.5 8.5 19.5 17.2 16.5Z" fill="#FFF7D6"/><circle cx="28.5" cy="11.5" r="2.2" fill="#FDE047"/><circle cx="11.5" cy="27.5" r="1.7" fill="#FFFFFF" opacity="0.9"/>`,
    music: `<path d="M16 26.5V13.5l12-2.8v12.5" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="13.5" cy="26.5" r="3.4" fill="#FFF1F2"/><circle cx="25.5" cy="23.2" r="3.4" fill="#FDE047"/>`,
    balloon: `<ellipse cx="16.5" cy="16.5" rx="5.8" ry="6.8" fill="#FFF1F2"/><ellipse cx="24" cy="18.2" rx="5.2" ry="6.2" fill="#FDE047" opacity="0.92"/><ellipse cx="14.5" cy="13.8" rx="1.6" ry="2.5" transform="rotate(-20 14.5 13.8)" fill="#FFFFFF"/><path d="M16.5 23.5c0 3 2 4.5 2 7M24 24.5c0 2.5-2 3.5-2 6" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.88"/>`,
    coffee: `<path d="M11 16h14v7.5a5.5 5.5 0 0 1-5.5 5.5h-3A5.5 5.5 0 0 1 11 23.5V16Z" fill="#FFFFFF"/><path d="M25 17.5h2.2a2.6 2.6 0 0 1 0 5.2H25" stroke="#FFFBEB" stroke-width="2.2" stroke-linecap="round"/><path d="M14.5 11.2c0 1.4 1.4 1.4 1.4 2.8M18.5 10.5c0 1.5 1.4 1.5 1.4 3M22.2 11.2c0 1.4 1.4 1.4 1.4 2.8" stroke="#FDE68A" stroke-width="1.8" stroke-linecap="round"/>`,
    cupcake: `<path d="M13 21.5h14l-1.8 7.5a2 2 0 0 1-2 1.5h-6.4a2 2 0 0 1-2-1.5L13 21.5Z" fill="#FDE68A"/><path d="M11.5 21.5c0-3.5 3.6-6.2 8.5-6.2s8.5 2.7 8.5 6.2H11.5Z" fill="#FFFFFF"/><circle cx="20" cy="13.2" r="2.6" fill="#FF2D55"/><circle cx="15.5" cy="18.6" r="1.1" fill="#F472B6"/><circle cx="24" cy="18.8" r="1.1" fill="#38BDF8"/>`,
    rose: `<path d="M20 31v-9M20 26.5c3.5-.3 5.5-2 5.8-4.2" stroke="#86EFAC" stroke-width="2.3" stroke-linecap="round"/><path d="M20 10.5c-4.4 0-7.4 3-7.4 6.8 0 3.7 3.2 6.5 7.4 6.5s7.4-2.8 7.4-6.5c0-3.8-3-6.8-7.4-6.8Z" fill="#FFFFFF"/><path d="M16.2 15.6c1.5-2 6.1-2 7.6 0M17.6 18.8c1.1-1.1 3.7-1.1 4.8 0" stroke="#F43F5E" stroke-width="2" stroke-linecap="round"/>`,
    butterfly: `<path d="M20 19.5c-2.2-5.5-8.5-9.5-10.5-5.8-1.8 3.2 1.4 7 5.5 7.6-3.4 1.6-4.5 5.4-1.8 7.2 2.4 1.6 5.6-1.4 6.8-5.2 1.2 3.8 4.4 6.8 6.8 5.2 2.7-1.8 1.6-5.6-1.8-7.2 4.1-.6 7.3-4.4 5.5-7.6-2-3.7-8.3.3-10.5 5.8Z" fill="#FFFFFF"/><rect x="19" y="13.5" width="2" height="13.5" rx="1" fill="#FDE047"/>`,
    blossom: `<circle cx="20" cy="12.5" r="4.2" fill="#FFF1F2"/><circle cx="27" cy="17.8" r="4.2" fill="#FFF1F2"/><circle cx="24.4" cy="26" r="4.2" fill="#FFF1F2"/><circle cx="15.6" cy="26" r="4.2" fill="#FFF1F2"/><circle cx="13" cy="17.8" r="4.2" fill="#FFF1F2"/><circle cx="20" cy="20" r="3.4" fill="#FDE047"/>`,
    kiss: `<path d="M9.5 20.5c3.2-4.6 7.2-4.6 10.5-1.6 3.3-3 7.3-3 10.5 1.6-3.2 5.4-7.5 7.2-10.5 7.2s-7.3-1.8-10.5-7.2Z" fill="#FFFFFF"/><path d="M13 20.6h14" stroke="#E11D48" stroke-width="1.9" stroke-linecap="round"/>`,
    candy: `<rect x="13" y="13" width="14" height="14" rx="7" fill="#FFFFFF"/><path d="M13 15.5 8.5 12.5v15L13 24.5M27 15.5l4.5-3v15L27 24.5" fill="#FDE047" opacity="0.92"/><path d="M16.5 17.2c1.8-1.8 5.2-1.8 7 0M16.5 22.8c1.8 1.8 5.2 1.8 7 0" stroke="#F43F5E" stroke-width="2" stroke-linecap="round"/>`,
    sunflower: `<circle cx="20" cy="11.5" r="3.2" fill="#FEF08A"/><circle cx="26.5" cy="14" r="3.2" fill="#FEF08A"/><circle cx="28.5" cy="20" r="3.2" fill="#FEF08A"/><circle cx="26.5" cy="26" r="3.2" fill="#FEF08A"/><circle cx="20" cy="28.5" r="3.2" fill="#FEF08A"/><circle cx="13.5" cy="26" r="3.2" fill="#FEF08A"/><circle cx="11.5" cy="20" r="3.2" fill="#FEF08A"/><circle cx="13.5" cy="14" r="3.2" fill="#FEF08A"/><circle cx="20" cy="20" r="5.5" fill="#78350F"/><circle cx="18.6" cy="18.6" r="1.4" fill="#FDE047" opacity="0.65"/>`,
    clover: `<circle cx="16" cy="15.5" r="4.8" fill="#FFFFFF"/><circle cx="24" cy="15.5" r="4.8" fill="#FFFFFF"/><circle cx="16" cy="23.2" r="4.8" fill="#DCFCE7"/><circle cx="24" cy="23.2" r="4.8" fill="#DCFCE7"/><path d="M20 24.5c0 3 1.4 5 3.2 6.2" stroke="#FEF08A" stroke-width="2.2" stroke-linecap="round"/>`,
    ribbon: `<path d="M20 20c-4.5-6.5-10-4.5-10 0s5.5 6.5 10 0Zm0 0c4.5-6.5 10-4.5 10 0s-5.5 6.5-10 0Z" fill="#FFFFFF"/><path d="M18.5 22.5 14 30.5M21.5 22.5 26 30.5" stroke="#FFF1F2" stroke-width="2.6" stroke-linecap="round"/><circle cx="20" cy="20" r="3" fill="#FDE047"/>`,
    berry: `<path d="M20 30.5c-5.2-2.2-8.2-7.2-8.2-11.6 0-3.2 2.5-5.2 5.6-5.2 1.2 0 2 .5 2.6 1.2.6-.7 1.4-1.2 2.6-1.2 3.1 0 5.6 2 5.6 5.2 0 4.4-3 9.4-8.2 11.6Z" fill="#FFFFFF"/><path d="M15.5 13c1.8-2.2 7.2-2.2 9 0" stroke="#86EFAC" stroke-width="2.4" stroke-linecap="round"/><circle cx="17" cy="19" r="1" fill="#E11D48"/><circle cx="22.5" cy="20" r="1" fill="#E11D48"/><circle cx="19.8" cy="24" r="1" fill="#E11D48"/>`,
    candle: `<rect x="14.5" y="18" width="11" height="12.5" rx="2.6" fill="#FFFFFF"/><path d="M20 8.5c2.8 3 3.2 6.2 0 8.2-3.2-2-2.8-5.2 0-8.2Z" fill="#FEF08A"/><path d="M17.5 22.5h5" stroke="#FB923C" stroke-width="2" stroke-linecap="round"/>`,
    cocktail: `<path d="M10.5 12h19L20 22.5 10.5 12Z" fill="#FFFFFF"/><path d="M20 22.5V30m-4.5 0h9" stroke="#FFFBEB" stroke-width="2.3" stroke-linecap="round"/><circle cx="25.5" cy="11.5" r="2.8" fill="#FDE047"/>`,
    chocolate: `<rect x="10" y="12.5" width="20" height="16.5" rx="3.5" fill="#FFFFFF"/><path d="M10 19.5h20M20 12.5v16.5" stroke="#F59E0B" stroke-width="2.2"/><circle cx="20" cy="19.5" r="3.2" fill="#F43F5E"/>`,
    diamond: `<path d="M13 12.5h14l4.5 6.5L20 30.5 8.5 19 13 12.5Z" fill="#FFFFFF"/><path d="M8.5 19h23M15.5 12.5 20 30.5l4.5-18" stroke="#38BDF8" stroke-width="1.5" opacity="0.65"/>`,
    scroll: `<rect x="11.5" y="10.5" width="17" height="19" rx="3.2" fill="#FFFFFF"/><path d="M15 16h10M15 20h10M15 24h6.5" stroke="#D97706" stroke-width="2" stroke-linecap="round"/><circle cx="26.5" cy="25.5" r="3" fill="#F43F5E"/>`,
    camera: `<rect x="9" y="13.5" width="22" height="15" rx="3.8" fill="#FFFFFF"/><path d="M14.5 13.5 16.5 10.5h7l2 3" fill="#FDE047"/><circle cx="20" cy="21" r="4.5" fill="#1E293B"/><circle cx="20" cy="21" r="2.2" fill="#38BDF8"/>`,
    tulip: `<path d="M20 30.5v-8.5m-4.5 6.5 4.5-5 4.5 5" stroke="#86EFAC" stroke-width="2.2" stroke-linecap="round"/><path d="M13.5 12c0 5.5 2.8 9 6.5 9s6.5-3.5 6.5-9l-3.2 2.6-3.3-4.1-3.3 4.1L13.5 12Z" fill="#FFFFFF"/>`,
    heart: `<path d="M20 30.5s-9.5-5.8-11.2-11.2C7.4 15 10.2 11 14.3 11c2.4 0 4.3 1.3 5.7 3.2 1.4-1.9 3.3-3.2 5.7-3.2 4.1 0 6.9 4 5.5 8.3-1.7 5.4-11.2 11.2-11.2 11.2Z" fill="#FFFFFF"/><ellipse cx="14.5" cy="15.5" rx="2.6" ry="1.4" transform="rotate(-32 14.5 15.5)" fill="#FDE047" opacity="0.72"/>`,
    lock: `<path d="M14.5 18v-3.5a5.5 5.5 0 0 1 11 0V18" stroke="#FEF08A" stroke-width="2.6" stroke-linecap="round"/><rect x="11" y="18" width="18" height="12.5" rx="3.8" fill="#FFFFFF"/><circle cx="20" cy="24" r="2.2" fill="#F43F5E"/>`,
    key: `<circle cx="14.5" cy="20" r="5.5" stroke="#FFFFFF" stroke-width="2.8"/><path d="M20 20h11m-3.2 0v4m-3.5-4v2.8" stroke="#FEF08A" stroke-width="2.6" stroke-linecap="round"/>`,
    champagne: `<path d="M13 10.5h6l-1.2 9a3 3 0 0 1-5.8 0l1-9ZM21 10.5h6l-1 9a3 3 0 0 1-5.8 0l.8-9Z" fill="#FFFFFF"/><path d="M15.5 22.5V30m-3 0h6M24.5 22.5V30m-3 0h6" stroke="#FEF08A" stroke-width="2" stroke-linecap="round"/>`,
    crown: `<path d="M8.5 27.5h23l-2.2-13.5-5.3 5L20 10.5 16 19l-5.3-5-2.2 13.5Z" fill="#FFFFFF"/><circle cx="20" cy="10.5" r="2" fill="#FDE047"/><circle cx="10.8" cy="14" r="1.7" fill="#FDE047"/><circle cx="29.2" cy="14" r="1.7" fill="#FDE047"/>`,
    ring: `<circle cx="20" cy="23.5" r="7.2" stroke="#FEF08A" stroke-width="2.8"/><path d="M15.2 14 20 9.2 24.8 14 20 17.6 15.2 14Z" fill="#FFFFFF"/>`,
    teddy: `<circle cx="13.2" cy="13.2" r="3.8" fill="#FEF3C7"/><circle cx="26.8" cy="13.2" r="3.8" fill="#FEF3C7"/><circle cx="20" cy="21" r="8.2" fill="#FFFFFF"/><circle cx="17.2" cy="19.2" r="1.2" fill="#1E293B"/><circle cx="22.8" cy="19.2" r="1.2" fill="#1E293B"/><ellipse cx="20" cy="23.6" rx="3.4" ry="2.4" fill="#FDE68A"/>`,
    perfume: `<rect x="15.5" y="9.5" width="9" height="4.2" rx="1.6" fill="#FEF08A"/><rect x="11.5" y="15.2" width="17" height="15" rx="4.2" fill="#FFFFFF"/><rect x="15" y="19.5" width="10" height="6.2" rx="1.6" fill="#F43F5E" opacity="0.22"/>`,
    trophy: `<path d="M12.5 10.5h15v6.5a7.5 7.5 0 0 1-15 0v-6.5Z" fill="#FFFFFF"/><path d="M12.5 13h-3a2.2 2.2 0 0 0 0 4.4h3M27.5 13h3a2.2 2.2 0 0 1 0 4.4h-3M20 24.5V29m-4.5 1.5h9" stroke="#FEF08A" stroke-width="2.2" stroke-linecap="round"/>`,
    car: `<path d="M9.5 23.5 12.2 16a3 3 0 0 1 2.8-2h10a3 3 0 0 1 2.8 2l2.7 7.5v3.5h-21v-3.5Z" fill="#FFFFFF"/><circle cx="14" cy="27.5" r="2.8" fill="#1E293B" stroke="#FEF08A" stroke-width="1.5"/><circle cx="26" cy="27.5" r="2.8" fill="#1E293B" stroke="#FEF08A" stroke-width="1.5"/>`,
    fire: `<path d="M20.5 8.5c3.5 4.2 7.5 7.8 7.5 13.2a8 8 0 1 1-16 0c0-3.2 1.6-6.2 4-8.2-.2 2.2 1 3.5 2.4 3.5 1.4 0 1.4-4 2.1-8.5Z" fill="#FFFFFF"/><path d="M20 19.5c2 2 3.2 3.8 3.2 5.7a3.2 3.2 0 1 1-6.4 0c0-1.9 1.2-3.7 3.2-5.7Z" fill="#FDE047"/>`,
    galaxy: `<circle cx="20" cy="20" r="6.8" fill="#FFFFFF"/><ellipse cx="20" cy="20" rx="13.5" ry="4.4" transform="rotate(-22 20 20)" stroke="#FEF08A" stroke-width="2.3"/><circle cx="29" cy="12" r="1.7" fill="#FFFFFF"/>`,
    jet: `<path d="M20 8.5 23 18l8.5 4v2.6L23 22.8l-.8 5.2 3 2v1.6L20 30.2l-5.2 1.4V30l3-2-.8-5.2-8.5 1.8V22l8.5-4L20 8.5Z" fill="#FFFFFF"/>`,
    yacht: `<path d="M8.5 24h23l-3 5.5H11.5L8.5 24Z" fill="#FFFFFF"/><path d="M13 24V17.5h11l3.5 6.5H13Z" fill="#E0F2FE"/><path d="M16 17.5V13h5.5v4.5" fill="#FEF08A"/>`,
    castle: `<path d="M10 30V17h4v3h3v-6l3-3.5 3 3.5v6h3v-3h4v13H10Z" fill="#FFFFFF"/><path d="M17.5 30v-5.5a2.5 2.5 0 0 1 5 0V30" fill="#F43F5E" opacity="0.35"/>`,
    watch: `<rect x="15.5" y="8" width="9" height="4.5" rx="1.6" fill="#FEF08A"/><rect x="15.5" y="27.5" width="9" height="4.5" rx="1.6" fill="#FEF08A"/><circle cx="20" cy="20" r="7.5" fill="#FFFFFF"/><path d="M20 15.8V20l3 2" stroke="#1E293B" stroke-width="2.1" stroke-linecap="round"/>`,
    moon: `<path d="M25.5 24.5A8.5 8.5 0 0 1 15.2 11a8.8 8.8 0 1 0 12.6 11.4 8.2 8.2 0 0 1-2.3 2.1Z" fill="#FFFFFF"/><circle cx="26.2" cy="13.5" r="2" fill="#FEF08A"/>`,
    bag: `<path d="M11 16.5h18l1.4 13a2.4 2.4 0 0 1-2.4 2.5H12a2.4 2.4 0 0 1-2.4-2.5L11 16.5Z" fill="#FFFFFF"/><path d="M15.5 16.5v-2a4.5 4.5 0 0 1 9 0v2" stroke="#FEF08A" stroke-width="2.4" stroke-linecap="round"/>`,
    heels: `<path d="M10 27.5h19.5c.8 0 1.4-1 .8-1.7-2.6-2.8-6-2.8-9.2-6.6l-3.4-5.2-2.2 1.8 1.5 6.2-7 3.2v2.3Z" fill="#FFFFFF"/><rect x="10.2" y="25" width="2.2" height="5" rx="1" fill="#FEF08A"/>`,
    mic: `<rect x="15.5" y="9.5" width="9" height="13" rx="4.5" fill="#FFFFFF"/><path d="M12.5 19a7.5 7.5 0 0 0 15 0M20 26.5V31m-4 0h8" stroke="#FEF08A" stroke-width="2.2" stroke-linecap="round"/>`,
    ticket: `<path d="M9 14.5a2.5 2.5 0 0 1 2.5-2.5h17a2.5 2.5 0 0 1 2.5 2.5v3.2a2.3 2.3 0 0 0 0 4.6v3.2a2.5 2.5 0 0 1-2.5 2.5h-17A2.5 2.5 0 0 1 9 25.5v-3.2a2.3 2.3 0 0 0 0-4.6v-3.2Z" fill="#FFFFFF"/><path d="M20 15.8 21.3 18.6l3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4L20 15.8Z" fill="#F59E0B"/>`,
  };

  // Explicit 1-to-1 vibrant palette + motif mapping for ALL 100 catalog slugs
  const GIFT_STYLES = {
    'carta-lacrada': ['letter', '#FF2E63', '#FF758F'],
    'destello-dulce': ['spark', '#F59E0B', '#FDE047'],
    'nota-musical': ['music', '#EC4899', '#A855F7'],
    'globos-corazon': ['balloon', '#F43F5E', '#FB7185'],
    'cafe-manana': ['coffee', '#B45309', '#F59E0B'],
    'cupcake-rosa': ['cupcake', '#EC4899', '#F472B6'],
    'rosa-eterna': ['rose', '#E11D48', '#FB7185'],
    'mariposa-cristal': ['butterfly', '#2563EB', '#38BDF8'],
    'flor-cerezo': ['blossom', '#F472B6', '#FBCFE8'],
    'beso-estelar': ['kiss', '#E11D48', '#F43F5E'],
    'corazon-azucar': ['candy', '#FB7185', '#F472B6'],
    'girasol-oro': ['sunflower', '#EA580C', '#FACC15'],
    'trebol-suerte': ['clover', '#059669', '#34D399'],
    'helado-fresa': ['cupcake', '#DB2777', '#F9A8D4'],
    'lazo-seda': ['ribbon', '#F43F5E', '#EC4899'],
    'fresas-chocolate': ['berry', '#BE123C', '#FB7185'],
    'vela-aromatica': ['candle', '#EA580C', '#FDBA74'],
    'coctel-tropical': ['cocktail', '#F97316', '#FACC15'],
    'galleta-fortuna': ['scroll', '#D97706', '#FCD34D'],
    'bombones-belgas': ['chocolate', '#92400E', '#F59E0B'],
    'estrella-fugaz': ['spark', '#4F46E5', '#818CF8'],
    'gema-rubi': ['diamond', '#DC2626', '#FB7185'],
    'poema-secreto': ['scroll', '#C2410C', '#FB923C'],
    'paleta-amor': ['candy', '#EC4899', '#38BDF8'],
    'selfie-brillo': ['camera', '#4F46E5', '#EC4899'],

    'ramo-tulipanes': ['tulip', '#DB2777', '#F472B6'],
    'carta-botella': ['letter', '#0284C7', '#38BDF8'],
    'caja-macarons': ['cupcake', '#F43F5E', '#A855F7'],
    'flecha-cupido': ['heart', '#E11D48', '#F59E0B'],
    'orquidea-real': ['blossom', '#9333EA', '#E879F9'],
    'disco-vinilo': ['music', '#312E81', '#EC4899'],
    'candado-amor': ['lock', '#D97706', '#F59E0B'],
    'copa-rose': ['cocktail', '#BE123C', '#F472B6'],
    'lluvia-petalos': ['rose', '#F43F5E', '#F472B6'],
    'llave-corazon': ['key', '#D97706', '#FBBF24'],
    'atardecer-playa': ['sunflower', '#F97316', '#EC4899'],
    'reloj-arena': ['watch', '#B45309', '#FBBF24'],
    'serenata-nocturna': ['music', '#6D28D9', '#C084FC'],
    'pulsera-perlas': ['ring', '#0EA5E9', '#A855F7'],
    'paseo-gondola': ['yacht', '#0284C7', '#2DD4BF'],
    'baile-luna': ['moon', '#4338CA', '#818CF8'],
    'aretes-zafiro': ['diamond', '#1D4ED8', '#38BDF8'],
    'oso-vip': ['teddy', '#C2410C', '#F59E0B'],
    'ramo-12-rosas': ['tulip', '#E11D48', '#FB7185'],
    'collar-corazon': ['heart', '#DB2777', '#F472B6'],
    'globo-aerostatico': ['balloon', '#EA580C', '#F43F5E'],
    'perfume-paris': ['perfume', '#B45309', '#F472B6'],
    'brindis-champan': ['champagne', '#CA8A04', '#FDE047'],
    'cena-velas': ['candle', '#C2410C', '#FB7185'],
    'corazon-cristal': ['heart', '#EC4899', '#8B5CF6'],

    'anillo-promesa': ['ring', '#D97706', '#FB7185'],
    'lentes-lujo': ['spark', '#0F172A', '#38BDF8'],
    'camara-leica': ['camera', '#1E293B', '#F59E0B'],
    'microfono-oro': ['mic', '#CA8A04', '#FACC15'],
    'guitarra-vip': ['music', '#DC2626', '#F97316'],
    'fuegos-gala': ['spark', '#E11D48', '#8B5CF6'],
    'ticket-concierto': ['ticket', '#7C3AED', '#EC4899'],
    'violin-concierto': ['music', '#B45309', '#FB923C'],
    'botella-moet': ['champagne', '#B45309', '#FBBF24'],
    'diamante-rosa': ['diamond', '#EC4899', '#F472B6'],
    'zapatos-cristal': ['heels', '#E11D48', '#C084FC'],
    'ramo-50-rosas': ['rose', '#9F1239', '#F43F5E'],
    'corona-corazones': ['crown', '#D97706', '#F43F5E'],
    'bolso-disenador': ['bag', '#9F1239', '#EC4899'],
    'tiara-princesa': ['crown', '#9333EA', '#E879F9'],
    'latido-infinito': ['fire', '#E11D48', '#F97316'],
    'reloj-suizo': ['watch', '#1E3A8A', '#38BDF8'],
    'collar-esmeraldas': ['diamond', '#059669', '#34D399'],
    'caballo-blanco': ['spark', '#4F46E5', '#C084FC'],
    'moto-deportiva': ['car', '#DC2626', '#F97316'],
    'escultura-cupido': ['heart', '#D97706', '#FDE047'],
    'cofre-tesoro': ['trophy', '#B45309', '#FACC15'],
    'estatuilla-fama': ['trophy', '#CA8A04', '#F97316'],
    'corona-zafiros': ['crown', '#1D4ED8', '#38BDF8'],
    'anillo-rubi': ['ring', '#BE123C', '#FB7185'],

    'auto-deportivo': ['car', '#DC2626', '#F43F5E'],
    'collar-diamantes': ['diamond', '#0284C7', '#38BDF8'],
    'alfombra-roja': ['ticket', '#B91C1C', '#F59E0B'],
    'trofeo-top': ['trophy', '#CA8A04', '#FDE047'],
    'fenix-rubi': ['fire', '#EA580C', '#F43F5E'],
    'castillo-rosas': ['castle', '#E11D48', '#C084FC'],
    'viaje-paris': ['castle', '#7C3AED', '#F472B6'],
    'reloj-tourbillon': ['watch', '#B45309', '#FACC15'],
    'dragon-cristal': ['fire', '#059669', '#2DD4BF'],
    'supercar-cabrio': ['car', '#D97706', '#FACC15'],
    'lluvia-estrellas': ['galaxy', '#4338CA', '#EC4899'],
    'anillo-solitario': ['ring', '#0284C7', '#67E8F9'],
    'diamante-24k': ['heart', '#CA8A04', '#FDE047'],
    'villa-mar': ['yacht', '#0EA5E9', '#34D399'],
    'crucero-lujo': ['yacht', '#1D4ED8', '#38BDF8'],
    'penthouse-ny': ['castle', '#1E293B', '#818CF8'],
    'corona-imperial': ['crown', '#B45309', '#FACC15'],
    'mansion-ensueno': ['castle', '#92400E', '#F59E0B'],
    'cetro-real': ['crown', '#CA8A04', '#F59E0B'],
    'helicoptero-vip': ['jet', '#0F172A', '#38BDF8'],
    'isla-privada': ['clover', '#059669', '#0EA5E9'],
    'galaxia-latidos': ['galaxy', '#6D28D9', '#F43F5E'],
    'jet-privado': ['jet', '#1E3A8A', '#38BDF8'],
    'yate-caribe': ['yacht', '#0369A1', '#2DD4BF'],
    'corona-suprema': ['crown', '#EA580C', '#FDE047'],
  };

  let uidCounter = 0;

  function renderGiftLogo(giftOrSlug) {
    const slug = typeof giftOrSlug === 'string' ? giftOrSlug : String(giftOrSlug?.slug || 'rosa-eterna');
    const accentFallback = (typeof giftOrSlug === 'object' && giftOrSlug?.accent) || '#E11D48';
    const spec = GIFT_STYLES[slug] || ['heart', accentFallback, '#A855F7'];
    const [motifKey, c1, c2] = spec;
    const motif = MOTIFS[motifKey] || MOTIFS.heart;
    const gid = `gl${++uidCounter}`;
    return `<svg viewBox="0 0 40 40" fill="none" class="lati2-gift-logo" aria-hidden="true">
      <defs>
        <linearGradient id="${gid}a" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
        <linearGradient id="${gid}b" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.46"/>
          <stop offset="48%" stop-color="#FFFFFF" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#${gid}a)"/>
      <rect x="1.2" y="1.2" width="37.6" height="37.6" rx="10.8" fill="url(#${gid}b)" stroke="rgba(255,255,255,0.42)" stroke-width="1"/>
      <g>${motif}</g>
    </svg>`;
  }

  return {
    ui: (name) => ui[name] || '',
    gift: (slug) => renderGiftLogo(slug),
    giftLogo: (giftOrSlug) => renderGiftLogo(giftOrSlug),
  };
})();

