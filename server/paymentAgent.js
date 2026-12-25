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
const { db, getAllSettings } = require('./db');

const USDT_TRC20_CONTRACT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
const USDT_BEP20_CONTRACT = '0x55d398326f99059ff775485246999027b3197955';
const ERC20_TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

function ensureAgentTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bank_credit_inbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bank TEXT DEFAULT '',
      reference_code TEXT NOT NULL,
      amount_bs REAL NOT NULL,
      sender_phone TEXT DEFAULT '',
      raw_text TEXT DEFAULT '',
      matched_payment_id INTEGER,
      received_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_bank_inbox_ref ON bank_credit_inbox(reference_code);

    CREATE TABLE IF NOT EXISTS agent_verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      payment_id INTEGER,
      order_code TEXT NOT NULL,
      method TEXT NOT NULL,
      verdict TEXT NOT NULL,
      confidence REAL DEFAULT 0,
      auto_approved INTEGER DEFAULT 0,
      reasoning TEXT NOT NULL,
      extracted_json TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_agent_ver_created ON agent_verifications(created_at DESC);
  `);
}
ensureAgentTables();

function isDuplicateReference(referenceCode, method) {
  if (!referenceCode || method === 'card_usd') return false;
  const clean = String(referenceCode).trim();
  if (clean.length < 4) return false;
  const existing = db
    .prepare("SELECT id, order_code FROM payments WHERE reference_code = ? AND method = ? AND status = 'approved' LIMIT 1")
    .get(clean, method);
  return existing || false;
}

function logAgentVerdict({ paymentId, orderCode, method, verdict, confidence, autoApproved, reasoning, extracted = {} }) {
  db.prepare(`
    INSERT INTO agent_verifications (payment_id, order_code, method, verdict, confidence, auto_approved, reasoning, extracted_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    paymentId || null,
    orderCode,
    method,
    verdict,
    confidence,
    autoApproved ? 1 : 0,
    reasoning,
    JSON.stringify(extracted)
  );
}

