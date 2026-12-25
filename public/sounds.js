/**
 * ============================================================================
 * LATI2 — Motor de Sonidos Dinámicos (Web Audio API, 100% nativo y sin latencia)
 * Propiedad Intelectual Exclusiva: Marlon Julio Pérez Gómez (C.I. V-17.440.055)
 * ============================================================================
 */
(() => {
  const STORAGE_KEY = 'lati2_sound_enabled';
  let ctx = null;
  let enabled = true;
  let lastSloshAt = 0;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === '0') enabled = false;
  } catch { /* ok */ }

  function ensureContext() {
    if (!enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Unlock AudioContext on first user gesture (required by iOS Safari & Chrome)
  function unlock() {
    const c = ensureContext();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const g = c.createGain();
      g.gain.value = 0.0001;
      osc.connect(g).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + 0.01);
    } catch { /* ok */ }
  }
  window.addEventListener('pointerdown', unlock, { once: true, passive: true });
  window.addEventListener('touchstart', unlock, { once: true, passive: true });

  function tone(c, { freq, endFreq = null, start = 0, dur = 0.16, type = 'sine', gain = 0.08 }) {
    const now = c.currentTime + start;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + Math.min(0.02, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  const Lati2Sound = {
    isEnabled() {
      return enabled;
    },
    setEnabled(next) {
      enabled = Boolean(next);
      try { localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0'); } catch { /* ok */ }
      if (enabled) {
        ensureContext();
        this.tap();
      }
      return enabled;
    },
    toggle() {
      return this.setEnabled(!enabled);
    },

    // Delicate iOS frosted glass droplet tap
    tap() {
      const c = ensureContext();
      if (!c) return;
      tone(c, { freq: 740, endFreq: 980, dur: 0.06, type: 'sine', gain: 0.045 });
    },

    // Warm realistic double heartbeat ("lub-dub")
    heartbeat() {
      const c = ensureContext();
      if (!c) return;
      tone(c, { freq: 74, endFreq: 42, start: 0, dur: 0.16, type: 'sine', gain: 0.22 });
      tone(c, { freq: 148, endFreq: 86, start: 0, dur: 0.09, type: 'triangle', gain: 0.06 });
      tone(c, { freq: 92, endFreq: 48, start: 0.21, dur: 0.18, type: 'sine', gain: 0.18 });
      tone(c, { freq: 523.25, endFreq: 659.25, start: 0.24, dur: 0.22, type: 'sine', gain: 0.04 });
    },

    // Magical 2s mascot startup harp + gentle pulse
    splash() {
      const c = ensureContext();
      if (!c) return;
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((n, idx) => {
        tone(c, { freq: n, start: idx * 0.09, dur: 0.36, type: 'sine', gain: 0.055 });
      });
      tone(c, { freq: 72, endFreq: 44, start: 0.1, dur: 0.18, type: 'sine', gain: 0.16 });
    },

    // Liquid wave shimmer & soft bubble pop when tilting the crystal heart
    slosh(intensity = 0.5) {
      const c = ensureContext();
      if (!c) return;
      const nowMs = performance.now();
      if (nowMs - lastSloshAt < 230) return;
      lastSloshAt = nowMs;

      const level = Math.max(0.25, Math.min(1, Number(intensity || 0.5)));
      // Filtered soft water swish
      const bufferSize = Math.floor(c.sampleRate * 0.22);
      const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }
      const noise = c.createBufferSource();
      noise.buffer = buffer;

      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520 + level * 420, c.currentTime);
      filter.frequency.exponentialRampToValueAtTime(980 + level * 380, c.currentTime + 0.18);
      filter.Q.value = 4.2;

      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.065 * level, c.currentTime + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.22);

      noise.connect(filter).connect(g).connect(c.destination);
      noise.start();

      // Tiny crystal bubble droplet
      tone(c, {
        freq: 380 + level * 140,
        endFreq: 740 + level * 220,
        start: 0.04,
        dur: 0.09,
        type: 'sine',
        gain: 0.035 * level,
      });
    },

    // Romantic sparkle chord when sending a gift or confirming payment
    giftSent() {
      const c = ensureContext();
      if (!c) return;
      const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      chord.forEach((f, i) => {
        tone(c, { freq: f, start: i * 0.07, dur: 0.42, type: 'sine', gain: 0.07 });
      });
      tone(c, { freq: 82, endFreq: 48, start: 0, dur: 0.16, type: 'sine', gain: 0.14 });
    },

    // Golden celebration fanfare on reaching 200 gifts / National Ranking!
    rankUp() {
      const c = ensureContext();
      if (!c) return;
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      fanfare.forEach((f, i) => {
        tone(c, { freq: f, start: i * 0.08, dur: 0.55, type: 'triangle', gain: 0.065 });
      });
    },

    // Theme palette shift chime (higher crystalline for feminine, deeper silk for masculine)
    themeSwitch(themeName) {
      const c = ensureContext();
      if (!c) return;
      const isMasc = themeName === 'masculino';
      const notes = isMasc ? [329.63, 440, 523.25] : [587.33, 783.99, 1046.5];
      notes.forEach((f, i) => {
        tone(c, { freq: f, start: i * 0.06, dur: 0.24, type: 'sine', gain: 0.05 });
      });
    },

    // Pleasant soft confirmation chime
    success() {
      const c = ensureContext();
      if (!c) return;
      tone(c, { freq: 587.33, start: 0, dur: 0.14, type: 'sine', gain: 0.06 });
      tone(c, { freq: 880, start: 0.09, dur: 0.24, type: 'sine', gain: 0.065 });
    },

    // Subtle soft error tone
    error() {
      const c = ensureContext();
      if (!c) return;
      tone(c, { freq: 240, endFreq: 185, start: 0, dur: 0.14, type: 'triangle', gain: 0.06 });
    },
  };

  window.Lati2Sound = Lati2Sound;
})();
