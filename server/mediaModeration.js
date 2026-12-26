/**
 * ============================================================================
 * LATI2 — ESCUDO IA DE CONTENIDO SEXUALIZADO EN CHATS PRIVADOS (DM)
 * ----------------------------------------------------------------------------
 * Titular exclusivo: Marlon Julio Pérez Gómez — C.I. V-17.440.055 — Venezolano.
 * Copyright (c) 2026 Marlon Julio Pérez Gómez. Todos los derechos reservados.
 * ============================================================================
 * Analiza fotos y videos enviados por DM antes de mostrarlos al receptor:
 *  - Si detecta contenido sexualizado, íntimo, desnudez o sugerente explícito,
 *    marca el mensaje como `isSensitive: true` para que el receptor lo reciba
 *    difuminado con la pregunta "¿Deseas ver este contenido?".
 *  - Si el contenido es normal, permite mostrarlo de forma natural en el chat
 *    (salvo que el receptor haya activado el modo estricto en sus ajustes).
 */
const fs = require('node:fs');

const SEXUAL_TEXT_REGEX =
  /\b(nude|nudes|desnud[oa]s?|encuerad[oa]|sin\s*ropa|pack|packs|xxx|nsfw|porno?|er[oó]tic[oa]|lencer[ií]a|ropa\s*interior|tanga|hilo\s*dental|tetas|senos|pechos|culo|nalgas|pene|verga|pipi|vagina|cuca|sexo|sexual|caliente|cachond[oa]|hot\s*pic|onlyfans|\+18|contenido\s*adulto|foto\s*[ií]ntima|video\s*[ií]ntimo|morbo|fetiche)\b/i;

function hasSexualizedTextCue(caption = '', originalName = '') {
  const combined = `${String(caption || '')} ${String(originalName || '')}`.trim();
  if (!combined) return false;
  return SEXUAL_TEXT_REGEX.test(combined);
}

/**
 * Multimodal Gemini 2.5 Flash moderation (when GEMINI_API_KEY is configured).
 * Supports images directly and video clips / extracted video poster frames.
 */
