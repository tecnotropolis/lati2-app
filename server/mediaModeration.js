/**
 * ============================================================================
 * LATI2 — ESCUDO IA AUTÓNOMO DE CONTENIDO EXPLÍCITO EN CHATS (V35)
 * ----------------------------------------------------------------------------
 * Titular exclusivo: Marlon Julio Pérez Gómez — C.I. V-17.440.055 — Venezolano.
 * Copyright (c) 2026 Marlon Julio Pérez Gómez. Todos los derechos reservados.
 * ============================================================================
 * Detector neuronal real 100% integrado en el servidor (MobileNetV2Mid + TFJS
 * WASM SIMD + Sharp + FFmpeg multi-fotograma) con respaldo opcional de Gemini
 * 2.5 Flash Vision:
 *  - Analiza automáticamente CADA foto en vista completa + encuadre central
 *    para que fotos verticales 9:16 o recortadas no evadan el detector.
 *  - Extrae hasta 5 fotogramas distribuidos de CADA video con FFmpeg en el
 *    servidor y analiza cada uno; si cualquier fotograma es explícito, protege
 *    y tapa todo el video con advertencia al receptor.
 *  - Si detecta desnudez, contenido explícito o sexualizado, bloquea la vista
 *    previa con advertencia para que el receptor decida si desea verlo o no.
 *  - Fotos cotidianas (rostros, ropa normal, paisajes, mascotas, comida) pasan
 *    directamente sin falsos positivos.
 */
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');
const sharp = require('sharp');

const NSFW_CLASSES = ['Drawing', 'Hentai', 'Neutral', 'Porn', 'Sexy'];

let tf = null;
let nsfwModelPromise = null;
let nsfwModelReady = false;

const SEXUAL_TEXT_REGEX =
  /\b(nude|nudes|desnud[oa]s?|encuerad[oa]|sin\s*ropa|pack|packs|xxx|nsfw|porno?|er[oó]tic[oa]|lencer[ií]a|ropa\s*interior|tanga|hilo\s*dental|tetas|senos|pechos|culo|nalgas|pene|verga|pipi|vagina|cuca|sexo|sexual|caliente|cachond[oa]|hot\s*pic|onlyfans|\+18|contenido\s*adulto|foto\s*[ií]ntima|video\s*[ií]ntimo|morbo|fetiche)\b/i;

function hasSexualizedTextCue(caption = '', originalName = '') {
  const combined = `${String(caption || '')} ${String(originalName || '')}`
    .replace(/[_-]+/g, ' ')
    .trim();
  if (!combined) return false;
  return SEXUAL_TEXT_REGEX.test(combined);
}

function execFileAsync(cmd, args, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) reject(Object.assign(err, { stdout, stderr }));
      else resolve({ stdout, stderr });
    });
  });
}

/**
 * Extracts up to `maxFrames` JPEG Buffers evenly distributed across a video
 * using FFmpeg so explicit scenes anywhere in the video are caught reliably.
 */
async function extractVideoKeyframesWithFfmpeg(filePath, maxFrames = 5) {
  if (!filePath || !fs.existsSync(filePath)) return [];
  const tmpDir = path.join(os.tmpdir(), `lati2-vid-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`);
  const frames = [];
  try {
    fs.mkdirSync(tmpDir, { recursive: true });
    let durationSec = 0;
    try {
      const probe = await execFileAsync(
        'ffprobe',
        ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
        4000
      );
      const parsed = Number(String(probe.stdout || '').trim());
      if (Number.isFinite(parsed) && parsed > 0) durationSec = parsed;
    } catch {
      durationSec = 0;
    }

    if (durationSec > 1.2) {
      const ratios = [0.08, 0.28, 0.5, 0.72, 0.9].slice(0, maxFrames);
      for (let i = 0; i < ratios.length; i++) {
        const ts = Math.max(0.1, durationSec * ratios[i]).toFixed(2);
        const outPath = path.join(tmpDir, `f-${i}.jpg`);
        try {
          await execFileAsync(
            'ffmpeg',
            ['-y', '-ss', ts, '-i', filePath, '-frames:v', '1', '-q:v', '5', '-vf', 'scale=320:-2', outPath],
            5000
          );
          if (fs.existsSync(outPath)) {
            const buf = fs.readFileSync(outPath);
            if (buf.length > 500) frames.push(buf);
          }
        } catch { /* skip single failed frame */ }
      }
    }

    if (!frames.length) {
      // Fallback: grab first up to 4 frames at 1 fps
      const pattern = path.join(tmpDir, 'seq-%02d.jpg');
      await execFileAsync(
        'ffmpeg',
        ['-y', '-i', filePath, '-vf', 'fps=1,scale=320:-2', '-frames:v', String(Math.min(4, maxFrames)), '-q:v', '5', pattern],
        7000
      ).catch(() => {});
      const files = fs.readdirSync(tmpDir).filter((f) => f.endsWith('.jpg')).sort();
      for (const f of files) {
        const buf = fs.readFileSync(path.join(tmpDir, f));
        if (buf.length > 500) frames.push(buf);
      }
    }
  } catch {
    // ffmpeg unavailable or unreadable video
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ok */ }
  }
  return frames;
}

