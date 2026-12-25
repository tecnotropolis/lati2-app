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
const { getSetting, setSetting } = require('./db');

const FALLBACK_BCV_RATE = 948.9664;

async function fetchLiveBcvRate() {
  // Primary official BCV feed (ve.dolarapi.com oficial BCV)
  try {
    const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      const rate = Number(data.promedio || data.venta || data.compra);
      if (Number.isFinite(rate) && rate > 10) {
        const rounded = Math.round(rate * 10000) / 10000;
        const updatedAt = data.fechaActualizacion || new Date().toISOString();
        setSetting('bcv_rate', String(rounded));
        setSetting('bcv_updated_at', updatedAt);
        setSetting('bcv_source', 'Banco Central de Venezuela (Oficial en vivo)');
        return {
          ok: true,
          rate: rounded,
          updatedAt,
          source: 'Banco Central de Venezuela (Oficial en vivo)',
        };
      }
    }
  } catch {
    // try fallback source below
  }

  // Secondary fallback: PyDolarVE BCV
  try {
    const res = await fetch('https://pydolarve.org/api/v2/dollar?page=bcv', {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      const rate = Number(data?.monitors?.usd?.price);
      if (Number.isFinite(rate) && rate > 10) {
        const rounded = Math.round(rate * 10000) / 10000;
        const updatedAt = new Date().toISOString();
        setSetting('bcv_rate', String(rounded));
        setSetting('bcv_updated_at', updatedAt);
        setSetting('bcv_source', 'BCV (Respaldo oficial)');
        return { ok: true, rate: rounded, updatedAt, source: 'BCV (Respaldo oficial)' };
      }
    }
  } catch {
    // use persisted rate
  }

  const stored = Number(getSetting('bcv_rate', String(FALLBACK_BCV_RATE)));
  const safeRate = stored > 100 ? stored : FALLBACK_BCV_RATE;
  setSetting('bcv_rate', String(safeRate));
  return {
    ok: false,
    rate: safeRate,
    updatedAt: getSetting('bcv_updated_at', new Date().toISOString()),
    source: getSetting('bcv_source', 'BCV (Última tasa sincronizada)'),
  };
}

function getCurrentBcvInfo() {
  const stored = Number(getSetting('bcv_rate', String(FALLBACK_BCV_RATE)));
  return {
    rate: stored > 100 ? stored : FALLBACK_BCV_RATE,
    updatedAt: getSetting('bcv_updated_at', new Date().toISOString()),
    source: getSetting('bcv_source', 'Banco Central de Venezuela (Oficial)'),
  };
}

function startBcvAutoSync() {
  fetchLiveBcvRate().catch(() => {});
  // Refresh official BCV rate every 60 minutes automatically
  setInterval(() => {
    fetchLiveBcvRate().catch(() => {});
  }, 60 * 60 * 1000).unref();
}

module.exports = {
  FALLBACK_BCV_RATE,
  fetchLiveBcvRate,
  getCurrentBcvInfo,
  startBcvAutoSync,
};