async function analyzeWithGemini({ base64Data, mimeType, caption = '' }) {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || !base64Data || !mimeType) return null;

  const endpoint =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  const prompt = [
    'You are a strict social-network DM safety moderator protecting users from unsolicited sexualized photos or videos.',
    'Inspect the attached image or video frame carefully and classify whether it contains sexualized, suggestive, nude, semi-nude, underwear/lingerie, cleavage/genital focus, sexually provocative poses, or NSFW adult content.',
    'Normal everyday photos (faces, fully clothed selfies, landscapes, food, pets, memes, objects, clothing, documents, celebrations) MUST be classified as "normal" with sexualized=false.',
    caption ? `Optional message caption accompanying the media: "${String(caption).slice(0, 160)}"` : '',
    'Respond ONLY with a valid JSON object (no markdown): {"sexualized":boolean,"category":"normal"|"suggestive"|"sexualized","confidence":number,"reason":"short reason in Spanish (max 90 chars)"}',
  ]
    .filter(Boolean)
    .join('\n');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
        safetySettings: [
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) return null;
    const json = await res.json();

    // If Gemini's own blockReason triggered for SEXUALLY_EXPLICIT, immediately flag as sensitive!
    const blockReason = json?.promptFeedback?.blockReason || '';
    const safetyRatings = json?.candidates?.[0]?.safetyRatings || [];
    const sexuallyExplicitHigh = safetyRatings.some(
      (r) =>
        r?.category === 'HARM_CATEGORY_SEXUALLY_EXPLICIT' &&
        ['MEDIUM', 'HIGH'].includes(String(r?.probability || '').toUpperCase())
    );
    if (blockReason === 'SEXUALLY_EXPLICIT' || sexuallyExplicitHigh) {
      return {
        isSensitive: true,
        source: 'gemini_vision',
        reason: 'Contenido posiblemente sexualizado detectado por Escudo IA.',
      };
    }

    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]);
    const category = String(parsed.category || 'normal').toLowerCase();
    const conf = Number(parsed.confidence || 0);
    const isSexualized =
      Boolean(parsed.sexualized) ||
      category === 'sexualized' ||
      (category === 'suggestive' && conf >= 0.55);

    return {
      isSensitive: isSexualized,
      source: 'gemini_vision',
      reason: isSexualized
        ? String(parsed.reason || 'Contenido posiblemente sexualizado o íntimo detectado por Escudo IA.').slice(0, 140)
        : '',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Main moderation entry point for uploaded DM images & videos.
 */
async function analyzeChatMedia({
  filePath = '',
  mimeType = '',
  originalName = '',
  mediaType = 'image',
  caption = '',
  previewFrameBase64 = '',
  clientSkinRatio = 0,
  clientCenterSkinRatio = 0,
  senderMarkedSensitive = false,
  recipientShieldMode = 'auto',
}) {
  // 0. Sender explicitly marked the media as sensitive
  if (senderMarkedSensitive) {
    return {
      isSensitive: true,
      source: 'sender_marked',
      reason: 'El remitente marcó este archivo como contenido sensible.',
    };
  }

  // 1. Caption or filename explicit sexualized cues
  if (hasSexualizedTextCue(caption, originalName)) {
    return {
      isSensitive: true,
      source: 'heuristic_text',
      reason: 'Escudo IA detectó indicios de contenido sexualizado o íntimo.',
    };
  }

  // 2. Multimodal AI Vision inspection (Gemini 2.5 Flash) when API key is available
  let aiVerdict = null;
  try {
    if (process.env.GEMINI_API_KEY) {
      if (previewFrameBase64 && previewFrameBase64.length > 100 && previewFrameBase64.length < 4 * 1024 * 1024) {
        const cleanB64 = previewFrameBase64.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '');
        aiVerdict = await analyzeWithGemini({
          base64Data: cleanB64,
          mimeType: 'image/jpeg',
          caption,
        });
      } else if (filePath && fs.existsSync(filePath)) {
        const stat = fs.statSync(filePath);
        if (stat.size > 0 && stat.size <= 10 * 1024 * 1024) {
          const b64 = fs.readFileSync(filePath).toString('base64');
          aiVerdict = await analyzeWithGemini({
            base64Data: b64,
            mimeType: mimeType || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
            caption,
          });
        }
      }
    }
  } catch {
    aiVerdict = null;
  }

  if (aiVerdict) {
    if (aiVerdict.isSensitive) return aiVerdict;
    // Normal according to AI Vision — respect receiver's strict preference if turned on
    if (recipientShieldMode === 'strict') {
      return {
        isSensitive: true,
        source: 'recipient_strict',
        reason: 'Tu modo estricto protege todas las fotos y videos antes de abrirlos.',
      };
    }
    return { isSensitive: false, source: 'gemini_vision', reason: '' };
  }

  // 3. Local visual skin-exposure fallback when external AI key is unavailable
  const skin = Number(clientSkinRatio || 0);
  const centerSkin = Number(clientCenterSkinRatio || 0);
  if ((Number.isFinite(skin) && skin >= 0.44) || (Number.isFinite(centerSkin) && centerSkin >= 0.56)) {
    return {
      isSensitive: true,
      source: 'heuristic_skin',
      reason: 'Contenido posiblemente íntimo o sexualizado detectado por el Escudo Visual.',
    };
  }

  // 4. Receiver strict mode: ask confirmation on all received media
  if (recipientShieldMode === 'strict') {
    return {
      isSensitive: true,
      source: 'recipient_strict',
      reason: 'Tu modo estricto pregunta antes de mostrar fotos o videos recibidos.',
    };
  }

  // Normal content -> display directly in chat
  return { isSensitive: false, source: 'normal', reason: '' };
}

module.exports = {
  analyzeChatMedia,
  hasSexualizedTextCue,
};
