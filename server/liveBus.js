/**
 * ============================================================================
 * LATI2 — MOTOR EN TIEMPO REAL (SSE) Y AUTO-ACTUALIZACIÓN EN VIVO
 * ----------------------------------------------------------------------------
 * Titular exclusivo: Marlon Julio Pérez Gómez — C.I. V-17.440.055 — Venezolano.
 * Copyright (c) 2026 Marlon Julio Pérez Gómez. Todos los derechos reservados.
 * ============================================================================
 */
const crypto = require('node:crypto');
const pkg = require('../package.json');

const BUILD_ID =
  process.env.APP_BUILD_ID ||
  process.env.RAILWAY_DEPLOYMENT_ID ||
  `${pkg.version}-${crypto.randomBytes(4).toString('hex')}`;

const clients = new Set();
let eventSeq = 0;

function writeSse(res, eventName, data) {
  eventSeq += 1;
  const payload = JSON.stringify({ ...data, _seq: eventSeq, _ts: Date.now() });
  res.write(`id: ${eventSeq}\nevent: ${eventName}\ndata: ${payload}\n\n`);
}

function broadcast(eventName, data = {}) {
  if (!clients.size) return;
  for (const res of Array.from(clients)) {
    try {
      writeSse(res, eventName, data);
    } catch {
      clients.delete(res);
    }
  }
}

function getOnlineCount() {
  return Math.max(1, clients.size);
}

function attachSseClient(req, res) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  clients.add(res);

  // Immediately inform client of active server BUILD_ID and live presence
  writeSse(res, 'hello', {
    buildId: BUILD_ID,
    onlineCount: getOnlineCount(),
    serverTime: new Date().toISOString(),
  });

  broadcast('presence', { onlineCount: getOnlineCount() });

  const heartbeat = setInterval(() => {
    try {
      res.write(`: ping ${Date.now()}\n\n`);
    } catch {
      clearInterval(heartbeat);
      clients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(res);
    broadcast('presence', { onlineCount: getOnlineCount() });
  });
}

module.exports = {
  BUILD_ID,
  attachSseClient,
  broadcast,
  getOnlineCount,
};