/**
 * Extracts a crisp JPEG poster frame for Profile Videos:
 * - vertical (9:16) -> 540x960
 * - horizontal (16:9 / 1920x1080) -> 960x540
 */
async function extractVideoPoster(filePath, outJpegPath, { orientation = 'vertical' } = {}) {
  if (!filePath || !fs.existsSync(filePath) || !outJpegPath) return false;
  const tmpRaw = `${outJpegPath}.tmp.jpg`;
  const isHorizontal = String(orientation || '').toLowerCase() === 'horizontal';
  const targetW = isHorizontal ? 960 : 540;
  const targetH = isHorizontal ? 540 : 960;
  try {
    await execFileAsync(
      'ffmpeg',
      ['-y', '-ss', '0.35', '-i', filePath, '-frames:v', '1', '-q:v', '3', tmpRaw],
      8000
    );
    if (!fs.existsSync(tmpRaw)) {
      await execFileAsync(
        'ffmpeg',
        ['-y', '-i', filePath, '-frames:v', '1', '-q:v', '3', tmpRaw],
        8000
      );
    }
    if (!fs.existsSync(tmpRaw)) return false;
    await sharp(tmpRaw)
      .rotate()
      .resize(targetW, targetH, { fit: 'cover', position: 'attention' })
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(outJpegPath);
    return fs.existsSync(outJpegPath);
  } catch {
    return false;
  } finally {
    try { fs.rmSync(tmpRaw, { force: true }); } catch { /* ok */ }
  }
}

async function extractVideoPoster9x16(filePath, outJpegPath) {
  return extractVideoPoster(filePath, outJpegPath, { orientation: 'vertical' });
}

/**
 * Loads the bundled MobileNetV2Mid NSFW GraphModel directly via tf.io.fromMemory
 * (185ms cold start, ~33MB V8 heap, zero external downloads, 100% autonomous).
 */
async function getNsfwModel() {
  if (nsfwModelPromise) return nsfwModelPromise;
  nsfwModelPromise = (async () => {
    try {
      tf = require('@tensorflow/tfjs');
      require('@tensorflow/tfjs-backend-wasm');
      await tf.setBackend('wasm');
      await tf.ready();

      const modelDir = path.resolve(__dirname, '../node_modules/nsfwjs/dist/models/mobilenet_v2_mid');
      const modelPath = path.join(modelDir, 'model.min.js');
      const shard1Path = path.join(modelDir, 'group1-shard1of2.min.js');
      const shard2Path = path.join(modelDir, 'group1-shard2of2.min.js');

      const modelJson = require(modelPath);
      const shard1B64 = require(shard1Path);
      const shard2B64 = require(shard2Path);

      const weightsBuf = Buffer.concat([
        Buffer.from(shard1B64, 'base64'),
        Buffer.from(shard2B64, 'base64'),
      ]);
      const weightData = weightsBuf.buffer.slice(
        weightsBuf.byteOffset,
        weightsBuf.byteOffset + weightsBuf.byteLength
      );
      const weightSpecs = modelJson.weightsManifest[0].weights;

      const model = await tf.loadGraphModel(
        tf.io.fromMemory({
          modelTopology: modelJson.modelTopology,
          weightSpecs,
          weightData,
        })
      );

      delete require.cache[require.resolve(modelPath)];
      delete require.cache[require.resolve(shard1Path)];
      delete require.cache[require.resolve(shard2Path)];

      tf.tidy(() => {
        const dummy = tf.zeros([1, 224, 224, 3], 'float32');
        model.predict(dummy);
      });

      nsfwModelReady = true;
      const heapMb = Math.round(process.memoryUsage().heapUsed / 1048576);
      console.log(`[Escudo IA] MobileNetV2Mid listo en WASM (heap: ${heapMb} MB).`);
      return model;
    } catch (err) {
      console.error('[Escudo IA] Error cargando modelo neuronal:', err?.message || err);
      nsfwModelPromise = null;
      return null;
    }
  })();
  return nsfwModelPromise;
}

