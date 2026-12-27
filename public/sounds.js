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

  const NOTIF_SOUND_KEY = 'lati2_notif_sound';
  const NOTIF_SOUNDS = ['cristal', 'latido', 'burbuja', 'campana', 'arpegio'];
  let notifSound = 'cristal';
  try {
    const savedNotif = localStorage.getItem(NOTIF_SOUND_KEY);
    if (savedNotif && NOTIF_SOUNDS.includes(savedNotif)) notifSound = savedNotif;
  } catch { /* ok */ }

  function playNotifPreset(c, preset, soft = false) {
    const scale = soft ? 0.72 : 1;
    if (preset === 'latido') {
      tone(c, { freq: 88, endFreq: 52, start: 0, dur: 0.12, type: 'sine', gain: 0.15 * scale });
      tone(c, { freq: 659.25, start: 0.04, dur: 0.16, type: 'sine', gain: 0.065 * scale });
      tone(c, { freq: 987.77, start: 0.14, dur: 0.28, type: 'sine', gain: 0.075 * scale });
      return;
    }
    if (preset === 'burbuja') {
      tone(c, { freq: 440, endFreq: 880, start: 0, dur: 0.11, type: 'sine', gain: 0.075 * scale });
      tone(c, { freq: 660, endFreq: 1320, start: 0.1, dur: 0.14, type: 'sine', gain: 0.07 * scale });
      return;
    }
    if (preset === 'campana') {
      tone(c, { freq: 1046.5, start: 0, dur: 0.42, type: 'sine', gain: 0.075 * scale });
      tone(c, { freq: 2093, start: 0, dur: 0.24, type: 'sine', gain: 0.028 * scale });
      tone(c, { freq: 1318.5, start: 0.13, dur: 0.45, type: 'sine', gain: 0.065 * scale });
      return;
    }
    if (preset === 'arpegio') {
      [587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
        tone(c, { freq: f, start: idx * 0.065, dur: 0.26, type: 'sine', gain: 0.062 * scale });
      });
      return;
    }
    // Default 'cristal': clean modern iOS-inspired dual glass chime
    tone(c, { freq: 783.99, start: 0, dur: 0.16, type: 'sine', gain: 0.078 * scale });
    tone(c, { freq: 1174.66, start: 0.085, dur: 0.3, type: 'sine', gain: 0.082 * scale });
    tone(c, { freq: 1567.98, start: 0.16, dur: 0.22, type: 'sine', gain: 0.032 * scale });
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
    getNotifSound() {
      return notifSound;
    },
    setNotifSound(preset, preview = true) {
      if (!NOTIF_SOUNDS.includes(preset)) return notifSound;
      notifSound = preset;
      try { localStorage.setItem(NOTIF_SOUND_KEY, notifSound); } catch { /* ok */ }
      if (preview) this.notification(notifSound);
      return notifSound;
    },

    // Delicate iOS frosted glass droplet tap
    tap() {
      const c = ensureContext();
      if (!c) return;
      tone(c, { freq: 740, endFreq: 980, dur: 0.06, type: 'sine', gain: 0.045 });
    },

    // Ultra-subtle tactile cue for native swipe/gesture transitions
    swipe() {
      const c = ensureContext();
      if (!c) return;
      tone(c, { freq: 420, endFreq: 680, dur: 0.055, type: 'sine', gain: 0.032 });
    },

    // Customizable crisp chime when a new notification arrives
    notification(overridePreset) {
      const c = ensureContext();
      if (!c) return;
      const preset = NOTIF_SOUNDS.includes(overridePreset) ? overridePreset : notifSound;
      playNotifPreset(c, preset, false);
    },

    // Soft pop chime when an incoming chat message or voice note arrives
    dmIncoming(overridePreset) {
      const c = ensureContext();
      if (!c) return;
      const preset = NOTIF_SOUNDS.includes(overridePreset) ? overridePreset : notifSound;
      playNotifPreset(c, preset, true);
    },

    // Short crisp pip when voice note recording starts
    voiceStart() {
      const c = ensureContext();
      if (!c) return;
      tone(c, { freq: 523.25, endFreq: 783.99, start: 0, dur: 0.09, type: 'sine', gain: 0.07 });
    },

    // Light upward confirmation whoosh when voice note is sent
    voiceSend() {
      const c = ensureContext();
      if (!c) return;
      tone(c, { freq: 587.33, endFreq: 880, start: 0, dur: 0.1, type: 'sine', gain: 0.06 });
      tone(c, { freq: 880, endFreq: 1174.66, start: 0.06, dur: 0.16, type: 'sine', gain: 0.055 });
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