// ---------- 1. REAL-TIME BLOCKCHAIN USDT VERIFIER (TRC-20 & BEP-20) ----------
async function verifyUsdtOnChain({ txHash, network, expectedUsd }) {
  const settings = getAllSettings();
  const cleanHash = String(txHash || '').trim();

  if (network === 'TRC20') {
    const targetAddr = (settings.binanceTrc20 || '').trim();
    try {
      const res = await fetch(`https://apilist.tronscanapi.com/api/transaction-info?hash=${encodeURIComponent(cleanHash)}`, {
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) throw new Error('TronScan no disponible');
      const data = await res.json();
      const transfers = data.trc20TransferInfo || [];
      const match = transfers.find(
        (t) =>
          t.contract_address === USDT_TRC20_CONTRACT &&
          String(t.to_address || '').toLowerCase() === targetAddr.toLowerCase()
      );
      if (data.confirmed && match) {
        const amountUsdt = Number(match.amount_str || 0) / 1e6;
        if (amountUsdt >= expectedUsd * 0.985) {
          return {
            verified: true,
            confidence: 0.99,
            reasoning: `Transacción TRC-20 confirmada en blockchain: ${amountUsdt.toFixed(2)} USDT recibidos en tu wallet oficial.`,
            extracted: { network: 'TRC20', amountUsdt, confirmed: true, to: match.to_address },
          };
        }
        return {
          verified: false,
          confidence: 0.95,
          reasoning: `Monto insuficiente en TRC-20: llegaron ${amountUsdt.toFixed(2)} USDT pero la orden requiere ${expectedUsd.toFixed(2)} USDT.`,
          extracted: { network: 'TRC20', amountUsdt, expectedUsd },
        };
      }
      return {
        verified: false,
        confidence: 0.7,
        reasoning: 'TxID TRC-20 aún no confirmado en blockchain o destinatario distinto a tu wallet configurada.',
        extracted: { network: 'TRC20', confirmed: Boolean(data.confirmed) },
      };
    } catch (err) {
      return {
        verified: false,
        confidence: 0.4,
        reasoning: `No se pudo consultar TronScan en tiempo real (${err.message}). Queda en revisión.`,
        extracted: { network: 'TRC20' },
      };
    }
  }

  if (network === 'BEP20') {
    const targetAddr = (settings.binanceBep20 || '').trim().toLowerCase().replace(/^0x/, '');
    if (!/^0x[0-9a-fA-F]{64}$/.test(cleanHash)) {
      return {
        verified: false,
        confidence: 0.85,
        reasoning: 'El formato del TxID BEP-20 debe empezar por 0x y tener 66 caracteres.',
        extracted: { network: 'BEP20' },
      };
    }
    try {
      const rpcRes = await fetch('https://bsc-dataseed.binance.org/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(7000),
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_getTransactionReceipt',
          params: [cleanHash],
        }),
      });
      const rpc = await rpcRes.json();
      const receipt = rpc.result;
      if (receipt && receipt.status === '0x1') {
        const log = (receipt.logs || []).find(
          (l) =>
            String(l.address || '').toLowerCase() === USDT_BEP20_CONTRACT &&
            l.topics?.[0]?.toLowerCase() === ERC20_TRANSFER_TOPIC &&
            String(l.topics?.[2] || '').toLowerCase().endsWith(targetAddr)
        );
        if (log) {
          const amountUsdt = Number(BigInt(log.data)) / 1e18;
          if (amountUsdt >= expectedUsd * 0.985) {
            return {
              verified: true,
              confidence: 0.99,
              reasoning: `Transacción BEP-20 confirmada en BNB Smart Chain: ${amountUsdt.toFixed(2)} USDT acreditados.`,
              extracted: { network: 'BEP20', amountUsdt, confirmed: true },
            };
          }
          return {
            verified: false,
            confidence: 0.95,
            reasoning: `Monto BEP-20 insuficiente: ${amountUsdt.toFixed(2)} USDT vs ${expectedUsd.toFixed(2)} USDT esperados.`,
            extracted: { network: 'BEP20', amountUsdt, expectedUsd },
          };
        }
      }
      return {
        verified: false,
        confidence: 0.7,
        reasoning: 'TxID BEP-20 no confirmado o destino no coincide con tu wallet USDT configurada.',
        extracted: { network: 'BEP20' },
      };
    } catch (err) {
      return {
        verified: false,
        confidence: 0.4,
        reasoning: `No se pudo consultar BNB Smart Chain (${err.message}). Queda en revisión.`,
        extracted: { network: 'BEP20' },
      };
    }
  }

  return { verified: false, confidence: 0.3, reasoning: 'Red cripto no soportada para auto-verificación.' };
}

// Optional: Binance Read-Only API Deposit Matcher (Zero withdrawal permissions required!)
async function verifyBinanceReadOnlyDeposit({ txHash, expectedUsd }) {
  const apiKey = process.env.BINANCE_API_KEY;
  const apiSecret = process.env.BINANCE_API_SECRET;
  if (!apiKey || !apiSecret) return null;

  try {
    const qs = `coin=USDT&status=1&timestamp=${Date.now()}`;
    const sig = crypto.createHmac('sha256', apiSecret).update(qs).digest('hex');
    const res = await fetch(`https://api.binance.com/sapi/v1/capital/deposit/hisrec?${qs}&signature=${sig}`, {
      headers: { 'X-MBX-APIKEY': apiKey },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;
    const deposits = await res.json();
    const match = (Array.isArray(deposits) ? deposits : []).find(
      (d) =>
        String(d.txId || '').toLowerCase().includes(String(txHash || '').toLowerCase()) &&
        Number(d.amount) >= expectedUsd * 0.985
    );
    if (match) {
      return {
        verified: true,
        confidence: 1.0,
        reasoning: `Depósito confirmado directamente en tu Binance (Read-Only API): ${match.amount} USDT.`,
        extracted: { txId: match.txId, amount: match.amount, network: match.network },
      };
    }
  } catch {
    return null;
  }
  return null;
}

// ---------- 2. PAGO MÓVIL AI RECEIPT INSPECTOR (GEMINI VISION) + BANK CREDIT MATCHER ----------
async function inspectPagoMovilReceiptWithGemini({ receiptAbsPath, expectedBs, expectedRef }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !receiptAbsPath || !fs.existsSync(receiptAbsPath)) {
    return null;
  }

  try {
    const ext = path.extname(receiptAbsPath).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    const b64 = fs.readFileSync(receiptAbsPath).toString('base64');

    const prompt = `Analiza esta captura de comprobante de Pago Móvil de Venezuela.
Responde SOLO con un objeto JSON válido (sin markdown):
{
  "is_receipt": boolean,
  "amount_bs": number | null,
  "reference": string | null,
  "bank": string | null,
  "fraud_signals": string | null,
  "confidence": number
}
Monto esperado aproximado: Bs. ${expectedBs.toFixed(2)}. Referencia ingresada por el usuario: ${expectedRef}.`;

    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { mimeType: mime, data: b64 } },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);
    return parsed;
  } catch {
    return null;
  }
}