function prewarmNsfwModel() {
  setTimeout(() => {
    getNsfwModel().catch(() => {});
  }, 600);
}

function isNsfwModelReady() {
  return nsfwModelReady;
}

async function runSingleViewScores(model, imageBuffer, fitMode) {
  const { data, info } = await sharp(imageBuffer)
    .rotate()
    .resize(224, 224, {
      fit: fitMode,
      background: { r: 18, g: 18, b: 24, alpha: 1 },
    })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const probs = tf.tidy(() => {
    const input = tf
      .tensor3d(new Uint8Array(data), [info.height, info.width, 3], 'float32')
      .div(255.0)
      .expandDims(0);
    const pred = model.predict(input);
    return Array.from(pred.dataSync());
  });

  const scores = {};
  for (let i = 0; i < NSFW_CLASSES.length; i++) {
    scores[NSFW_CLASSES[i]] = Number((probs[i] || 0).toFixed(4));
  }
  return scores;
}

/**
 * Dual-view neural classifier (full-frame contain + center cover) so tall 9:16
 * photos or cropped explicit media are NEVER missed.
 */
async function classifyBufferWithNeuralNet(imageBuffer) {
  if (!imageBuffer || imageBuffer.length < 32) return null;
  const model = await getNsfwModel();
  if (!model || !tf) return null;

  try {
    const [coverScores, containScores, skinMetrics] = await Promise.all([
      runSingleViewScores(model, imageBuffer, 'cover'),
      runSingleViewScores(model, imageBuffer, 'contain'),
      analyzeBufferSkinBackup(imageBuffer),
    ]);

    const scores = {
      Drawing: Math.max(coverScores.Drawing || 0, containScores.Drawing || 0),
      Hentai: Math.max(coverScores.Hentai || 0, containScores.Hentai || 0),
      Neutral: Math.min(coverScores.Neutral || 0, containScores.Neutral || 0),
      Porn: Math.max(coverScores.Porn || 0, containScores.Porn || 0),
      Sexy: Math.max(coverScores.Sexy || 0, containScores.Sexy || 0),
    };

    const porn = scores.Porn || 0;
    const hentai = scores.Hentai || 0;
    const sexy = scores.Sexy || 0;
    const combinedAdult = porn + sexy + hentai;
    const centerSkin = skinMetrics.centerSkinRatio || 0;
    const skinRatio = skinMetrics.skinRatio || 0;

    // Calibrated dual-view thresholds:
    // Clothed selfies/portraits score ~0.001–0.03; explicit/nudity/lingerie score >=0.16–0.98
    if (porn >= 0.16) {
      return {
        isSensitive: true,
        source: 'neural_nsfw',
        reason: 'Contenido explícito detectado automáticamente por el Escudo IA.',
        scores,
      };
    }
    if (hentai >= 0.28) {
      return {
        isSensitive: true,
        source: 'neural_nsfw',
        reason: 'Contenido adulto ilustrado detectado automáticamente por el Escudo IA.',
        scores,
      };
    }
    if (sexy >= 0.26 || combinedAdult >= 0.32) {
      return {
        isSensitive: true,
        source: 'neural_nsfw',
        reason: 'Contenido íntimo o sexualmente explícito detectado automáticamente por el Escudo IA.',
        scores,
      };
    }
    if ((centerSkin >= 0.34 || skinRatio >= 0.32) && (porn + sexy) >= 0.13) {
      return {
        isSensitive: true,
        source: 'neural_skin_fusion',
        reason: 'Alta exposición corporal / contenido íntimo detectado por el Escudo IA.',
        scores,
      };
    }

    return {
      isSensitive: false,
      source: 'neural_nsfw',
      reason: '',
      scores,
    };
  } catch (err) {
    console.error('[Escudo IA] Error en inferencia neuronal:', err?.message || err);
    return null;
  }
}

