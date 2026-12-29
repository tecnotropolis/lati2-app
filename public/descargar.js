/* ============================================================================
   LATI2 — INTERACTIVE LANDING ENGINE (/descargar)
   Propiedad intelectual exclusiva de Marlon Julio Pérez Gómez (V-17.440.055)
   ============================================================================ */
(() => {
  const GOAL = 200;
  let demoGifts = 196;
  let tiltDeg = 0;
  let bcvRate = 948.9664;
  let deferredPrompt = null;
  let celebrated = false;

  const PACKS = {
    10:  { credits: 10,  pct: 5,  regular: 9.9,  usd: 9.4,   save: 0.5 },
    20:  { credits: 20,  pct: 10, regular: 19.8, usd: 17.82, save: 1.98 },
    50:  { credits: 50,  pct: 15, regular: 49.5, usd: 42.08, save: 7.42 },
    100: { credits: 100, pct: 20, regular: 99.0, usd: 79.2,  save: 19.8 },
  };

  const STEPS = {
    1: {
      icon: '💘',
      title: 'Crea tu corazón y recibe tu 1er regalo gratis',
      copy: 'Regístrate en segundos con tu correo y teléfono, sube hasta 4 fotos a tu galería, personaliza tus colores (Rosa, Azul, Lavanda o Menta) y regala gratis a otro participante.',
    },
    2: {
      icon: '📲',
      title: 'Comparte tu corazón con todos',
      copy: 'Lati2 crea tu enlace personal y tu tarjeta QR para compartir donde y como tú quieras. Quien los abra entra directo a tu perfil para enviarte un regalo al instante.',
    },
    3: {
      icon: '🏆',
      title: 'Llega a 200 regalos y entra al Top Latidos',
      copy: 'Cada obsequio llena tu corazón líquido en tiempo real. Al alcanzar 200 regalos entras oficialmente al Top Latidos sin fronteras — y solo tú puedes ver quién te regaló.',
    },
  };

  const $ = (id) => document.getElementById(id);
  const toastHost = $('toast-host');
  const heartBtn = $('lp-heart-btn');
  const liquidGroup = $('lp-liquid-group');
  const waveFront = $('lp-wave-front');
  const waveBack = $('lp-wave-back');
  const burstLayer = $('lp-burst-layer');
  const demoCount = $('lp-demo-count');
  const demoBarFill = $('lp-demo-bar-fill');
  const demoStatus = $('lp-demo-status');
  const demoReset = $('lp-demo-reset');
  const tiltSlider = $('lp-tilt-slider');
  const soundBtn = $('lp-btn-sound');
  const installBtn = $('btn-dl-install');
  const installDialog = $('lp-install-dialog');
  const dialogClose = $('lp-dlg-close');

  const sfx = () => window.Lati2Sound;

  function toast(msg) {
    if (!toastHost) return;
    const el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = msg;
    toastHost.append(el);
    setTimeout(() => el.remove(), 3200);
  }

  function fmtNum(val) {
    return Number(val || 0).toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  // ---- Theme Switcher ----
  const DARK_THEMES = new Set(['noche', 'vino', 'abismo', 'bosque']);
  function applyTheme(theme, playSound = false) {
    document.documentElement.dataset.theme = theme;
    if (DARK_THEMES.has(theme)) document.documentElement.dataset.darkTheme = '1';
    else delete document.documentElement.dataset.darkTheme;
    try { localStorage.setItem('lati2_theme', theme); } catch { /* ok */ }
    document.querySelectorAll('[data-lp-theme]').forEach((b) => {
      b.classList.toggle('active', b.dataset.lpTheme === theme);
    });
    document.querySelectorAll('[data-set-theme]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.setTheme === theme);
    });
    if (playSound) sfx()?.themeSwitch?.(theme);
  }

  try {
    const saved = localStorage.getItem('lati2_theme');
    if (saved) applyTheme(saved, false);
  } catch { /* ok */ }

  document.querySelectorAll('[data-lp-theme]').forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.lpTheme, true));
  });

  // ---- Sound Toggle ----
  function syncSoundIcon() {
    if (!soundBtn) return;
    const enabled = sfx() ? sfx().isEnabled() : true;
    soundBtn.textContent = enabled ? '🔊' : '🔇';
    soundBtn.setAttribute('aria-pressed', String(enabled));
  }

  soundBtn?.addEventListener('click', () => {
    if (!sfx()) return;
    const next = sfx().toggle();
    syncSoundIcon();
    toast(next ? 'Sonidos de Lati2 activados' : 'Sonidos silenciados');
  });
  setTimeout(syncSoundIcon, 120);

  // ---- Interactive Liquid Heart Sandbox ----
  let wavePhase = 0;
  function renderHeartLiquid() {
    if (!liquidGroup || !waveFront || !waveBack) return;
    const ratio = Math.min(1, Math.max(0.12, demoGifts / GOAL));
    const yBase = 152 - ratio * 134;
    const slosh = Math.sin(wavePhase) * 4;
    const slosh2 = Math.cos(wavePhase * 0.85) * 4;

    waveFront.setAttribute(
      'd',
      `M-50 ${yBase} Q 20 ${yBase - 8 + slosh} 90 ${yBase} T 230 ${yBase} L 230 220 L -50 220 Z`
    );
    waveBack.setAttribute(
      'd',
      `M-50 ${yBase - 4} Q 35 ${yBase + 6 + slosh2} 90 ${yBase - 4} T 230 ${yBase - 4} L 230 220 L -50 220 Z`
    );
    liquidGroup.setAttribute('transform', `rotate(${tiltDeg.toFixed(1)} 90 ${yBase.toFixed(1)})`);
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) {
    const tick = () => {
      wavePhase += 0.065;
      renderHeartLiquid();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else {
    renderHeartLiquid();
  }

  function spawnBurst(emoji) {
    if (!burstLayer) return;
    const count = demoGifts >= GOAL ? 5 : 2;
    for (let i = 0; i < count; i += 1) {
      const el = document.createElement('span');
      el.className = 'lp-float-gift';
      el.textContent = i === 0 ? emoji : '✨';
      el.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 90)}px`);
      el.style.animationDelay = `${i * 70}ms`;
      burstLayer.append(el);
      setTimeout(() => el.remove(), 1050);
    }
  }

  function updateDemoUI() {
    const remaining = Math.max(0, GOAL - demoGifts);
    const pct = Math.min(100, Math.round((demoGifts / GOAL) * 100));
    if (demoCount) demoCount.textContent = `${demoGifts} / ${GOAL} regalos`;
    if (demoBarFill) demoBarFill.style.width = `${pct}%`;

    if (remaining === 0) {
      if (demoStatus) demoStatus.textContent = '🏆 ¡CORAZÓN LLENO! Entraste al Top Latidos sin fronteras';
      if (demoReset) demoReset.hidden = false;
      if (!celebrated) {
        celebrated = true;
        sfx()?.rankUp?.();
        toast('🏆 ¡Así se siente conquistar el Top Latidos en Lati2!');
      }
    } else {
      if (demoStatus) {
        demoStatus.textContent = remaining === 1
          ? '¡Solo falta 1 regalo más para entrar al Top Latidos!'
          : `Toca un regalo abajo — ¡solo faltan ${remaining} para entrar al Top Latidos!`;
      }
      if (demoReset) demoReset.hidden = true;
    }
  }

  function sendDemoGift(emoji = '💖', label = 'Latido') {
    if (demoGifts >= GOAL) {
      spawnBurst('🏆');
      sfx()?.heartbeat?.();
      return;
    }
    demoGifts = Math.min(GOAL, demoGifts + 1);
    heartBtn?.classList.add('pulse');
    setTimeout(() => heartBtn?.classList.remove('pulse'), 180);
    spawnBurst(emoji);
    sfx()?.giftSent?.();
    updateDemoUI();
    if (demoGifts < GOAL) {
      toast(`${emoji} Enviaste ${label} · Faltan ${GOAL - demoGifts}`);
    }
  }

  heartBtn?.addEventListener('click', () => sendDemoGift('💖', 'Latido'));
  document.querySelectorAll('[data-demo-gift]').forEach((btn) => {
    btn.addEventListener('click', () => sendDemoGift(btn.dataset.demoGift, btn.dataset.demoName));
  });

  demoReset?.addEventListener('click', () => {
    demoGifts = 196;
    celebrated = false;
    updateDemoUI();
    sfx()?.tap?.();
  });

  tiltSlider?.addEventListener('input', (e) => {
    tiltDeg = Number(e.target.value || 0);
    renderHeartLiquid();
    sfx()?.slosh?.(Math.abs(tiltDeg) / 28);
  });

  // Gentle live orientation response on mobile HTTPS when available without blocking
  window.addEventListener('deviceorientation', (e) => {
    if (typeof e.gamma === 'number' && Math.abs(e.gamma) > 1.5) {
      tiltDeg = Math.max(-28, Math.min(28, e.gamma * 0.75));
      if (tiltSlider) tiltSlider.value = String(Math.round(tiltDeg));
    }
  }, { passive: true });

  updateDemoUI();

  // ---- Interactive 3-Step Tabs ----
  document.querySelectorAll('[data-step]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.step;
      const data = STEPS[key];
      if (!data) return;
      document.querySelectorAll('[data-step]').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      $('lp-step-icon').textContent = data.icon;
      $('lp-step-heading').textContent = data.title;
      $('lp-step-copy').textContent = data.copy;
      sfx()?.tap?.();
    });
  });

  // ---- Interactive Pack Calculator ----
  let activePack = 50;
  function renderPack(credits) {
    const p = PACKS[credits] || PACKS[50];
    activePack = p.credits;
    document.querySelectorAll('[data-pack]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.pack) === p.credits);
    });
    const ves = p.usd * bcvRate;
    $('lp-pack-usd').textContent = `$${fmtNum(p.usd)} USD`;
    $('lp-pack-ves').textContent = `≈ Bs. ${fmtNum(ves)} (tasa BCV hoy)`;
    $('lp-pack-save').textContent = `Ahorras $${fmtNum(p.save)} (-${p.pct}%)`;
    $('lp-pack-note').textContent = `${p.credits} regalos listos`;
  }

  document.querySelectorAll('[data-pack]').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderPack(Number(btn.dataset.pack));
      sfx()?.tap?.();
    });
  });
  renderPack(50);

  // ---- Live Data from Lati2 API (BCV + Top 3 Ranking) ----
  async function loadLivePulse() {
    try {
      const [healthRes, rankRes] = await Promise.all([
        fetch('/api/health').then((r) => r.json()).catch(() => null),
        fetch('/api/ranking?limit=3').then((r) => r.json()).catch(() => null),
      ]);

      if (healthRes?.bcvRate) {
        bcvRate = Number(healthRes.bcvRate);
        const statBcv = $('lp-stat-bcv');
        if (statBcv) statBcv.textContent = `Bs.${Math.round(bcvRate)}`;
        renderPack(activePack);
      }

      const listEl = $('lp-rank-list');
      const items = rankRes?.items || rankRes?.ranking || [];
      const inMainApp = Boolean(document.getElementById('view-heart'));
      if (listEl && items.length) {
        listEl.innerHTML = '';
        items.slice(0, 3).forEach((u, idx) => {
          const row = document.createElement('a');
          row.className = 'lp-rank-row';
          row.href = `/u/${encodeURIComponent(u.alias)}?regalar=1`;
          if (inMainApp) {
            row.dataset.visitHeart = u.alias;
            row.addEventListener('click', (ev) => {
              ev.preventDefault();
            });
          }

          const pos = document.createElement('span');
          pos.className = 'lp-rank-pos';
          pos.textContent = String(idx + 1);

          const img = document.createElement('img');
          img.className = 'lp-rank-avatar';
          img.src = u.avatarUrl || '/assets/brand/app-icon.jpg';
          img.alt = u.displayName || u.alias;
          img.loading = 'lazy';

          const info = document.createElement('div');
          info.className = 'lp-rank-info';
          const name = document.createElement('strong');
          name.textContent = u.displayName || `@${u.alias}`;
          const meta = document.createElement('span');
          meta.textContent = `@${u.alias}${u.city ? ` · ${u.city}` : ''}`;
          info.append(name, meta);

          const gifts = document.createElement('span');
          gifts.className = 'lp-rank-gifts';
          gifts.textContent = `❤️ ${u.giftsReceived ?? 0}`;

          row.append(pos, img, info, gifts);
          listEl.append(row);
        });
      }
    } catch { /* fallback quietly */ }
  }
  loadLivePulse();

  // ---- Embedded Landing CTAs (Join, Explore Top Latidos) ----
  const openJoinModal = () => {
    sfx()?.tap?.();
    installDialog?.close();
    const authBtn = document.getElementById('btn-header-auth');
    if (authBtn) {
      authBtn.click();
    } else {
      window.location.href = '/';
    }
  };
  $('lp-btn-join')?.addEventListener('click', openJoinModal);
  $('lp-dlg-join')?.addEventListener('click', openJoinModal);
  $('lp-btn-open-feed')?.addEventListener('click', () => {
    sfx()?.tap?.();
    const dockFeed = document.getElementById('dock-feed');
    if (dockFeed) dockFeed.click();
    else window.location.href = '/';
  });
  $('lp-btn-explore-top')?.addEventListener('click', () => {
    sfx()?.tap?.();
    const dockRank = document.getElementById('dock-ranking');
    if (dockRank) dockRank.click();
    else window.location.href = '/';
  });

  // ---- PWA Install Flow + Native <dialog> Guide ----
  if ('serviceWorker' in navigator && !document.getElementById('view-heart')) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
  });

  installBtn?.addEventListener('click', async () => {
    sfx()?.tap?.();
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        toast('¡Instalando Lati2 en tu pantalla de inicio!');
      }
      deferredPrompt = null;
      return;
    }
    if (installDialog && typeof installDialog.showModal === 'function') {
      installDialog.showModal();
    } else {
      toast('En iPhone: Compartir (↑) → Agregar a inicio. En Android: Menú (⋮) → Instalar app.');
    }
  });

  dialogClose?.addEventListener('click', () => installDialog?.close());
  installDialog?.addEventListener('click', (e) => {
    if (e.target === installDialog) installDialog.close();
  });

  // ---- Copy Link & Viral WhatsApp Share ----
  const shareUrl = `${window.location.origin}/descargar`;
  const waBtn = $('lp-btn-wa');
  if (waBtn) {
    const waText = `💘 ¿Conoces Lati2? Llena tu corazón líquido con 200 regalos y conquista el Top Latidos sin fronteras. ¡Tu 1er regalo es gratis! Descárgala aquí: ${shareUrl}`;
    waBtn.href = `https://wa.me/?text=${encodeURIComponent(waText)}`;
  }

  $('lp-btn-copy')?.addEventListener('click', async () => {
    sfx()?.tap?.();
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast('¡Link copiado! Comparte tu corazón con todos.');
    } catch {
      toast(shareUrl);
    }
  });

  // ---- Real-Time Live Sync & Automatic App Update Listener ----
  window.addEventListener('lati2:live-refresh', () => { loadLivePulse(); });

  if (!document.getElementById('view-heart') && typeof EventSource !== 'undefined') {
    let knownBuildId = null;
    let reloadingForUpdate = false;
    async function applyLiveAppUpdate() {
      if (reloadingForUpdate) return;
      reloadingForUpdate = true;
      toast('✨ Nueva actualización de Lati2 disponible — actualizando en vivo...');
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        const reg = await navigator.serviceWorker?.getRegistration();
        if (reg) await reg.update();
      } catch { /* ok */ }
      setTimeout(() => window.location.reload(), 1100);
    }

    const es = new EventSource('/api/live/stream');
    es.addEventListener('hello', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (!knownBuildId) {
          knownBuildId = data.buildId;
        } else if (data.buildId && data.buildId !== knownBuildId) {
          applyLiveAppUpdate();
        }
      } catch { /* ok */ }
    });
    es.addEventListener('gift_sent', () => { loadLivePulse(); });
    es.addEventListener('profile_updated', () => { loadLivePulse(); });
  }

  // ---- Scroll Reveal Fallback (only when CSS Scroll-Driven Animations are unsupported) ----
  if (
    !CSS.supports('(animation-timeline: view()) and (animation-range: entry)') &&
    !reducedMotion &&
    'IntersectionObserver' in window
  ) {
    const els = document.querySelectorAll('.lp-reveal');
    els.forEach((el) => el.classList.add('is-fallback-hidden'));
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.remove('is-fallback-hidden');
            entry.target.classList.add('is-fallback-visible');
            obs.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => obs.observe(el));
  }
})();