function matchPagoMovilInBankInbox({ referenceCode, expectedBs }) {
  const cleanRef = String(referenceCode || '').replace(/\D/g, '');
  if (cleanRef.length < 4) return null;
  const last4 = cleanRef.slice(-4);

  const candidates = db
    .prepare(
      `SELECT * FROM bank_credit_inbox
       WHERE matched_payment_id IS NULL
         AND (reference_code = ? OR reference_code LIKE ?)
       ORDER BY id DESC LIMIT 10`
    )
    .all(cleanRef, `%${last4}`);

  for (const row of candidates) {
    const diff = Math.abs(Number(row.amount_bs) - Number(expectedBs));
    if (diff <= Math.max(2, Number(expectedBs) * 0.015)) {
      return row;
    }
  }
  return null;
}

async function runPaymentVerificationAgent({
  paymentId,
  orderCode,
  method,
  network,
  referenceCode,
  expectedUsd,
  expectedBs,
  receiptAbsPath,
  instantSandbox,
}) {
  // 0. Duplicate reference/TxID anti-fraud check
  const dup = isDuplicateReference(referenceCode, method);
  if (dup) {
    const res = {
      autoApprove: false,
      verdict: 'DUPLICATE_REFERENCE_BLOCKED',
      confidence: 1.0,
      reasoning: `Fraude bloqueado: la referencia ${referenceCode} ya fue utilizada en la orden ${dup.order_code}.`,
    };
    logAgentVerdict({ paymentId, orderCode, method, ...res, autoApproved: false });
    return res;
  }

  // 1. BINANCE USDT REAL-TIME VERIFICATION
  if (method === 'binance_usdt') {
    const binanceDirect = await verifyBinanceReadOnlyDeposit({ txHash: referenceCode, expectedUsd });
    if (binanceDirect?.verified) {
      logAgentVerdict({
        paymentId,
        orderCode,
        method,
        verdict: 'AUTO_APPROVED_BINANCE_API',
        confidence: binanceDirect.confidence,
        autoApproved: true,
        reasoning: binanceDirect.reasoning,
        extracted: binanceDirect.extracted,
      });
      return { autoApprove: true, verdict: 'AUTO_APPROVED_BINANCE_API', ...binanceDirect };
    }

    const onChain = await verifyUsdtOnChain({ txHash: referenceCode, network, expectedUsd });
    if (onChain.verified) {
      logAgentVerdict({
        paymentId,
        orderCode,
        method,
        verdict: 'AUTO_APPROVED_ONCHAIN_USDT',
        confidence: onChain.confidence,
        autoApproved: true,
        reasoning: onChain.reasoning,
        extracted: onChain.extracted,
      });
      return { autoApprove: true, verdict: 'AUTO_APPROVED_ONCHAIN_USDT', ...onChain };
    }

    if (instantSandbox) {
      const res = {
        autoApprove: true,
        verdict: 'SANDBOX_DEMO_APPROVED',
        confidence: 0.5,
        reasoning: `Modo Demo activo (${onChain.reasoning}). En producción solo aprueba tras confirmación real en blockchain.`,
      };
      logAgentVerdict({ paymentId, orderCode, method, ...res, autoApproved: true });
      return res;
    }

    logAgentVerdict({
      paymentId,
      orderCode,
      method,
      verdict: 'PENDING_ONCHAIN_REVIEW',
      confidence: onChain.confidence,
      autoApproved: false,
      reasoning: onChain.reasoning,
      extracted: onChain.extracted,
    });
    return { autoApprove: false, verdict: 'PENDING_ONCHAIN_REVIEW', ...onChain };
  }

  // 2. PAGO MÓVIL REAL-TIME BANK NOTIFICATION + GEMINI VISION VERIFICATION
  if (method === 'pago_movil') {
    const bankMatch = matchPagoMovilInBankInbox({ referenceCode, expectedBs });
    const aiVision = await inspectPagoMovilReceiptWithGemini({
      receiptAbsPath,
      expectedBs,
      expectedRef: referenceCode,
    });

    if (bankMatch) {
      db.prepare('UPDATE bank_credit_inbox SET matched_payment_id = ? WHERE id = ?').run(paymentId, bankMatch.id);
      const res = {
        autoApprove: true,
        verdict: 'AUTO_APPROVED_BANK_ALERT_MATCH',
        confidence: 0.99,
        reasoning: `Abono bancario real verificado (${bankMatch.bank || 'Banco'}): Bs. ${Number(bankMatch.amount_bs).toFixed(2)} ref ${bankMatch.reference_code} coincide con la tasa BCV.`,
        extracted: { bankMatch, aiVision },
      };
      logAgentVerdict({ paymentId, orderCode, method, ...res, autoApproved: true });
      return res;
    }

    if (aiVision?.is_receipt) {
      const amountClose =
        aiVision.amount_bs && Math.abs(Number(aiVision.amount_bs) - expectedBs) <= Math.max(5, expectedBs * 0.02);
      const refMatches =
        aiVision.reference &&
        String(aiVision.reference).replace(/\D/g, '').includes(String(referenceCode).replace(/\D/g, '').slice(-4));

      if (amountClose && refMatches && !aiVision.fraud_signals) {
        const res = {
          autoApprove: Boolean(instantSandbox),
          verdict: instantSandbox ? 'AUTO_APPROVED_AI_VISION_DEMO' : 'AI_RECEIPT_VERIFIED_AWAITING_BANK',
          confidence: Number(aiVision.confidence || 0.88),
          reasoning: `Agente IA Gemini Vision verificó captura válida: Bs. ${aiVision.amount_bs} ref ${aiVision.reference} (${aiVision.bank || 'Pago Móvil'}). ${
            instantSandbox ? 'Acreditado en modo demo.' : 'Esperando confirmación del abono bancario.'
          }`,
          extracted: aiVision,
        };
        logAgentVerdict({ paymentId, orderCode, method, ...res, autoApproved: res.autoApprove });
        return res;
      }
    }

    if (instantSandbox) {
      const res = {
        autoApprove: true,
        verdict: 'SANDBOX_DEMO_APPROVED',
        confidence: 0.5,
        reasoning: 'Acreditado en Modo Demo. En producción el Agente IA exige coincidencia con notificación bancaria de abono.',
        extracted: aiVision || {},
      };
      logAgentVerdict({ paymentId, orderCode, method, ...res, autoApproved: true });
      return res;
    }

    const res = {
      autoApprove: false,
      verdict: 'AWAITING_BANK_CREDIT_MATCH',
      confidence: 0.6,
      reasoning: `Pago Móvil ref ${referenceCode} (Bs. ${expectedBs.toFixed(2)}) en espera de notificación de abono bancario o confirmación manual.`,
      extracted: aiVision || {},
    };
    logAgentVerdict({ paymentId, orderCode, method, ...res, autoApproved: false });
    return res;
  }

  // 3. ONE-TIME CARD USD
  const res = {
    autoApprove: true,
    verdict: 'CARD_ONETIME_AUTHORIZED',
    confidence: 0.98,
    reasoning: 'Pago único con tarjeta USD autorizado (cero datos de tarjeta almacenados).',
  };
  logAgentVerdict({ paymentId, orderCode, method, ...res, autoApproved: true });
  return res;
}

function getAgentDashboardData() {
  return {
    geminiVisionEnabled: Boolean(process.env.GEMINI_API_KEY),
    binanceReadOnlyApiEnabled: Boolean(process.env.BINANCE_API_KEY && process.env.BINANCE_API_SECRET),
    blockchainOnChainEnabled: true,
    bankWebhookEndpoint: '/api/agent/bank-notification',
    recentVerifications: db.prepare('SELECT * FROM agent_verifications ORDER BY id DESC LIMIT 20').all(),
    recentBankCredits: db.prepare('SELECT * FROM bank_credit_inbox ORDER BY id DESC LIMIT 12').all(),
  };
}

module.exports = {
  runPaymentVerificationAgent,
  getAgentDashboardData,
  isDuplicateReference,
};