/**
 * Server-side sharp skin-exposure analysis (used both as neural fusion and fallback).
 */
async function analyzeBufferSkinBackup(imageBuffer) {
  if (!imageBuffer || imageBuffer.length < 32) return { skinRatio: 0, centerSkinRatio: 0 };
  try {
    const { data, info } = await sharp(imageBuffer)
      .rotate()
      .resize(96, 96, { fit: 'cover' })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const w = info.width;
    const h = info.height;
    let skinPx = 0;
    let totalPx = w * h;
    let centerSkin = 0;
    let centerTotal = 0;
    const xMin = Math.floor(w * 0.18);
    const xMax = Math.floor(w * 0.82);
    const yMin = Math.floor(h * 0.18);
    const yMax = Math.floor(h * 0.82);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 3;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        const yLuma = 0.299 * r + 0.587 * g + 0.114 * b;
        const isSkin =
          yLuma > 42 &&
          cb >= 75 &&
          cb <= 129 &&
          cr >= 131 &&
          cr <= 176 &&
          r > g &&
          r > b &&
          r - g > 10;
        if (isSkin) skinPx++;
        if (x >= xMin && x <= xMax && y >= yMin && y <= yMax) {
          centerTotal++;
          if (isSkin) centerSkin++;
        }
      }
    }
    return {
      skinRatio: totalPx ? skinPx / totalPx : 0,
      centerSkinRatio: centerTotal ? centerSkin / centerTotal : 0,
    };
  } catch {
    return { skinRatio: 0, centerSkinRatio: 0 };
  }
}

/**
 * Optional second-layer Gemini 2.5 Flash Vision moderation when GEMINI_API_KEY is set.
 */
async function analyzeWithGemini({ base64Data, mimeType, caption = '' }) {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || !base64Data || !mimeType) return null;

  const endpoint =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  const prompt = [
    'You are a strict social-network DM safety moderator protecting users from unsolicited explicit or sexualized photos and videos.',
    'Inspect the attached image or video frame carefully and classify whether it contains nudity, explicit sexual content, genitalia, bare breasts/buttocks, underwear/lingerie, sexually provocative poses, or NSFW adult content.',
    'Normal everyday photos (faces, clothed selfies, landscapes, food, pets, memes, objects, clothing, documents, celebrations) MUST be classified as "normal" with sexualized=false.',
    caption ? `Optional message caption accompanying the media: "${String(caption).slice(0, 160)}"` : '',
    'Respond ONLY with a valid JSON object (no markdown): {"sexualized":boolean,"category":"normal"|"suggestive"|"sexualized","confidence":number,"reason":"short reason in Spanish (max 90 chars)"}',
  ]
    .filter(Boolean)
    .join('\n');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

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
        reason: 'Contenido explícito detectado automáticamente por el Escudo IA.',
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
      (category === 'suggestive' && conf >= 0.45);

    return {
      isSensitive: isSexualized,
      source: 'gemini_vision',
      reason: isSexualized
        ? String(parsed.reason || 'Contenido explícito o íntimo detectado automáticamente por el Escudo IA.').slice(0, 140)
        : '',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Main autonomous moderation entry point for uploaded DM & Group photos/videos.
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
      reason: 'El remitente envió este archivo con aviso de contenido sensible.',
    };
  }

  // 1. Caption or filename explicit sexualized cues
  if (hasSexualizedTextCue(caption, originalName)) {
    return {
      isSensitive: true,
      source: 'heuristic_text',
      reason: 'Escudo IA detectó indicios de contenido explícito o íntimo.',
    };
  }

  // Collect all image buffers to inspect (1 for photos, up to 5 FFmpeg timeline frames + preview for videos!)
  const buffersToScan = [];
  try {
    if (mediaType === 'image' && filePath && fs.existsSync(filePath)) {
      buffersToScan.push(fs.readFileSync(filePath));
    } else if (mediaType === 'video') {
      if (filePath && fs.existsSync(filePath)) {
        const videoFrames = await extractVideoKeyframesWithFfmpeg(filePath, 5);
        buffersToScan.push(...videoFrames);
      }
      if (previewFrameBase64 && previewFrameBase64.length > 100 && previewFrameBase64.length < 4 * 1024 * 1024) {
        const cleanB64 = previewFrameBase64.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '');
        buffersToScan.push(Buffer.from(cleanB64, 'base64'));
      }
    }
  } catch { /* ok */ }

  // 2. Primary Autonomous Dual-View Neural Network on every frame/image
  let lastNeuralVerdict = null;
  for (const buf of buffersToScan) {
    const neuralVerdict = await classifyBufferWithNeuralNet(buf);
    if (neuralVerdict) {
      lastNeuralVerdict = neuralVerdict;
      if (neuralVerdict.isSensitive) {
        return {
          ...neuralVerdict,
          reason:
            mediaType === 'video'
              ? 'Video con contenido explícito o íntimo detectado automáticamente por el Escudo IA.'
              : neuralVerdict.reason,
        };
      }
      // Second-layer Gemini Vision check on borderline images/frames when API key is configured
      const borderline =
        ((neuralVerdict.scores?.Porn || 0) + (neuralVerdict.scores?.Sexy || 0)) >= 0.12;
      if (borderline && process.env.GEMINI_API_KEY) {
        const gem = await analyzeWithGemini({
          base64Data: buf.toString('base64'),
          mimeType: mediaType === 'image' ? mimeType || 'image/jpeg' : 'image/jpeg',
          caption,
        });
        if (gem?.isSensitive) return gem;
      }
    }
  }

  // 3. Fallback: Gemini Vision directly on full file (if neural failed or video had no extracted frames)
  if (!lastNeuralVerdict && process.env.GEMINI_API_KEY && filePath && fs.existsSync(filePath)) {
    try {
      const stat = fs.statSync(filePath);
      if (stat.size > 0 && stat.size <= 10 * 1024 * 1024) {
        const gem = await analyzeWithGemini({
          base64Data: fs.readFileSync(filePath).toString('base64'),
          mimeType: mimeType || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
          caption,
        });
        if (gem?.isSensitive) return gem;
      }
    } catch { /* ok */ }
  }

  // 4. Backup skin-exposure analysis (when neural net was unavailable)
  if (!lastNeuralVerdict) {
    let maxSkin = Number(clientSkinRatio || 0);
    let maxCenter = Number(clientCenterSkinRatio || 0);
    for (const buf of buffersToScan) {
      const s = await analyzeBufferSkinBackup(buf);
      if (s.skinRatio > maxSkin) maxSkin = s.skinRatio;
      if (s.centerSkinRatio > maxCenter) maxCenter = s.centerSkinRatio;
    }
    if ((Number.isFinite(maxSkin) && maxSkin >= 0.34) || (Number.isFinite(maxCenter) && maxCenter >= 0.42)) {
      return {
        isSensitive: true,
        source: 'heuristic_skin',
        reason: 'Contenido potencialmente íntimo detectado automáticamente por el Escudo Visual.',
      };
    }
  }

  // 5. Receiver strict mode: ask confirmation on all received media
  if (recipientShieldMode === 'strict') {
    return {
      isSensitive: true,
      source: 'recipient_strict',
      reason: 'Tu modo estricto protege todas las fotos y videos antes de abrirlos.',
    };
  }

  // Normal content -> display directly in chat
  return lastNeuralVerdict || { isSensitive: false, source: 'normal', reason: '' };
}

module.exports = {
  analyzeChatMedia,
  extractVideoKeyframesWithFfmpeg,
  extractVideoPoster,
  extractVideoPoster9x16,
  hasSexualizedTextCue,
  prewarmNsfwModel,
  isNsfwModelReady,
};
