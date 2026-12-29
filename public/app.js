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
(() => {
  'use strict';

  const ICONS = window.LATI2_ICONS || { ui: () => '', gift: () => '' };

  const state = {
    brand: { name: 'Lati2', heartGoal: 200, giftPriceUsd: 1.0, maxGalleryPhotos: 4, maxCapacityUsers: 100000 },
    packages: [],
    settings: null,
    bcvInfo: { rate: 948.9664, source: 'BCV Oficial', updatedAt: '' },
    stats: null,
    gifts: [],
    me: null,
    featured: null,
    inventory: [],
    inventoryTotal: 0,
    pendingInventory: [],
    pendingInventoryTotal: 0,
    unreadNotifications: 0,
    photoMeta: {},
    activePhoto: null,
    spotlightUsers: [],
    rankingTab: 'ranked',
    rankingPage: 1,
    rankingQuery: '',
    storeCategory: 'Todos',
    storePriceRange: 'all',
    storeSearch: '',
    storeSortAsc: true,
    storeTab: 'gifts',
    checkoutMode: 'gift',
    checkoutDeliveryMode: 'send_other',
    checkoutGift: null,
    checkoutPackage: null,
    checkoutCustomUsd: null,
    chkPickerRange: 'all',
    chkPickerSearch: '',
    checkoutMethod: 'pago_movil',
    followersDialogAlias: '',
    followersItems: [],
    feedFilter: 'all',
    feedQuery: '',
    feedPage: 1,
    feedItems: [],
    feedStories: [],
    feedTotal: 0,
    feedHasMore: false,
    feedLoading: false,
    galleryTab: 'all',
    activeView: 'heart',
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function hydrateIcons(root = document) {
    $$('[data-ico]', root).forEach((el) => {
      el.innerHTML = ICONS.ui(el.dataset.ico);
    });
  }

  function formatBs(value) {
    return Number(value || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatUsd(value) {
    return Number(value || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function getGiftBySlug(slug) {
    if (!slug) return null;
    if (typeof slug === 'object') return slug;
    return (state.gifts || []).find((g) => g.slug === slug) || null;
  }

  const TEXT_GIFT_SLUGS = new Set([
    'carta-lacrada',
    'poema-secreto',
    'galleta-fortuna',
    'carta-botella',
    'nota-musical',
    'serenata-nocturna',
    'destello-dulce',
    'estrella-fugaz',
    'corazon-azucar',
    'flecha-cupido',
    'disco-vinilo',
    'reloj-arena',
  ]);

  function renderGiftMedallion(giftOrSlug, size = 'md') {
    const g = getGiftBySlug(giftOrSlug);
    const slug = g?.slug || (typeof giftOrSlug === 'string' ? giftOrSlug : 'rosa-eterna');
    const accent = g?.accent || '#E11D48';
    const isVip = Number(g?.price_usd || 0) >= 3.75;
    const sizeCls = size === 'sm' ? 'is-sm' : size === 'xs' ? 'is-xs' : 'is-md';
    const logoSvg = ICONS?.giftLogo ? ICONS.giftLogo(g || slug) : escapeHtml(g?.emoji || '🎁');
    return `<span class="bgift-medallion is-svg-logo ${sizeCls} ${isVip ? 'is-vip-glow' : ''}" style="--g-accent:${escapeHtml(accent)};" aria-hidden="true">${logoSvg}</span>`;
  }

  async function requestAiGiftMessage({ gift, tone = 'auto', recipientName = '', previousMessage = '' } = {}) {
    const res = await api('/api/gifts/ai-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        giftSlug: gift?.slug || '',
        giftName: gift?.name || '',
        tone,
        recipientName,
        previousMessage,
      }),
    });
    return res;
  }

  function initModernWebProgressiveEnhancements() {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      for (const dialog of $$('dialog[closedby="any"]')) {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
        dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
      }
    }

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirty = new WeakMap();
    const syncAria = (el) => {
      if (!el?.matches?.('input, select, textarea')) return;
      let isInvalid = false;
      if (supportsUserInvalid) isInvalid = el.matches(':user-invalid');
      else if (dirty.get(el)?.touched) {
        isInvalid = !el.validity.valid;
        el.classList.toggle('user-invalid-fallback', isInvalid);
        el.classList.toggle('user-valid-fallback', !isInvalid);
      }
      el.setAttribute('aria-invalid', isInvalid ? 'true' : 'false');
      linkError(el, isInvalid);
    };

    $$('input, select, textarea').forEach((el) => el.setAttribute('aria-invalid', 'false'));
    document.addEventListener('blur', (e) => {
      if (e.target?.matches?.('input, select, textarea')) { dirty.set(e.target, { touched: true }); syncAria(e.target); }
    }, true);
    document.addEventListener('input', (e) => { if (e.target?.hasAttribute?.('aria-invalid')) syncAria(e.target); });
    document.addEventListener('invalid', (e) => { dirty.set(e.target, { touched: true }); syncAria(e.target); }, true);
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const host = $('#toast-host');
    const el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = msg;
    host.append(el);
    setTimeout(() => el.remove(), 3600);
  }

  const SESSION_TOKEN_KEY = 'lati2_session_token';

  function getSavedSessionToken() {
    try { return localStorage.getItem(SESSION_TOKEN_KEY) || ''; } catch { return ''; }
  }
  function saveSessionToken(token) {
    if (!token) return;
    try { localStorage.setItem(SESSION_TOKEN_KEY, String(token)); } catch { /* ok */ }
  }
  function clearSessionToken() {
    try { localStorage.removeItem(SESSION_TOKEN_KEY); } catch { /* ok */ }
  }

  async function api(url, options = {}) {
    const token = getSavedSessionToken();
    const headers = new Headers(options.headers || {});
    if (token && !headers.has('X-Session-Token')) {
      headers.set('X-Session-Token', token);
    }
    const method = String(options.method || 'GET').toUpperCase();
    const maxAttempts = method === 'GET' ? 2 : 1;
    let lastErr = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      const timeoutMs = Number(options.timeoutMs || 10000);
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          credentials: 'same-origin',
          cache: method === 'GET' ? 'no-store' : undefined,
          ...options,
          headers,
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const httpErr = new Error(data.error || `Error ${res.status}`);
          httpErr.status = res.status;
          throw httpErr;
        }
        return data;
      } catch (err) {
        lastErr = err;
        const isAbort = err?.name === 'AbortError';
        const isNetwork = err instanceof TypeError || isAbort;
        if (attempt < maxAttempts && isNetwork) {
          await new Promise((r) => setTimeout(r, 350));
          continue;
        }
        const finalErr = new Error(
          isAbort ? 'Conexión lenta. Toca de nuevo para reintentar.' : err.message || 'Error de conexión.'
        );
        if (err && typeof err.status === 'number') finalErr.status = err.status;
        throw finalErr;
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastErr || new Error('Error de conexión.');
  }

  async function copyText(text, label = 'Copiado') {
    try { await navigator.clipboard.writeText(text); showToast(`${label}: ${text}`); }
    catch { showToast(text); }
  }

  function getProfileShareUrl(alias) {
    return `${window.location.origin}/u/${encodeURIComponent(alias)}`;
  }

  function isReelMediaUrl(url, meta) {
    if (meta?.mediaType === 'reel' || meta?.mediaType === 'video_horizontal') return true;
    return /\.(mp4|webm|mov|m4v|3gp|ogv)(\?|$)/i.test(String(url || ''));
  }

  function getFilterCssClass(filterName) {
    const allowed = new Set(['normal', 'clarendon', 'juno', 'lark', 'warm', 'vivid', 'vintage', 'noir']);
    const clean = String(filterName || 'normal').toLowerCase();
    return `ig-fx-${allowed.has(clean) ? clean : 'normal'}`;
  }

  function openDialog(id) {
    const dlg = document.getElementById(id);
    if (dlg && !dlg.open) dlg.showModal();
  }

  function closeDialog(id) {
    const dlg = document.getElementById(id);
    if (dlg && dlg.open) { dlg.close(); dlg.returnValue = ''; }
  }

  function clearSensitiveCardInputs() {
    ['#cc-name', '#cc-number', '#cc-exp', '#cc-csc'].forEach((s) => {
      const el = $(s);
      if (el) el.value = '';
    });
  }

  // ---- REAL-TIME CORNER BADGE + PWA APP ICON BADGE + PHONE PUSH NOTIFICATIONS ----
  function updateNotificationBadge(count) {
    const safeCount = Math.max(0, Number(count || 0));
    state.unreadNotifications = safeCount;
    const badge = $('#header-notif-badge');
    if (badge) {
      badge.hidden = safeCount <= 0;
      badge.textContent = safeCount > 99 ? '99+' : String(safeCount);
    }
    try {
      if (typeof navigator.setAppBadge === 'function') {
        if (safeCount > 0) navigator.setAppBadge(safeCount).catch(() => {});
        else navigator.clearAppBadge?.().catch(() => {});
      }
    } catch { /* ignore */ }
  }

  async function fireDeviceNotification(title, body) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const opts = {
      body: body || '',
      icon: '/assets/brand/app-icon.jpg',
      badge: '/assets/brand/app-icon.jpg',
      vibrate: [80, 40, 80],
      tag: 'lati2-alert',
      renotify: true,
    };
    try {
      const reg = await navigator.serviceWorker?.ready;
      if (reg?.showNotification) {
        await reg.showNotification(title, opts);
        return;
      }
    } catch { /* fallback */ }
    try { new Notification(title, opts); } catch { /* ok */ }
  }

  function syncPushCardStatus() {
    const btn = $('#btn-enable-push-notifs');
    const hint = $('#notif-push-hint');
    if (!btn || !hint) return;
    if (typeof Notification === 'undefined') {
      btn.textContent = 'Instalar app';
      btn.disabled = true;
      hint.textContent = 'Instala Lati2 en tu inicio para recibir notificaciones en tu celular.';
      return;
    }
    if (Notification.permission === 'granted') {
      btn.textContent = 'Activas ✓';
      btn.disabled = true;
      hint.textContent = 'Recibirás alertas en tu celular e ícono cuando te sigan, comenten o regalen.';
    } else if (Notification.permission === 'denied') {
      btn.textContent = 'Bloqueadas';
      btn.disabled = true;
      hint.textContent = 'Actívalas en los permisos de notificaciones de tu navegador o iPhone.';
    } else {
      btn.textContent = 'Activar';
      btn.disabled = false;
      hint.textContent = 'Recibe avisos al instante cuando alguien te siga, comente o envíe un regalo.';
    }
  }

  function setActiveView(viewName, { forceHeart = false } = {}) {
    const resolved =
      viewName === 'heart' && !forceHeart && !state.me && !state.viewingExplicitProfile
        ? 'landing'
        : viewName;
    state.activeView = resolved;
    $$('.view-section').forEach((sec) => {
      const active = sec.id === `view-${resolved}`;
      sec.hidden = !active;
      sec.classList.toggle('is-active', active);
    });
    $$('[data-view]').forEach((btn) => {
      const isDockMatch =
        btn.dataset.view === resolved || (resolved === 'landing' && btn.dataset.view === 'heart');
      btn.classList.toggle('is-active', isDockMatch);
    });
    const dmHeaderBtn = $('#btn-open-dm');
    if (dmHeaderBtn) {
      dmHeaderBtn.classList.toggle('is-active', resolved === 'chat');
      dmHeaderBtn.setAttribute('aria-current', resolved === 'chat' ? 'page' : 'false');
    }
    const now = Date.now();
    if (resolved === 'feed') {
      const isStale = !state.feedItems.length || now - (state.feedLastFetchedAt || 0) > 25000;
      if (isStale) loadFeed(true);
    }
    if (resolved === 'ranking') {
      const isStale = !state.rankingLoadedOnce || now - (state.rankingLastFetchedAt || 0) > 25000;
      if (isStale) loadRanking();
    }
    if (resolved === 'chat') {
      if (typeof window.__lati2RefreshDm === 'function') window.__lati2RefreshDm();
    } else {
      document.documentElement.classList.remove('dm-thread-open');
      document.body.classList.remove('dm-thread-open');
      if (typeof window.__lati2ResetDmThreadState === 'function') window.__lati2ResetDmThreadState();
    }
    if (resolved === 'store') {
      renderPackagesAndStore();
      if (state.me) refreshInventory().catch(() => {});
    }
    if (resolved === 'profile' && state.me?.isAdmin) loadAdminOverview();
    window.scrollTo(0, 0);
  }

  function updateDmBadge(count) {
    const n = Math.max(0, Number(count || 0));
    state.unreadDmCount = n;
    const badge = $('#header-dm-badge');
    if (badge) {
      badge.textContent = n > 99 ? '99+' : String(n);
      badge.hidden = n <= 0;
    }
  }

  function triggerHeartCelebration() {
    const wrap = $('#heart-interactive');
    const layer = $('#heart-burst-layer');
    if (!wrap || !layer) return;
    wrap.classList.remove('is-celebrating');
    void wrap.offsetWidth;
    wrap.classList.add('is-celebrating');

    for (let i = 0; i < 12; i++) {
      const dot = document.createElement('span');
      dot.className = 'burst-dot';
      dot.style.background = i % 2 === 0 ? '#FFFFFF' : '#FDE68A';
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
      const dist = 60 + Math.random() * 55;
      dot.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      dot.style.setProperty('--dy', `${Math.sin(angle) * dist - 14}px`);
      layer.append(dot);
      setTimeout(() => dot.remove(), 950);
    }
  }

  async function fetchPhotoMetaForFeatured() {
    const p = state.featured;
    if (!p?.alias) return;
    try {
      const res = await api(`/api/profiles/${encodeURIComponent(p.alias)}/photos-meta`);
      state.photoMeta = res.meta || {};
      const isOwnProfile = Boolean(state.me && state.me.alias === p.alias);
      renderGalleryGrid('#owner-gallery-grid', p.gallery || [], isOwnProfile, p.displayName, p.alias);
    } catch { /* ok */ }
  }

  function renderHeartProfile() {
    const p = state.featured;
    if (!p) return;

    const isOwnProfile = Boolean(state.me && state.me.alias === p.alias);
    const goal = state.brand.heartGoal || 200;
    const pct = Math.min(100, (p.giftsReceived / goal) * 100);
    const translateY = Math.round(268 - (pct / 100) * 256);
    const liquidGroup = $('#heart-liquid-group');
    if (liquidGroup) liquidGroup.style.transform = `translateY(${translateY}px)`;

    const backMeBtn = $('#btn-back-to-my-profile');
    if (backMeBtn) backMeBtn.hidden = !(state.me && !isOwnProfile);

    const avatarRing = $('#sp-avatar-ring');
    if (avatarRing) avatarRing.classList.toggle('is-ranked', Boolean(p.isRanked));

    const camBtn = $('#btn-quick-avatar');
    if (camBtn) camBtn.hidden = !isOwnProfile;

    const inlineUploadBtn = $('#btn-gallery-upload-inline');
    if (inlineUploadBtn) {
      inlineUploadBtn.hidden = !isOwnProfile;
    }

    const crown = $('#heart-crown');
    if (p.isRanked) {
      crown.hidden = false;
      $('#heart-rank-label').textContent = `Top #${p.rankPosition}`;
    } else {
      crown.hidden = true;
    }

    const pctRounded = Math.min(100, Math.round(pct));
    $('#heart-gifts-count').textContent = p.giftsReceived.toLocaleString('es-VE');
    $('#heart-meter-fill').style.width = `${pct}%`;
    $('#heart-progressbar').setAttribute('aria-valuenow', String(Math.min(goal, p.giftsReceived)));
    $('#heart-status-caption').textContent = p.isRanked
      ? `Corazón lleno · Top #${p.rankPosition}`
      : `Faltan ${p.remainingToRank} para Top Latidos`;

    const kickerEl = $('#pearl-hero-kicker');
    if (kickerEl) {
      kickerEl.textContent = p.isRanked
        ? `TOP LATIDO #${p.rankPosition} EN VIVO`
        : `CORAZÓN LATI2 · ${pctRounded}%`;
    }
    const floatPctEl = $('#pearl-float-pct-val');
    if (floatPctEl) floatPctEl.textContent = `${pctRounded}%`;
    const floatRankEl = $('#pearl-float-rank-val');
    if (floatRankEl) {
      floatRankEl.textContent = p.isRanked ? `Top #${p.rankPosition}` : `Faltan ${p.remainingToRank}`;
    }

    $('#heart-page-title').textContent = p.displayName;
    $('#owner-alias-text').textContent = `@${p.alias}`;
    $('#owner-city-eyebrow').textContent = p.city || 'Sin fronteras';
    $('#owner-avatar-img').src = p.avatarUrl || '/assets/demo/camila.jpg';
    const bioEl = $('#owner-bio-text');
    if (bioEl) bioEl.textContent = p.bio || '';

    const bioLinksEl = $('#owner-bio-links');
    if (bioLinksEl) {
      const links = Array.isArray(p.bioLinks) ? p.bioLinks.slice(0, 2) : [];
      if (links.length) {
        bioLinksEl.hidden = false;
        bioLinksEl.innerHTML = links
          .map(
            (lk) => `
            <a class="sp-bio-link-pill" href="${escapeHtml(lk.url)}" target="_blank" rel="noopener noreferrer">
              <span aria-hidden="true">🔗</span>
              <span>${escapeHtml(lk.label || lk.url.replace(/^https?:\/\/(www\.)?/i, ''))}</span>
            </a>`
          )
          .join('');
      } else {
        bioLinksEl.hidden = true;
        bioLinksEl.innerHTML = '';
      }
    }

    // Editorial 3-column hairline metrics
    $('#owner-stat-gifts').textContent = p.giftsReceived.toLocaleString('es-VE');
    $('#owner-stat-followers').textContent = p.followersCount.toLocaleString('es-VE');
    $('#owner-stat-rank').textContent = p.isRanked ? `#${p.rankPosition}` : `${p.progressPct}%`;
    $('#metric-gifts-sub').textContent = p.isRanked ? 'Top Latidos' : 'Meta';

    const followBtn = $('#btn-follow-owner');
    const giftBtn = $('#btn-send-gift-hero');
    const giftLbl = $('#btn-send-gift-label');

    if (isOwnProfile) {
      followBtn.textContent = 'Editar perfil';
      followBtn.disabled = false;
      followBtn.classList.remove('is-following', 'is-accent');
      followBtn.dataset.ownAction = 'edit';
      const invTotal = Number(state.inventoryTotal || 0);
      giftLbl.textContent = invTotal > 0 ? `Mi inventario (${invTotal})` : 'Comprar regalos';
      giftBtn.dataset.ownAction = invTotal > 0 ? 'inventory' : 'store';
    } else {
      delete followBtn.dataset.ownAction;
      delete giftBtn.dataset.ownAction;
      followBtn.disabled = false;
      followBtn.textContent = p.isFollowing ? 'Siguiendo' : 'Seguir';
      followBtn.classList.toggle('is-following', Boolean(p.isFollowing));
      followBtn.classList.toggle('is-accent', !p.isFollowing);

      const canSendFreeHere = Boolean(state.me?.verified && state.me?.freeGiftAvailable);
      const hasCredits = Number(state.me?.giftCredits || 0) > 0;
      giftLbl.textContent = canSendFreeHere
        ? 'Regalo gratis'
        : hasCredits
        ? `Regalar (${state.me.giftCredits})`
        : 'Enviar Regalo';
    }

    const dmProfileBtn = $('#btn-dm-profile');
    if (dmProfileBtn) {
      dmProfileBtn.hidden = !(state.me && !isOwnProfile);
      dmProfileBtn.dataset.dmAlias = p.alias;
      dmProfileBtn.dataset.dmName = p.displayName || p.alias;
    }

    const blockProfileBtn = $('#btn-block-profile');
    if (blockProfileBtn) {
      blockProfileBtn.hidden = !(state.me && !isOwnProfile);
      blockProfileBtn.dataset.blockAlias = p.alias;
      blockProfileBtn.dataset.blockName = p.displayName || p.alias;
    }

    $('#store-recipient-label').textContent = `@${p.alias} (${p.displayName})`;

    renderGalleryGrid('#owner-gallery-grid', p.gallery || [], isOwnProfile, p.displayName, p.alias);
    const totalPhotos = (p.gallery || []).length;
    $('#gallery-counter').textContent = `${totalPhotos}`;

    // Bento Card 2: Literal Propuesta 1 "Tienda de Regalos ($1 - $5)" 2x2 Glossy Crystal Cards (+ Owner Quick Actions)
    const smartStrip = $('#sp-smart-strip');
    if (smartStrip) {
      const allGifts = state.gifts || [];
      const pick1 = allGifts.find((g) => Number(g.price_usd) <= 1.05) || allGifts[0];
      const pick2 = allGifts.find((g) => Number(g.price_usd) >= 2.0 && Number(g.price_usd) <= 2.6) || allGifts[Math.floor(allGifts.length / 3)];
      const pick3 = allGifts.find((g) => Number(g.price_usd) >= 3.2 && Number(g.price_usd) <= 3.6) || allGifts[Math.floor((allGifts.length * 2) / 3)];
      const pick4 = [...allGifts].reverse().find((g) => Number(g.price_usd) >= 4.5) || allGifts[allGifts.length - 1];
      const picks = [pick1, pick2, pick3, pick4].filter((g, idx, arr) => g && arr.findIndex((x) => x.slug === g.slug) === idx);
      const invReady = Number(state.inventoryTotal || 0);

      const crystalSvgs = [
        // 0: 3D Rose-Quartz Crystal Heart
        `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="pgHeartShell" cx="34%" cy="26%" r="74%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="40%" stop-color="#FBCFE8"/>
              <stop offset="78%" stop-color="#E879F9"/>
              <stop offset="100%" stop-color="#A855F7"/>
            </radialGradient>
          </defs>
          <path d="M24 41 C22.5 41 6 30 6 17.5 C6 10.6 11.4 6 17.4 6 C20.9 6 23 7.8 24 10.2 C25 7.8 27.1 6 30.6 6 C36.6 6 42 10.6 42 17.5 C42 30 25.5 41 24 41 Z" fill="url(#pgHeartShell)" stroke="#FFFFFF" stroke-width="1.6"/>
          <ellipse cx="15.5" cy="14.2" rx="5.2" ry="2.6" transform="rotate(-32 15.5 14.2)" fill="#FFFFFF" opacity="0.82"/>
          <ellipse cx="32.5" cy="15.2" rx="3.4" ry="1.8" transform="rotate(26 32.5 15.2)" fill="#FFFFFF" opacity="0.52"/>
        </svg>`,
        // 1: 3D Lavender Star Jewel
        `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="pgStarG" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FDF4FF"/>
              <stop offset="38%" stop-color="#DDD6FE"/>
              <stop offset="75%" stop-color="#A78BFA"/>
              <stop offset="100%" stop-color="#C084FC"/>
            </linearGradient>
          </defs>
          <path d="M24 5.5 L29.2 16.4 L41.2 18 L32.4 26.4 L34.6 38.4 L24 32.6 L13.4 38.4 L15.6 26.4 L6.8 18 L18.8 16.4 Z" fill="url(#pgStarG)" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M24 9 L27.6 17.5 L24 23.5 L19 17.5 Z" fill="#FFFFFF" opacity="0.65"/>
        </svg>`,
        // 2: 3D Neon Crystal Bouquet
        `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="pgBouqCone" x1="16" y1="22" x2="32" y2="43" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#E0E7FF"/>
              <stop offset="55%" stop-color="#C4B5FD"/>
              <stop offset="100%" stop-color="#818CF8"/>
            </linearGradient>
            <radialGradient id="pgBouqBloom" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="48%" stop-color="#F9A8D4"/>
              <stop offset="100%" stop-color="#D946EF"/>
            </radialGradient>
          </defs>
          <path d="M15 24 L33 24 L24 42 Z" fill="url(#pgBouqCone)" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/>
          <circle cx="17.5" cy="18.5" r="6.5" fill="url(#pgBouqBloom)" stroke="#FFFFFF" stroke-width="1.2"/>
          <circle cx="30.5" cy="18.5" r="6.5" fill="url(#pgBouqBloom)" stroke="#FFFFFF" stroke-width="1.2"/>
          <circle cx="24" cy="14" r="7.5" fill="url(#pgBouqBloom)" stroke="#FFFFFF" stroke-width="1.3"/>
          <ellipse cx="21.5" cy="11.5" rx="2.8" ry="1.4" transform="rotate(-24 21.5 11.5)" fill="#FFFFFF" opacity="0.8"/>
        </svg>`,
        // 3: 3D Rose Blossom Crystal
        `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="pgRoseOuter" cx="36%" cy="28%" r="72%">
              <stop offset="0%" stop-color="#FCE7F3"/>
              <stop offset="48%" stop-color="#F472B6"/>
              <stop offset="100%" stop-color="#C026D3"/>
            </radialGradient>
            <radialGradient id="pgRoseInner" cx="38%" cy="32%" r="65%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="52%" stop-color="#F9A8D4"/>
              <stop offset="100%" stop-color="#EC4899"/>
            </radialGradient>
          </defs>
          <circle cx="24" cy="24" r="16.5" fill="url(#pgRoseOuter)" stroke="#FFFFFF" stroke-width="1.5"/>
          <path d="M14 23 C14 15.5 20 11 26.5 12.5 C32.5 14 35.5 20 33.5 26 C31.5 32 25 35 19.5 32.5 C15 30.5 14 26.5 14 23 Z" fill="url(#pgRoseInner)" opacity="0.86"/>
          <path d="M19.5 22.5 C19.5 18.8 22.8 16.5 26.2 17.5 C29.2 18.5 30.4 21.8 29 24.8 C27.8 27.6 24.2 28.6 21.6 27.2" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity="0.9"/>
          <ellipse cx="18" cy="14.5" rx="4.2" ry="2" transform="rotate(-30 18 14.5)" fill="#FFFFFF" opacity="0.72"/>
        </svg>`,
      ];

      smartStrip.innerHTML = `
        <div class="pearl-mini-store-head">
          <strong>Tienda de Regalos <span class="pearl-store-range">($1 - $5)</span></strong>
        </div>
        <div class="pearl-mini-store-grid">
          ${picks
            .map((g) => {
              const pr = Number(g.price_usd || 0);
              return `
                <button type="button" class="pearl-mini-gift-tile" data-express-gift="${escapeHtml(g.slug)}">
                  <span class="pearl-mini-gift-icon is-compact-logo" aria-hidden="true">${ICONS.giftLogo(g)}</span>
                  <strong class="pearl-mini-gift-name">${escapeHtml(g.name)}</strong>
                  <span class="pearl-mini-gift-price">$${formatUsd(pr)}</span>
                  <span class="pearl-mini-gift-cta">Enviar</span>
                </button>`;
            })
            .join('')}
        </div>
        ${
          isOwnProfile
            ? `<div class="pearl-owner-quick-row">
                <button type="button" class="pearl-owner-pill-btn is-dark" data-smart-action="qr">✨ Tarjeta QR</button>
                <button type="button" class="pearl-owner-pill-btn" data-smart-action="${invReady > 0 ? 'inventory' : 'self-boost'}">
                  ${invReady > 0 ? `🎁 Inventario (${invReady})` : '🔥 Impulsar'}
                </button>
              </div>`
            : ''
        }`;
    }

    // Strict Owner-Only Privacy for Gift Senders
    const giftsContainer = $('#owner-recent-gifts-container');
    const privacyBadge = $('#gifts-privacy-badge');
    if (!p.canSeeGiftSenders) {
      privacyBadge.innerHTML = `<span class="svg-ico">${ICONS.ui('lock')}</span><span>Solo dueño</span>`;
      giftsContainer.innerHTML = `
        <div class="private-lock-box">
          <span class="svg-ico" style="color:var(--rose-deep);margin-top:2px;">${ICONS.ui('shield')}</span>
          <div>
            <strong>Remitentes privados</strong>
            Este corazón suma <b>${p.giftsReceived}</b> regalos. Únicamente <b>@${escapeHtml(p.alias)}</b> puede ver quién le envía obsequios.
          </div>
        </div>`;
    } else {
      privacyBadge.innerHTML = `<span class="svg-ico">${ICONS.ui('check')}</span><span>Visible solo para ti</span>`;
      const recent = p.recentGifts || [];
      if (!recent.length) {
        giftsContainer.innerHTML = '<p class="muted-copy">Aún no has recibido obsequios. Comparte tu corazón con todos para recibir el primero.</p>';
      } else {
        giftsContainer.innerHTML = `<ul class="gifts-feed-list">${recent
          .map(
            (g) => `
            <li class="gift-feed-item">
              <div class="gift-feed-svg">${renderGiftMedallion(g.gift_slug, 'sm')}</div>
              <div>
                <strong>${escapeHtml(g.sender_name)}</strong> te envió <strong>${escapeHtml(g.gift_name)}</strong>
                ${g.message ? `<span class="gift-feed-msg">“${escapeHtml(g.message)}”</span>` : ''}
              </div>
            </li>`
          )
          .join('')}</ul>`;
      }
    }
  }

  function getMyGalleryQuota() {
    const q = state.me?.galleryQuota;
    return {
      unlimited: true,
      uploadedThisMonth: Number(q?.uploadedThisMonth || 0),
      monthlyLimit: 999,
      remainingThisMonth: 999,
      monthLabel: q?.monthLabel || 'ilimitado',
      nextResetLabel: '',
    };
  }

  function renderGalleryGrid(selector, gallery, editable, ownerName, ownerAlias) {
    const container = $(selector);
    if (!container) return;
    const isSocialFeed = selector === '#owner-gallery-grid';
    const items = Array.isArray(gallery) ? gallery.filter(Boolean) : [];
    const safeAlias = ownerAlias || state.featured?.alias || state.me?.alias || '';

    const renderMediaEl = (url, idx, meta) => {
      const isReel = isReelMediaUrl(url, meta);
      const fxClass = getFilterCssClass(meta?.filterName);
      const commonAttrs = `data-photo-viewer-src="${escapeHtml(url)}" data-photo-viewer-alias="${escapeHtml(safeAlias)}" data-photo-viewer-name="${escapeHtml(ownerName || '')}"`;
      if (isReel) {
        if (meta?.posterUrl) {
          return `<img src="${escapeHtml(meta.posterUrl)}" alt="Reel ${idx + 1} de ${escapeHtml(ownerName || '')}" class="${fxClass}" loading="lazy" ${commonAttrs}>`;
        }
        return `<video src="${escapeHtml(url)}" muted playsinline preload="metadata" class="${fxClass}" ${commonAttrs}></video>`;
      }
      return `<img src="${escapeHtml(url)}" alt="Post ${idx + 1} de ${escapeHtml(ownerName || '')}" class="${fxClass}" loading="lazy" ${commonAttrs}>`;
    };

    if (isSocialFeed) {
      const indexed = items.map((url, origIdx) => {
        const meta = state.photoMeta?.[url] || { likeCount: 0, commentCount: 0, likedByMe: false };
        return { url, origIdx, meta, isReel: isReelMediaUrl(url, meta) };
      });
      const reelsCount = indexed.filter((x) => x.isReel).length;
      const photosCount = indexed.length - reelsCount;
      const activeTab = state.galleryTab || 'all';

      const allCountEl = $('#gallery-counter');
      const reelsCountEl = $('#gallery-reels-counter');
      const photosCountEl = $('#gallery-photos-counter');
      if (allCountEl) allCountEl.textContent = String(indexed.length);
      if (reelsCountEl) {
        reelsCountEl.textContent = String(reelsCount);
        reelsCountEl.hidden = reelsCount <= 0;
      }
      if (photosCountEl) {
        photosCountEl.textContent = String(photosCount);
        photosCountEl.hidden = photosCount <= 0;
      }
      $$('[data-gallery-tab]').forEach((btn) => {
        const isOn = btn.dataset.galleryTab === activeTab;
        btn.classList.toggle('is-active', isOn);
        btn.setAttribute('aria-selected', String(isOn));
      });

      const filtered =
        activeTab === 'reels'
          ? indexed.filter((x) => x.isReel)
          : activeTab === 'photos'
          ? indexed.filter((x) => !x.isReel)
          : indexed;

      if (!filtered.length && !editable) {
        const emptyMsg =
          activeTab === 'reels'
            ? 'Aún no ha publicado videos ni Reels.'
            : activeTab === 'photos'
            ? 'Aún no ha publicado fotos.'
            : 'Aún no ha publicado fotos ni videos en su perfil.';
        container.innerHTML = `<div class="sp-photo-empty">${emptyMsg}</div>`;
        return;
      }

      let html = filtered
        .map(({ url, origIdx, meta, isReel }) => {
          const likesNum = Number(meta.likeCount ?? meta.likesCount ?? 0);
          const commentsNum = Number(meta.commentCount ?? meta.commentsCount ?? 0);
          const tileAttrs = `data-photo-viewer-src="${escapeHtml(url)}" data-photo-viewer-alias="${escapeHtml(safeAlias)}" data-photo-viewer-name="${escapeHtml(ownerName || '')}"`;
          return `
            <div class="sp-photo-tile${isReel ? ' is-reel-tile' : ''}" ${tileAttrs} role="button" tabindex="0" aria-label="Ver publicación ${origIdx + 1}, dar like y comentar">
              ${renderMediaEl(url, origIdx, meta)}
              ${isReel ? '<span class="sp-reel-badge" aria-label="Video">▶</span>' : ''}
              <div class="sp-photo-overlay">
                <span class="${meta.likedByMe ? 'is-liked-ico' : ''}"><span class="svg-ico">${ICONS.ui(meta.likedByMe ? 'heartSolid' : 'heart')}</span>${likesNum}</span>
                <span><span class="svg-ico">${ICONS.ui('comment')}</span>${commentsNum}</span>
              </div>
              ${editable ? `<button type="button" class="gallery-del-btn" data-del-gallery-idx="${origIdx}" aria-label="Eliminar publicación">×</button>` : ''}
            </div>`;
        })
        .join('');

      if (editable) {
        const isOnlyAdd = filtered.length === 0;
        const addMode = activeTab === 'reels' ? 'reel' : 'photo';
        const addLabel =
          activeTab === 'reels'
            ? 'Publicar video o Reel'
            : activeTab === 'photos'
            ? 'Publicar foto'
            : 'Publicar foto o video';
        html += `
          <div class="sp-photo-tile${isOnlyAdd ? ' is-only-add' : ''}">
            <button type="button" class="sp-photo-add-btn" data-add-gallery="1" data-add-gallery-mode="${addMode}">
              <span class="svg-ico">${ICONS.ui('plus')}</span>
              <span>${addLabel}</span>
            </button>
          </div>`;
      }
      container.innerHTML = html;
      return;
    }

    // Compact manage grid inside Mi Cuenta (unlimited Photos & Videos)
    const quotaSub = $('#acct-gallery-quota-sub');
    if (quotaSub && editable) {
      quotaSub.textContent = `${items.length} ${items.length === 1 ? 'publicación' : 'publicaciones'} · Sube fotos y videos (9:16 o 1920×1080) ilimitados`;
    }

    let html = items
      .map((url, i) => {
        const meta = state.photoMeta?.[url] || {};
        const isReel = isReelMediaUrl(url, meta);
        const tileAttrs = `data-photo-viewer-src="${escapeHtml(url)}" data-photo-viewer-alias="${escapeHtml(safeAlias)}" data-photo-viewer-name="${escapeHtml(ownerName || '')}"`;
        return `
        <div class="gallery-slot" ${tileAttrs} role="button" tabindex="0">
          ${renderMediaEl(url, i, meta)}
          ${isReel ? '<span class="sp-reel-badge">▶</span>' : ''}
          ${editable ? `<button type="button" class="gallery-del-btn" data-del-gallery-idx="${i}" aria-label="Eliminar publicación">×</button>` : ''}
        </div>`;
      })
      .join('');

    if (editable) {
      html += `<div class="gallery-slot"><button type="button" class="gallery-add-slot" data-add-gallery="1"><span style="font-size:20px;">+</span><span>Foto / Video</span></button></div>`;
    }
    container.innerHTML = html;
  }

  function applyLightboxMediaDisplay(photoUrl, meta) {
    const stageEl = $('#pv-media-stage');
    const imgEl = $('#lightbox-img');
    const vidEl = $('#lightbox-video');
    const metaBox = $('#pv-post-meta');
    const locEl = $('#pv-post-location');
    const capEl = $('#pv-post-caption');
    const editBtn = $('#btn-pv-edit-caption');
    const editForm = $('#pv-caption-edit-form');
    const isVideo = isReelMediaUrl(photoUrl, meta);
    const isHorizontalVid = isVideo && (meta?.mediaType === 'video_horizontal' || (Number(meta?.width || 0) > Number(meta?.height || 0)));
    const fxClass = getFilterCssClass(meta?.filterName);

    if (stageEl) {
      stageEl.classList.toggle('is-video-horizontal', Boolean(isHorizontalVid));
      stageEl.classList.toggle('is-video-vertical', Boolean(isVideo && !isHorizontalVid));
    }

    if (imgEl && vidEl) {
      imgEl.className = fxClass;
      vidEl.className = fxClass;
      if (isVideo) {
        imgEl.hidden = true;
        imgEl.removeAttribute('src');
        vidEl.hidden = false;
        if (meta?.posterUrl) vidEl.poster = meta.posterUrl;
        else vidEl.removeAttribute('poster');
        if (vidEl.getAttribute('src') !== photoUrl) {
          vidEl.src = photoUrl;
        }
        vidEl.onloadedmetadata = () => {
          if (stageEl && vidEl.videoWidth && vidEl.videoHeight) {
            const horiz = vidEl.videoWidth > vidEl.videoHeight;
            stageEl.classList.toggle('is-video-horizontal', horiz);
            stageEl.classList.toggle('is-video-vertical', !horiz);
          }
        };
        vidEl.play().catch(() => {});
      } else {
        try { vidEl.pause(); } catch { /* ok */ }
        vidEl.hidden = true;
        vidEl.removeAttribute('src');
        imgEl.hidden = false;
        imgEl.src = photoUrl;
      }
    }

    const isOwner = Boolean(
      state.me?.alias &&
        state.activePhoto?.ownerAlias &&
        String(state.me.alias).toLowerCase() === String(state.activePhoto.ownerAlias).toLowerCase()
    );
    const loc = String(meta?.location || '').trim();
    const cap = String(meta?.caption || '').trim();

    if (editForm) editForm.hidden = true;
    if (editBtn) {
      editBtn.hidden = !isOwner;
      editBtn.textContent = cap ? '✏️ Editar descripción' : '+ Agregar descripción';
    }
    if (metaBox) metaBox.hidden = !loc && !cap && !isOwner;
    if (locEl) {
      locEl.hidden = !loc;
      locEl.textContent = loc ? `📍 ${loc}` : '';
    }
    if (capEl) {
      capEl.hidden = !cap;
      capEl.textContent = cap;
    }
  }

  // ---- INTERACTIVE POST & REEL LIGHTBOX (ENLARGE + LIKE ❤️ + COMMENTS 💬 + SWIPE ↕/↔) ----
  const pvNav = {
    ownerAlias: '',
    ownerName: '',
    avatarSrc: '',
    photos: [],
    reels: [],
    mode: 'photos', // 'photos' | 'reels'
    index: 0,
    fetchSeq: 0,
    wheelLockUntil: 0,
    listenersBound: false,
  };

  function collectLocalGalleryForAlias(alias) {
    const clean = String(alias || '').trim().toLowerCase();
    const seen = new Set();
    const urls = [];
    const addUrl = (u) => {
      const s = typeof u === 'string' ? u.trim() : String(u?.url || '').trim();
      if (s && !seen.has(s)) {
        seen.add(s);
        urls.push(s);
      }
    };
    if (state.featured && String(state.featured.alias || '').toLowerCase() === clean) {
      (state.featured.gallery || []).forEach(addUrl);
    }
    if (state.me && String(state.me.alias || '').toLowerCase() === clean) {
      (state.me.gallery || []).forEach(addUrl);
    }
    const feedMatch = (state.feedItems || []).find(
      (x) => String(x.alias || '').toLowerCase() === clean
    );
    if (feedMatch) {
      (feedMatch.gallery || []).forEach(addUrl);
      (feedMatch.photos || []).forEach(addUrl);
    }
    return urls;
  }

  function renderPvNavBar() {
    const pCountEl = $('#pv-photos-count');
    const rCountEl = $('#pv-reels-count');
    const idxEl = $('#pv-index-pill');
    const stageNav = $('#pv-stage-nav');
    const list = pvNav.mode === 'reels' ? pvNav.reels : pvNav.photos;

    if (pCountEl) pCountEl.textContent = String(pvNav.photos.length);
    if (rCountEl) rCountEl.textContent = String(pvNav.reels.length);
    if (idxEl) {
      idxEl.textContent = list.length ? `${pvNav.index + 1} / ${list.length}` : '0 / 0';
    }
    if (stageNav) {
      stageNav.hidden = list.length < 2;
    }
    $$('[data-pv-mode]').forEach((btn) => {
      const active = btn.dataset.pvMode === pvNav.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function syncPvNavLists(rawUrls, currentUrl, { keepCurrent = true } = {}) {
    const seen = new Set();
    const all = [];
    const pushClean = (u) => {
      const s = typeof u === 'string' ? u.trim() : String(u?.url || '').trim();
      if (s && !seen.has(s)) {
        seen.add(s);
        all.push(s);
      }
    };
    (rawUrls || []).forEach(pushClean);
    if (currentUrl) pushClean(currentUrl);

    pvNav.photos = all.filter((u) => !isReelMediaUrl(u, state.photoMeta?.[u]));
    pvNav.reels = all.filter((u) => isReelMediaUrl(u, state.photoMeta?.[u]));

    if (keepCurrent && currentUrl) {
      const curIsReel = isReelMediaUrl(currentUrl, state.photoMeta?.[currentUrl]);
      pvNav.mode = curIsReel ? 'reels' : 'photos';
      const list = curIsReel ? pvNav.reels : pvNav.photos;
      const found = list.indexOf(currentUrl);
      pvNav.index = found >= 0 ? found : 0;
    }
    renderPvNavBar();
  }

  function triggerPvStageTransition(animClass) {
    const stage = $('#pv-media-stage');
    if (!stage) return;
    stage.classList.remove('pv-anim-up', 'pv-anim-down', 'pv-anim-side', 'pv-anim-nudge');
    void stage.offsetWidth;
    stage.classList.add(animClass);
    setTimeout(() => stage.classList.remove(animClass), 260);
  }

  function showPvActiveItem(animClass = '') {
    const list = pvNav.mode === 'reels' ? pvNav.reels : pvNav.photos;
    const url = list[pvNav.index];
    if (!url) return;
    state.activePhoto = {
      ownerAlias: pvNav.ownerAlias,
      photoUrl: url,
      ownerName: pvNav.ownerName,
    };
    if (animClass) triggerPvStageTransition(animClass);
    applyLightboxMediaDisplay(url, state.photoMeta?.[url] || {});
    $('#pv-comment-input').value = '';
    $('#pv-comments-list').innerHTML = '<p class="muted-copy">Cargando comentarios...</p>';
    renderPvNavBar();
    refreshActivePhotoSocial();
  }

  function stepPhotoViewer(delta) {
    const list = pvNav.mode === 'reels' ? pvNav.reels : pvNav.photos;
    if (list.length <= 1) {
      window.Lati2Sound?.tap?.();
      triggerPvStageTransition('pv-anim-nudge');
      showToast(
        pvNav.mode === 'reels'
          ? `@${pvNav.ownerAlias} solo tiene ${list.length || 0} reel`
          : `@${pvNav.ownerAlias} solo tiene ${list.length || 0} foto`
      );
      return;
    }
    pvNav.index = (pvNav.index + delta + list.length) % list.length;
    window.Lati2Sound?.swipe?.();
    if (navigator.vibrate) try { navigator.vibrate(8); } catch { /* ok */ }
    showPvActiveItem(delta > 0 ? 'pv-anim-up' : 'pv-anim-down');
  }

  function switchPhotoViewerMode(targetMode) {
    const nextMode = targetMode === 'reels' ? 'reels' : 'photos';
    if (nextMode === pvNav.mode) return;
    const targetList = nextMode === 'reels' ? pvNav.reels : pvNav.photos;
    if (!targetList.length) {
      window.Lati2Sound?.tap?.();
      triggerPvStageTransition('pv-anim-nudge');
      showToast(
        nextMode === 'reels'
          ? `@${pvNav.ownerAlias} aún no tiene reels publicados`
          : `@${pvNav.ownerAlias} aún no tiene fotos publicadas`
      );
      return;
    }
    pvNav.mode = nextMode;
    pvNav.index = 0;
    window.Lati2Sound?.swipe?.();
    if (navigator.vibrate) try { navigator.vibrate(10); } catch { /* ok */ }
    showPvActiveItem('pv-anim-side');
  }

  function initPhotoViewerGestures() {
    if (pvNav.listenersBound) return;
    pvNav.listenersBound = true;

    const dlg = $('#dialog-lightbox');
    const stage = $('#pv-media-stage');
    if (!dlg || !stage) return;

    // Tab pills (Fotos | Reels) + Floating Prev/Next buttons
    dlg.addEventListener('click', (e) => {
      const modeBtn = e.target.closest('[data-pv-mode]');
      if (modeBtn) {
        switchPhotoViewerMode(modeBtn.dataset.pvMode);
        return;
      }
      if (e.target.closest('#btn-pv-prev')) {
        stepPhotoViewer(-1);
        return;
      }
      if (e.target.closest('#btn-pv-next')) {
        stepPhotoViewer(1);
      }
    });

    // Touch swipe on #pv-media-stage: Vertical = prev/next item | Horizontal = Fotos <-> Reels
    let tStartX = 0;
    let tStartY = 0;
    let tAxis = '';
    stage.addEventListener(
      'touchstart',
      (ev) => {
        if (ev.touches.length !== 1) return;
        tStartX = ev.touches[0].clientX;
        tStartY = ev.touches[0].clientY;
        tAxis = '';
      },
      { passive: true }
    );
    stage.addEventListener(
      'touchmove',
      (ev) => {
        if (ev.touches.length !== 1) return;
        const dx = ev.touches[0].clientX - tStartX;
        const dy = ev.touches[0].clientY - tStartY;
        if (!tAxis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
          tAxis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
        }
        if (tAxis) {
          ev.preventDefault();
        }
      },
      { passive: false }
    );
    stage.addEventListener(
      'touchend',
      (ev) => {
        const end = ev.changedTouches?.[0];
        if (!end) return;
        const dx = end.clientX - tStartX;
        const dy = end.clientY - tStartY;
        if (tAxis === 'y' && Math.abs(dy) >= 36) {
          // Swipe UP (dy < 0) => next photo; Swipe DOWN (dy > 0) => previous photo
          stepPhotoViewer(dy < 0 ? 1 : -1);
        } else if (tAxis === 'x' && Math.abs(dx) >= 42) {
          // Swipe LEFT or RIGHT => toggle between Fotos and Reels
          switchPhotoViewerMode(pvNav.mode === 'photos' ? 'reels' : 'photos');
        }
        tAxis = '';
      },
      { passive: true }
    );

    // Desktop Mouse Wheel / Trackpad Scroll on #pv-media-stage
    stage.addEventListener(
      'wheel',
      (ev) => {
        const absX = Math.abs(ev.deltaX);
        const absY = Math.abs(ev.deltaY);
        if (absX < 14 && absY < 14) return;
        ev.preventDefault();
        const now = Date.now();
        if (now < pvNav.wheelLockUntil) return;
        pvNav.wheelLockUntil = now + 340;
        if (absX > absY && absX >= 18) {
          switchPhotoViewerMode(pvNav.mode === 'photos' ? 'reels' : 'photos');
        } else if (absY >= 16) {
          stepPhotoViewer(ev.deltaY > 0 ? 1 : -1);
        }
      },
      { passive: false }
    );

    // Keyboard navigation when lightbox is open (outside text inputs)
    document.addEventListener('keydown', (ev) => {
      if (!dlg.open) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        stepPhotoViewer(1);
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        stepPhotoViewer(-1);
      } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
        ev.preventDefault();
        switchPhotoViewerMode(pvNav.mode === 'photos' ? 'reels' : 'photos');
      }
    });
  }

  async function openPhotoViewer(ownerAlias, photoUrl, ownerName) {
    if (!ownerAlias || !photoUrl) return;
    initPhotoViewerGestures();
    state.activePhoto = { ownerAlias, photoUrl, ownerName: ownerName || `@${ownerAlias}` };

    const feedMatch = (state.feedItems || []).find(
      (x) => String(x.alias || '').toLowerCase() === String(ownerAlias).toLowerCase()
    );
    const avatarSrc =
      state.featured?.alias === ownerAlias
        ? state.featured.avatarUrl
        : state.me?.alias === ownerAlias
        ? state.me.avatarUrl
        : feedMatch?.avatarUrl || '/assets/demo/camila.jpg';

    pvNav.ownerAlias = ownerAlias;
    pvNav.ownerName = state.activePhoto.ownerName;
    pvNav.avatarSrc = avatarSrc;

    // Instant local gallery populate so vertical/horizontal scroll works at 0ms
    const localUrls = collectLocalGalleryForAlias(ownerAlias);
    syncPvNavLists(localUrls, photoUrl, { keepCurrent: true });

    $('#pv-owner-avatar').src = avatarSrc || '/assets/demo/camila.jpg';
    $('#lightbox-caption').textContent = state.activePhoto.ownerName;
    $('#pv-owner-alias').textContent = `@${ownerAlias}`;
    applyLightboxMediaDisplay(photoUrl, state.photoMeta?.[photoUrl] || {});
    $('#pv-comment-input').value = '';
    $('#pv-comments-list').innerHTML = '<p class="muted-copy">Cargando comentarios...</p>';

    openDialog('dialog-lightbox');

    // Background hydrate full profile gallery (so Feed 2-photo cards expand to ALL photos + reels!)
    const seq = ++pvNav.fetchSeq;
    api(`/api/profiles/${encodeURIComponent(ownerAlias)}`)
      .then((res) => {
        if (seq !== pvNav.fetchSeq) return;
        const prof = res?.profile;
        if (!prof) return;
        if (prof.avatarUrl) {
          pvNav.avatarSrc = prof.avatarUrl;
          $('#pv-owner-avatar').src = prof.avatarUrl;
        }
        if (prof.photoMeta && typeof prof.photoMeta === 'object') {
          state.photoMeta = { ...state.photoMeta, ...prof.photoMeta };
        }
        const curUrl = state.activePhoto?.photoUrl || photoUrl;
        syncPvNavLists(prof.gallery || [], curUrl, { keepCurrent: true });
      })
      .catch(() => {});

    await refreshActivePhotoSocial();
  }

  async function refreshActivePhotoSocial() {
    if (!state.activePhoto) return;
    const { ownerAlias, photoUrl } = state.activePhoto;
    try {
      const res = await api(
        `/api/photos/comments?alias=${encodeURIComponent(ownerAlias)}&photoUrl=${encodeURIComponent(photoUrl)}`
      );
      const likesNum = Number(res.likeCount ?? res.likesCount ?? 0);
      const commentsArr = res.comments || [];
      const mMeta = res.mediaMeta || state.photoMeta?.[photoUrl] || {};
      const likeBtn = $('#pv-like-btn');
      const likeIco = $('#pv-like-ico');
      likeBtn.classList.toggle('is-liked', Boolean(res.likedByMe));
      likeBtn.setAttribute('aria-pressed', String(Boolean(res.likedByMe)));
      if (likeIco) likeIco.innerHTML = ICONS.ui(res.likedByMe ? 'heartSolid' : 'heart');
      $('#pv-like-count').textContent = String(likesNum);
      $('#pv-comment-count').textContent = String(commentsArr.length);

      state.photoMeta[photoUrl] = {
        ...mMeta,
        likeCount: likesNum,
        commentCount: commentsArr.length,
        likedByMe: Boolean(res.likedByMe),
      };
      applyLightboxMediaDisplay(photoUrl, state.photoMeta[photoUrl]);

      const commentForm = $('#pv-comment-form');
      const allowComments = mMeta.allowComments !== false;
      const isOwnPhoto = Boolean(state.me && state.me.alias === ownerAlias);
      if (commentForm) {
        commentForm.hidden = !allowComments && !isOwnPhoto;
      }

      const list = $('#pv-comments-list');
      if (!allowComments && !commentsArr.length) {
        list.innerHTML = '<p class="muted-copy">Los comentarios están desactivados en esta publicación.</p>';
      } else if (!commentsArr.length) {
        list.innerHTML = '<p class="muted-copy">Sé la primera persona en comentar esta publicación.</p>';
      } else {
        list.innerHTML = commentsArr
          .map(
            (c) => `
            <div class="pv-comment-item">
              <img src="${escapeHtml(c.authorAvatar || c.avatarUrl || '/assets/demo/camila.jpg')}" alt="" class="pv-comment-avatar">
              <div class="pv-comment-body">
                <strong>@${escapeHtml(c.authorAlias || c.alias || '')}</strong>${escapeHtml(c.content || c.body || '')}
                <span class="pv-comment-time">${escapeHtml(c.authorName || c.displayName || '')}</span>
              </div>
            </div>`
          )
          .join('');
      }
      if (state.featured?.alias === ownerAlias) {
        const isOwn = Boolean(state.me && state.me.alias === ownerAlias);
        renderGalleryGrid('#owner-gallery-grid', state.featured.gallery || [], isOwn, state.featured.displayName, ownerAlias);
      }
    } catch (err) {
      $('#pv-comments-list').innerHTML = `<p class="muted-copy">${escapeHtml(err.message)}</p>`;
    }
  }

  function renderSpotlightChips() {
    const wrap = $('#spotlight-chips');
    if (!wrap) return;
    wrap.innerHTML = state.spotlightUsers
      .map(
        (u) => `
        <button type="button" class="spot-chip ${state.featured?.alias === u.alias ? 'is-active' : ''}" data-load-alias="${escapeHtml(u.alias)}">
          <img src="${escapeHtml(u.avatarUrl || '/assets/demo/camila.jpg')}" alt="">
          <span>@${escapeHtml(u.alias)}</span>
          <strong>${u.giftsReceived}</strong>
        </button>`
      )
      .join('');
  }

  function renderAuthChrome() {
    const authBtn = $('#btn-header-auth');
    const avatarBtn = $('#btn-header-avatar');
    const avatarImg = $('#header-avatar-img');
    const creditsPill = $('#btn-header-credits');
    const ribbon = $('#status-ribbon');
    const greetingName = $('#header-greeting-name');
    const greetingSub = $('#header-greeting-sub');

    if (!state.me) {
      authBtn.hidden = false;
      authBtn.textContent = 'Unirme ↗';
      if (avatarBtn) avatarBtn.hidden = true;
      if (greetingName) greetingName.textContent = state.brand?.name || 'Lati2';
      if (greetingSub) greetingSub.innerHTML = '<em>Top Latidos</em> · Sin fronteras';
      creditsPill.hidden = true;
      ribbon.hidden = true;
    } else {
      authBtn.hidden = true;
      if (avatarBtn) avatarBtn.hidden = false;
      if (avatarImg) {
        avatarImg.src = state.me.avatarUrl || '/assets/brand/app-icon.jpg';
        avatarImg.alt = `@${state.me.alias}`;
      }
      if (greetingName) greetingName.textContent = `@${state.me.alias}`;
      if (greetingSub) greetingSub.textContent = `@${state.me.alias}`;
      creditsPill.hidden = false;
      $('#header-credits-count').textContent = String(state.me.giftCredits || 0);
      $('#store-wallet-badge').textContent = `Saldo: ${state.me.giftCredits || 0}`;
      const profCred = $('#profile-credits-val');
      if (profCred) profCred.textContent = String(state.me.giftCredits || 0);

      if (!state.me.verified) {
        ribbon.hidden = false;
        ribbon.innerHTML = `
          <div class="ribbon-left">
            <span class="ribbon-ico">${ICONS.ui('shield')}</span>
            <div class="ribbon-copy">
              <strong>Confirma tu cuenta</strong>
              <span>Activa tu 1er regalo gratis</span>
            </div>
          </div>
          <button type="button" id="btn-ribbon-confirm">Confirmar</button>
        `;
        $('#btn-ribbon-confirm').addEventListener('click', () => openAuthDialog('confirm'));
      } else if (state.me.freeGiftAvailable) {
        ribbon.hidden = false;
        ribbon.innerHTML = `
          <div class="ribbon-left">
            <span class="ribbon-ico">${ICONS.ui('gift')}</span>
            <div class="ribbon-copy">
              <strong>1 regalo gratis disponible</strong>
              <span>Envíalo a quien quieras</span>
            </div>
          </div>
          <button type="button" id="btn-ribbon-use-free">Enviar</button>
        `;
        $('#btn-ribbon-use-free').addEventListener('click', () => openCheckoutForGift(state.gifts[0]));
      } else {
        ribbon.hidden = true;
      }
    }

    const guestCard = $('#profile-guest-card');
    const authedGrid = $('#profile-authed-grid');
    const sessionCard = $('#acct-session-card');
    const logoutBtn = $('#btn-logout');
    const chgPwBtn = $('#btn-opt-change-pw');
    const dmShieldOptBtn = $('#btn-opt-dm-shield');
    const dmShieldPill = $('#opt-dm-shield-pill');
    const dmShieldHint = $('#opt-dm-shield-hint');
    const blockedOptBtn = $('#btn-opt-blocked-users');
    const blockedOptCount = $('#opt-blocked-count');
    const delAcctBtn = $('#btn-opt-delete-account');
    const adminPanel = $('#admin-panel');

    if (state.me) {
      guestCard.hidden = true;
      authedGrid.hidden = false;
      if (sessionCard) sessionCard.hidden = false;
      logoutBtn.hidden = false;
      if (chgPwBtn) chgPwBtn.hidden = false;
      if (dmShieldOptBtn) {
        dmShieldOptBtn.hidden = false;
        const isStrict = state.me.dmMediaShield === 'strict';
        if (dmShieldPill) dmShieldPill.textContent = isStrict ? 'Estricto' : 'IA Auto';
        if (dmShieldHint) {
          dmShieldHint.textContent = isStrict
            ? 'Pregunta siempre antes de mostrar fotos o videos recibidos'
            : 'Protege automáticamente contenido sexualizado; el normal pasa directo';
        }
      }
      if (blockedOptBtn) blockedOptBtn.hidden = false;
      if (blockedOptCount) blockedOptCount.textContent = String(Number(state.blockedUsersCount || 0));
      if (delAcctBtn) delAcctBtn.hidden = Boolean(state.me.isAdmin);

      const heroAvatar = $('#acct-hero-avatar');
      const heroName = $('#acct-hero-name');
      const heroSub = $('#acct-hero-sub');
      const acctInv = $('#acct-inv-count');
      const acctRec = $('#acct-gifts-rec');
      const statusPill = $('#acct-status-pill');
      const goalLbl = $('#acct-goal-label');
      const goalPct = $('#acct-goal-pct');
      const goalBar = $('#acct-goal-bar');
      const actBadge = $('#acct-tab-act-count');
      const recCount = Number(state.me.giftsReceived || 0);
      const pct = Math.min(100, Math.round((recCount / 200) * 100));
      const rem = Math.max(0, 200 - recCount);

      if (heroAvatar) heroAvatar.src = state.me.avatarUrl || '/assets/demo/camila.jpg';
      if (heroName) heroName.textContent = state.me.displayName || state.me.alias;
      if (heroSub) heroSub.textContent = `@${state.me.alias}${state.me.city ? ` · ${state.me.city}` : ''}`;
      if (acctInv) acctInv.textContent = String(state.inventoryTotal || 0);
      if (acctRec) acctRec.textContent = recCount.toLocaleString('es-VE');
      if (statusPill) {
        statusPill.textContent = state.me.isRanked
          ? `Top #${state.me.rankPosition || '★'}`
          : state.me.verified
          ? 'Verificada'
          : 'Activa';
      }
      if (goalLbl) {
        goalLbl.textContent = state.me.isRanked
          ? `★ En Top Latidos · ${recCount.toLocaleString('es-VE')} regalos`
          : `Meta Top Latidos · ${recCount} / 200 (faltan ${rem})`;
      }
      if (goalPct) goalPct.textContent = `${pct}%`;
      if (goalBar) goalBar.style.width = `${pct}%`;
      if (actBadge) {
        actBadge.textContent = String(recCount);
        actBadge.hidden = recCount <= 0;
      }

      $('#edit-name').value = state.me.displayName || '';
      $('#edit-alias').value = state.me.alias || '';
      $('#edit-city').value = state.me.city || '';
      $('#edit-bio').value = String(state.me.bio || '').slice(0, 160);
      const bioCounter = $('#edit-bio-counter');
      if (bioCounter) {
        const len = $('#edit-bio').value.length;
        bioCounter.textContent = `${len} / 160`;
        bioCounter.classList.toggle('is-near', len >= 140);
      }
      const myLinks = Array.isArray(state.me.bioLinks) ? state.me.bioLinks : [];
      const link1El = $('#edit-link-1');
      const link2El = $('#edit-link-2');
      if (link1El) link1El.value = myLinks[0]?.url || '';
      if (link2El) link2El.value = myLinks[1]?.url || '';
      const editGender = $('#edit-gender');
      if (editGender) editGender.value = state.me.gender || 'mujer';
      if (state.me.themePalette) applyTheme(state.me.themePalette, { persistRemote: false });
      renderGalleryGrid('#profile-manage-gallery', state.me.gallery || [], true, state.me.displayName);
      adminPanel.hidden = !state.me.isAdmin;
      $('#store-wallet-badge').textContent = `Saldo: ${state.me.giftCredits || 0}`;
    } else {
      guestCard.hidden = false;
      authedGrid.hidden = true;
      if (sessionCard) sessionCard.hidden = true;
      logoutBtn.hidden = true;
      if (chgPwBtn) chgPwBtn.hidden = true;
      if (dmShieldOptBtn) dmShieldOptBtn.hidden = true;
      if (blockedOptBtn) blockedOptBtn.hidden = true;
      if (delAcctBtn) delAcctBtn.hidden = true;
      updateDmBadge(0);
      adminPanel.hidden = true;
      $('#store-wallet-badge').textContent = 'Saldo: 0';
      if (typeof window.__lati2SetAccountTab === 'function') window.__lati2SetAccountTab('settings');
    }
    if (typeof syncOptionsControls === 'function') syncOptionsControls();
  }

  function renderPackagesHtml() {
    const rate = state.bcvInfo?.rate || state.settings?.bcvRate || 948.9664;
    return state.packages
      .map((pk) => {
        const bsTotal = formatBs(pk.priceUsd * rate);
        const shortBadge = `-${pk.discountPct}%`;
        return `
        <article class="package-card ${pk.credits === 100 ? 'is-best' : ''}">
          <div class="pack-top-row">
            <span class="pack-badge">${escapeHtml(shortBadge)}</span>
            <span class="pack-count">${pk.credits} regalos</span>
          </div>
          <div class="pack-pricing">
            <strong>$${formatUsd(pk.priceUsd)}</strong>
            <s>$${formatUsd(pk.regularUsd)}</s>
          </div>
          <div class="pack-bs">Bs. ${bsTotal}</div>
          <button type="button" class="${pk.credits === 100 ? 'btn-white-solid' : 'btn-rose'} btn-full btn-xs" data-buy-package="${escapeHtml(pk.slug)}">Comprar</button>
        </article>`;
      })
      .join('');
  }

  function renderInventoryPane() {
    const badge = $('#store-inv-tab-badge');
    const totalPill = $('#inv-total-pill');
    const acctInv = $('#acct-inv-count');
    const grid = $('#inventory-grid');
    const total = Number(state.inventoryTotal || 0);
    const pendingItems = state.pendingInventory || [];
    const pendingTotal = Number(state.pendingInventoryTotal || 0);
    const combinedCount = total + pendingTotal;

    if (badge) badge.textContent = String(combinedCount);
    if (totalPill) {
      totalPill.textContent =
        pendingTotal > 0
          ? `${total} listo${total === 1 ? '' : 's'} · ${pendingTotal} en revisión`
          : `${total} disponible${total === 1 ? '' : 's'}`;
    }
    if (acctInv) acctInv.textContent = String(combinedCount);
    if (!grid) return;

    if (!state.me) {
      grid.innerHTML = `
        <div class="inv-empty-card">
          <strong>Inicia sesión para ver tu inventario</strong>
          <p class="muted-copy">Aquí se guardan los obsequios que compras para usar en tu corazón o regalar después.</p>
          <button type="button" class="btn-rose btn-xs" id="btn-inv-login">Entrar o crear cuenta</button>
        </div>`;
      $('#btn-inv-login')?.addEventListener('click', () => openAuthDialog('register'));
      return;
    }

    const items = state.inventory || [];
    if (!items.length && !pendingItems.length) {
      grid.innerHTML = `
        <div class="inv-empty-card">
          <strong>Tu inventario está vacío</strong>
          <p class="muted-copy">Al comprar cualquier regalo en la tienda, elige <b>"Mi inventario"</b> para guardarlo aquí y usarlo cuando quieras.</p>
          <button type="button" class="btn-rose btn-xs" id="btn-inv-browse">Explorar tienda</button>
        </div>`;
      $('#btn-inv-browse')?.addEventListener('click', () => setStoreTab('gifts'));
      return;
    }

    const readyHtml = items
      .map(
        (it) => `
        <article class="inv-card">
          <div class="inv-card-top">
            <div class="sgc-icon">${renderGiftMedallion(it, 'sm')}</div>
            <div class="inv-card-meta">
              <strong>${escapeHtml(it.name)}</strong>
              <span>${escapeHtml(it.category)} · $${formatUsd(it.price_usd)} USD</span>
            </div>
            <span class="inv-qty-badge">×${it.quantity}</span>
          </div>
          <div class="inv-actions">
            <button type="button" class="btn-rose btn-xs" data-inv-use-self="${escapeHtml(it.slug)}">Usar en mi corazón</button>
            <button type="button" class="btn-glass-outline btn-xs" data-inv-use-other="${escapeHtml(it.slug)}">Enviar a otro</button>
          </div>
        </article>`
      )
      .join('');

    const methodLabels = {
      pago_movil: 'Pago Móvil',
      binance_usdt: 'Binance USDT',
      card_usd: 'Tarjeta USD',
    };

    const pendingHtml = pendingItems.length
      ? `
        <div class="inv-pending-section">
          <div class="inv-pending-head">
            <span>Compras en verificación</span>
            <span class="inv-pending-pill">${pendingTotal} pendiente${pendingTotal === 1 ? '' : 's'}</span>
          </div>
          ${pendingItems
            .map(
              (p) => `
              <article class="inv-card is-pending">
                <div class="inv-card-top">
                  <div class="sgc-icon">${renderGiftMedallion(p, 'sm')}</div>
                  <div class="inv-card-meta">
                    <strong>${escapeHtml(p.name)}</strong>
                    <span>${escapeHtml(methodLabels[p.method] || p.method)} · #${escapeHtml(p.order_code)}</span>
                  </div>
                  <span class="inv-qty-badge is-pending">×${p.quantity}</span>
                </div>
                <div class="inv-pending-note">
                  ⏳ Verificando pago ($${formatUsd(p.amount_usd)} USD). Al validarse aparecerá listo para enviar o usar en tu corazón.
                </div>
              </article>`
            )
            .join('')}
        </div>`
      : '';

    grid.innerHTML = `${readyHtml}${pendingHtml}`;
  }

  async function refreshInventory() {
    if (!state.me) {
      state.inventory = [];
      state.inventoryTotal = 0;
      state.pendingInventory = [];
      state.pendingInventoryTotal = 0;
      renderInventoryPane();
      return;
    }
    try {
      const res = await api('/api/inventory');
      state.inventory = res.items || [];
      state.inventoryTotal = Number(res.total || 0);
      state.pendingInventory = res.pendingItems || [];
      state.pendingInventoryTotal = Number(res.pendingTotal || 0);
      renderInventoryPane();
      if (state.featured && state.me.alias === state.featured.alias) renderHeartProfile();
    } catch { /* ok */ }
  }

  let postPurchaseCtx = null;
  let invSendCtx = { giftSlug: '', tone: 'romantico', busy: false };

  function openPostPurchaseDialog({ gift, quantity = 1, isPending = false, orderCode = '' } = {}) {
    const g = getGiftBySlug(gift) || state.gifts[0];
    if (!g) return;
    postPurchaseCtx = { giftSlug: g.slug, quantity, isPending };
    const titleEl = $('#pp-dialog-title');
    const subEl = $('#pp-dialog-sub');
    const cardEl = $('#pp-hero-card');
    const sendBtn = $('#btn-pp-send-other');
    const selfBtn = $('#btn-pp-use-self');
    const keepBtn = $('#btn-pp-keep-inv');

    if (isPending) {
      if (titleEl) titleEl.textContent = '¡Compra registrada en Inventario!';
      if (subEl) subEl.textContent = `Orden ${orderCode} en verificación · Al aprobarse podrás enviarlo o usarlo`;
      if (sendBtn) sendBtn.hidden = true;
      if (selfBtn) selfBtn.hidden = true;
      if (keepBtn) keepBtn.textContent = 'Ver mi Inventario';
    } else {
      if (titleEl) titleEl.textContent = '¡Obsequio listo en tu Inventario!';
      if (subEl) subEl.textContent = 'Elige si enviarlo ahora, usarlo en tu corazón o dejarlo guardado';
      if (sendBtn) sendBtn.hidden = false;
      if (selfBtn) selfBtn.hidden = false;
      if (keepBtn) keepBtn.textContent = 'Dejar guardado en mi Inventario (decido después)';
    }

    if (cardEl) {
      cardEl.innerHTML = `
        <div class="pp-hero-logo">${renderGiftMedallion(g, 'md')}</div>
        <div class="pp-hero-meta">
          <strong>${quantity > 1 ? `${quantity} × ` : ''}${escapeHtml(g.name)}</strong>
          <span>$${formatUsd(g.price_usd)} USD · ${escapeHtml(g.category || 'Obsequio')}</span>
          ${TEXT_GIFT_SLUGS.has(g.slug) ? '<small class="pp-ai-tag">✨ Incluye mensaje único con Lati2 IA</small>' : ''}
        </div>`;
    }
    openDialog('dialog-post-purchase');
  }

  async function generateInvSendAiMessage(autoSilent = false) {
    const g = getGiftBySlug(invSendCtx.giftSlug);
    const input = $('#inv-send-message');
    const btn = $('#btn-inv-ai-msg');
    const lbl = $('#btn-inv-ai-label');
    if (!input || invSendCtx.busy) return;
    invSendCtx.busy = true;
    if (btn) btn.disabled = true;
    if (lbl) lbl.textContent = 'Creando...';
    try {
      const aliasVal = ($('#inv-send-alias')?.value || '').trim().replace(/^@+/, '');
      const res = await requestAiGiftMessage({
        gift: g,
        tone: invSendCtx.tone || 'romantico',
        recipientName: aliasVal ? `@${aliasVal}` : '',
        previousMessage: input.value.trim(),
      });
      if (res?.message) {
        input.value = res.message;
        if (!autoSilent) window.Lati2Sound?.tap();
      }
    } catch {
      if (!autoSilent) showToast('No se pudo generar el mensaje en este momento.');
    } finally {
      invSendCtx.busy = false;
      if (btn) btn.disabled = false;
      if (lbl) lbl.textContent = 'IA Nuevo mensaje';
    }
  }

  function openInventorySendDialog(giftSlug) {
    if (!state.me) { openAuthDialog('login'); return; }
    const g = getGiftBySlug(giftSlug);
    if (!g) return;
    invSendCtx = { giftSlug: g.slug, tone: 'romantico', busy: false };

    const invRow = (state.inventory || []).find((it) => it.slug === g.slug);
    const qtyAvail = Number(invRow?.quantity || 1);
    const previewEl = $('#inv-send-preview');
    if (previewEl) {
      previewEl.innerHTML = `
        <div class="pp-hero-logo">${renderGiftMedallion(g, 'sm')}</div>
        <div class="pp-hero-meta">
          <strong>${escapeHtml(g.name)}</strong>
          <span>Disponibles en tu inventario: ×${qtyAvail}</span>
        </div>`;
    }

    const aliasInput = $('#inv-send-alias');
    const suggested =
      state.featured && state.featured.alias !== state.me.alias
        ? state.featured.alias
        : 'sofia_bqto';
    if (aliasInput) aliasInput.value = suggested;

    // Quick-pick chips from active community / featured profiles
    const picksWrap = $('#inv-quick-picks');
    if (picksWrap) {
      const quickAliases = [];
      const pushAlias = (a) => {
        const clean = String(a || '').trim().toLowerCase();
        if (clean && clean !== state.me.alias.toLowerCase() && !quickAliases.includes(clean)) {
          quickAliases.push(clean);
        }
      };
      if (state.featured?.alias) pushAlias(state.featured.alias);
      (state.feedStories || []).forEach((s) => pushAlias(s.alias));
      (state.ranking || []).forEach((r) => pushAlias(r.alias));
      ['sofia_bqto', 'valen_ccs', 'mateo_mcbo', 'camila_val'].forEach(pushAlias);
      picksWrap.innerHTML = quickAliases
        .slice(0, 5)
        .map((al) => `<button type="button" class="inv-pick-chip" data-inv-pick-alias="${escapeHtml(al)}">@${escapeHtml(al)}</button>`)
        .join('');
    }

    const msgInput = $('#inv-send-message');
    if (msgInput) msgInput.value = '';
    const anonEl = $('#inv-send-anon');
    if (anonEl) anonEl.checked = false;
    const fbEl = $('#inv-send-feedback');
    if (fbEl) fbEl.textContent = '';

    $$('[data-inv-ai-tone]').forEach((b) => b.classList.toggle('is-active', b.dataset.invAiTone === 'romantico'));
    openDialog('dialog-inv-send');

    if (TEXT_GIFT_SLUGS.has(g.slug)) {
      generateInvSendAiMessage(true);
    }
  }

  async function useInventoryGift(giftSlug, targetMode, opts = {}) {
    if (!state.me) { openAuthDialog('login'); return; }
    if (targetMode === 'other' && !opts.skipDialog) {
      openInventorySendDialog(giftSlug);
      return;
    }
    const recipientAlias =
      targetMode === 'self'
        ? state.me.alias
        : String(opts.recipientAlias || '').trim().replace(/^@+/, '');
    if (targetMode === 'other' && !recipientAlias) {
      throw new Error('Escribe el @alias de la persona que recibirá este obsequio.');
    }
    try {
      const res = await api('/api/inventory/use', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          giftSlug,
          targetMode,
          recipientAlias,
          quantity: Number(opts.quantity || 1),
          message: String(opts.message || '').trim(),
          isAnonymous: Boolean(opts.isAnonymous),
        }),
      });
      state.inventory = res.inventory || [];
      state.inventoryTotal = Number(res.inventoryTotal || 0);
      renderInventoryPane();
      await loadProfileByAlias(res.credited?.recipient?.alias || recipientAlias, true);
      triggerHeartCelebration();
      if (res.credited?.justEnteredRanking) window.Lati2Sound?.rankUp();
      else window.Lati2Sound?.giftSent();
      showToast(
        targetMode === 'self'
          ? '¡Obsequio aplicado a tu corazón desde tu inventario!'
          : `¡Enviado a @${res.credited?.recipient?.alias || recipientAlias} desde tu inventario!`
      );
      return res;
    } catch (err) {
      window.Lati2Sound?.error();
      if (opts.rethrow) throw err;
      showToast(err.message);
      return null;
    }
  }

  function normalizeSearchText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function matchesPriceRange(priceUsd, rangeKey) {
    const p = Number(priceUsd || 0);
    if (rangeKey === '1.00-1.50') return p >= 0.99 && p <= 1.505;
    if (rangeKey === '1.60-2.50') return p >= 1.59 && p <= 2.505;
    if (rangeKey === '2.60-3.50') return p >= 2.59 && p <= 3.505;
    if (rangeKey === '3.75-5.00') return p >= 3.74 && p <= 5.05;
    return true;
  }

  function renderPackagesAndStore() {
    const rate = state.bcvInfo?.rate || state.settings?.bcvRate || 948.9664;
    const bcvLbl = $('#header-bcv-label');
    if (bcvLbl) bcvLbl.textContent = `BCV ${formatBs(rate)}`;

    const allGifts = state.gifts || [];
    const prices = allGifts.map((g) => Number(g.price_usd || 1.0));
    const minPrice = prices.length ? Math.min(...prices) : 1.0;
    const maxPrice = prices.length ? Math.max(...prices) : 5.0;
    const storeRateBadge = $('#store-rate-badge');
    if (storeRateBadge) {
      storeRateBadge.textContent = `${allGifts.length} obsequios · $${formatUsd(minPrice)} a $${formatUsd(maxPrice)} · BCV ${formatBs(rate)}`;
    }

    const packsHtml = renderPackagesHtml();
    const landingPacks = $('#landing-packages-grid');
    if (landingPacks) landingPacks.innerHTML = packsHtml;
    const storePacks = $('#packages-grid');
    if (storePacks) storePacks.innerHTML = packsHtml;

    // 1. Render Dark Obsidian & 24K Gold VIP Spotlight Rail (top 3 prestige $3.75–$5.00 gifts)
    const vipRail = $('#vip-showcase-rail');
    if (vipRail) {
      const prioritySlugs = [
        'corona-suprema',
        'yate-caribe',
        'jet-privado',
        'galaxia-latidos',
        'isla-privada',
        'corona-imperial',
        'anillo-solitario',
        'castillo-rosas',
      ];
      const bySlug = new Map(allGifts.map((g) => [g.slug, g]));
      let vipItems = prioritySlugs.map((s) => bySlug.get(s)).filter(Boolean);
      if (vipItems.length < 3) {
        vipItems = [...allGifts]
          .filter((g) => Number(g.price_usd || 0) >= 3.75)
          .sort((a, b) => Number(b.price_usd || 0) - Number(a.price_usd || 0))
          .slice(0, 3);
      }
      vipRail.innerHTML = vipItems
        .slice(0, 3)
        .map(
          (g) => `
          <button type="button" class="vip-mini-card" data-buy-gift="${escapeHtml(g.slug)}" aria-label="${escapeHtml(g.name)} por $${formatUsd(g.price_usd)}">
            <span class="vip-mini-orb is-svg-logo" aria-hidden="true">${ICONS.giftLogo(g)}</span>
            <span class="vip-mini-name">${escapeHtml(g.name)}</span>
            <span class="vip-mini-price">$${formatUsd(g.price_usd)}</span>
          </button>`
        )
        .join('');
    }

    // 2. Sync Price Range Filter Pills & Sort Label
    const allPillCount = $('#store-price-pills [data-price-range="all"] span');
    if (allPillCount) allPillCount.textContent = String(allGifts.length);

    $$('#store-price-pills [data-price-range]').forEach((btn) => {
      const active = btn.dataset.priceRange === state.storePriceRange;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const sortLbl = $('#store-sort-label');
    if (sortLbl) sortLbl.textContent = state.storeSortAsc ? '$ ↑' : '$ ↓';

    // 3. Filter by Price Range + Search + Sort
    const q = normalizeSearchText(state.storeSearch).trim();
    const filtered = allGifts
      .filter((g) => matchesPriceRange(g.price_usd, state.storePriceRange))
      .filter((g) => {
        if (!q) return true;
        const hay = normalizeSearchText(`${g.name} ${g.category} ${g.description || ''} ${formatUsd(g.price_usd)} ${g.price_usd}`);
        return hay.includes(q);
      })
      .sort((a, b) => {
        const diff = Number(a.price_usd || 0) - Number(b.price_usd || 0);
        return state.storeSortAsc ? diff : -diff;
      });

    // 4. Render Dense Compact Boutique Grid with Vivid Custom Logos (Memoized for 0ms revisits!)
    const grid = $('#gifts-catalog-grid');
    const storeRenderKey = `v54logo|${filtered.length}|${state.storePriceRange}|${q}|${state.storeSortAsc ? 1 : 0}|${rate.toFixed(2)}`;
    if (grid && grid.dataset.renderKey !== storeRenderKey) {
      grid.dataset.renderKey = storeRenderKey;
      if (!filtered.length) {
        grid.innerHTML = '<div class="boutique-empty">No encontramos obsequios con ese filtro. Prueba otra búsqueda o rango de precio.</div>';
      } else {
        grid.innerHTML = filtered
          .map((g) => {
            const p = Number(g.price_usd || 0);
            const bsPrice = formatBs(p * rate);
            const tierClass = p >= 3.75 ? 'tier-vip' : p >= 2.6 ? 'tier-esp' : p >= 1.6 ? 'tier-rom' : '';
            const hasAiMsg = TEXT_GIFT_SLUGS.has(g.slug);
            return `
            <button type="button" class="bgift-tile ${tierClass}" data-buy-gift="${escapeHtml(g.slug)}" aria-label="Comprar ${escapeHtml(g.name)} por $${formatUsd(p)}">
              ${hasAiMsg ? '<span class="bgift-ai-dot" title="Mensaje dinámico con IA">IA</span>' : ''}
              <span class="bgift-medallion is-svg-logo" style="--g-accent:${escapeHtml(g.accent || '#E11D48')};" aria-hidden="true">${ICONS.giftLogo(g)}</span>
              <span class="bgift-name">${escapeHtml(g.name)}</span>
              <div class="bgift-price-row">
                <span class="bgift-usd">$${formatUsd(p)}</span>
                <span class="bgift-bs">Bs. ${bsPrice}</span>
              </div>
            </button>`;
          })
          .join('');
      }
    }

    renderInventoryPane();
  }

  function renderMiniFeedHeartSvg(percent, uid) {
    const pct = Math.max(0, Math.min(100, Number(percent || 0)));
    // Heart path spans y: 4..21 (height 17); map pct to fill y
    const fillY = 21.5 - (pct / 100) * 18;
    const clipId = `ig-hc-${uid}`;
    const gradId = `ig-hg-${uid}`;
    return `
      <svg class="ig-mini-heart-svg" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <clipPath id="${clipId}">
            <path d="M12 21.2s-7.9-4.9-9.9-9.6C.6 8.1 2.9 4.3 6.7 4.3c2.2 0 4.1 1.2 5.3 3 1.2-1.8 3.1-3 5.3-3 3.8 0 6.1 3.8 4.6 7.3-2 4.7-9.9 9.6-9.9 9.6Z"/>
          </clipPath>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--rose)"/>
            <stop offset="100%" stop-color="var(--rose-deep)"/>
          </linearGradient>
        </defs>
        <path d="M12 21.2s-7.9-4.9-9.9-9.6C.6 8.1 2.9 4.3 6.7 4.3c2.2 0 4.1 1.2 5.3 3 1.2-1.8 3.1-3 5.3-3 3.8 0 6.1 3.8 4.6 7.3-2 4.7-9.9 9.6-9.9 9.6Z" fill="rgba(15,23,42,0.08)"/>
        <g clip-path="url(#${clipId})">
          <rect x="0" y="${fillY.toFixed(2)}" width="24" height="24" fill="url(#${gradId})"/>
        </g>
        <path d="M12 21.2s-7.9-4.9-9.9-9.6C.6 8.1 2.9 4.3 6.7 4.3c2.2 0 4.1 1.2 5.3 3 1.2-1.8 3.1-3 5.3-3 3.8 0 6.1 3.8 4.6 7.3-2 4.7-9.9 9.6-9.9 9.6Z" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="1"/>
      </svg>`;
  }

  function renderFeedStories() {
    const rail = $('#feed-stories-rail');
    if (!rail) return;
    if (!state.feedStories.length) {
      rail.innerHTML = '';
      return;
    }
    rail.innerHTML = state.feedStories
      .map(
        (s) => `
        <button type="button" class="ig-story-item" data-visit-heart="${escapeHtml(s.alias)}" aria-label="Ver perfil de ${escapeHtml(s.displayName)}">
          <span class="ig-story-ring">
            <img src="${escapeHtml(s.avatarUrl || '/assets/brand/app-icon.jpg')}" alt="${escapeHtml(s.displayName)}" loading="lazy">
            <span class="ig-story-badge ${s.isRanked ? 'is-top' : ''}">${s.isRanked && s.rankPosition ? `#${s.rankPosition}` : `${Math.min(100, Number(s.heartPercent || 0))}%`}</span>
          </span>
          <span class="ig-story-name">${escapeHtml(s.displayName.split(' ')[0])}</span>
        </button>`
      )
      .join('');
  }

  function renderFeedCards() {
    const list = $('#feed-cards-list');
    const countLbl = $('#feed-count-label');
    const moreWrap = $('#feed-load-more-wrap');
    if (!list) return;

    if (countLbl) {
      countLbl.textContent = `${Number(state.feedTotal || state.feedItems.length).toLocaleString('es-VE')} corazones participando · Desliza para ver cómo van`;
    }
    if (moreWrap) {
      moreWrap.hidden = !state.feedHasMore;
    }

    if (!state.feedItems.length) {
      list.innerHTML =
        '<div class="boutique-empty">No encontramos participantes con ese filtro. Prueba otra búsqueda o mira Todos.</div>';
      return;
    }

    list.innerHTML = state.feedItems
      .map((u, idx) => {
        const photos = Array.isArray(u.feedPhotos) ? u.feedPhotos.slice(0, 2) : [];
        const stageClass = photos.length >= 2 ? 'is-double' : 'is-single';
        const extraPhotos = Math.max(0, Number(u.totalGalleryCount || photos.length) - photos.length);
        const pct = Math.max(0, Math.min(100, Number(u.heartPercent || 0)));
        const goal = Number(u.heartGoal || 200);
        const gifts = Number(u.giftsReceived || 0);
        const rem = Math.max(0, goal - gifts);
        const statusText = u.isRanked
          ? `★ En Top Latidos${u.rankPosition ? ` #${u.rankPosition}` : ''}`
          : rem > 0
          ? `Faltan ${rem} regalos para el Top Latidos`
          : '¡Corazón lleno!';

        const photosHtml = photos
          .map((p, pIdx) => {
            const isReel = isReelMediaUrl(p.url, p);
            const fxClass = getFilterCssClass(p.filterName);
            const mediaHtml = isReel
              ? p.posterUrl
                ? `<img src="${escapeHtml(p.posterUrl)}" alt="Reel de ${escapeHtml(u.displayName)}" class="${fxClass}" loading="lazy">`
                : `<video src="${escapeHtml(p.url)}" muted playsinline preload="metadata" class="${fxClass}"></video>`
              : `<img src="${escapeHtml(p.url)}" alt="Post de ${escapeHtml(u.displayName)}" class="${fxClass}" loading="lazy">`;
            return `
            <button type="button" class="ig-photo-tile" data-photo-viewer-alias="${escapeHtml(u.alias)}" data-photo-viewer-src="${escapeHtml(p.url)}" data-photo-viewer-name="${escapeHtml(u.displayName)}" aria-label="Ver publicación ${pIdx + 1} de ${escapeHtml(u.displayName)}">
              ${mediaHtml}
              ${isReel ? '<span class="sp-reel-badge">▶ Reel</span>' : ''}
              <span class="ig-photo-overlay">♥ ${Number(p.likeCount || 0)} · 💬 ${Number(p.commentCount || 0)}</span>
              ${pIdx === photos.length - 1 && extraPhotos > 0 ? `<span class="ig-photo-more-tag">+${extraPhotos} más</span>` : ''}
            </button>`;
          })
          .join('');

        return `
        <article class="ig-feed-card" data-feed-alias="${escapeHtml(u.alias)}">
          <div class="ig-card-head">
            <button type="button" class="ig-card-user" data-visit-heart="${escapeHtml(u.alias)}">
              <span class="ig-card-avatar-ring">
                <img src="${escapeHtml(u.avatarUrl || '/assets/brand/app-icon.jpg')}" alt="${escapeHtml(u.displayName)}" loading="lazy">
              </span>
              <span class="ig-card-meta">
                <span class="ig-card-name-row">
                  <span class="ig-card-name">${escapeHtml(u.displayName)}</span>
                  ${u.isRanked ? `<span class="ig-card-rank-pill">Top #${u.rankPosition || '★'}</span>` : ''}
                </span>
                <span class="ig-card-sub">@${escapeHtml(u.alias)}${u.city ? ` · ${escapeHtml(u.city)}` : ''}</span>
              </span>
            </button>
            ${
              u.isMe
                ? '<span class="store-pill-chip" style="font-size:11px;">Tú</span>'
                : `<button type="button" class="ig-card-follow ${u.isFollowing ? 'is-following' : ''}" data-feed-follow="${escapeHtml(u.alias)}">${u.isFollowing ? 'Siguiendo' : 'Seguir'}</button>`
            }
          </div>

          ${photos.length ? `<div class="ig-photo-stage ${stageClass}">${photosHtml}</div>` : ''}

          <div class="ig-heart-strip" data-visit-heart="${escapeHtml(u.alias)}" role="button" tabindex="0" aria-label="Ver corazón de ${escapeHtml(u.displayName)}">
            ${renderMiniFeedHeartSvg(pct, `${idx}-${escapeHtml(u.alias)}`)}
            <div class="ig-heart-info">
              <div class="ig-heart-top">
                <strong>Corazón Lati2 · ${gifts.toLocaleString('es-VE')} / ${goal}</strong>
                <span>${pct}%</span>
              </div>
              <div class="ig-heart-bar"><i style="width:${pct}%"></i></div>
              <div class="ig-heart-foot">
                <span>${escapeHtml(statusText)}</span>
                <span>Toca para ver perfil →</span>
              </div>
            </div>
          </div>

          ${u.bio ? `<p class="ig-card-bio">${escapeHtml(u.bio)}</p>` : ''}

          <div class="ig-card-actions">
            <div class="ig-card-btns">
              <button type="button" class="ig-btn-gift" data-quick-gift="${escapeHtml(u.alias)}">
                <span class="svg-ico">${ICONS.ui('gift')}</span>
                <span>Regalar</span>
              </button>
              <button type="button" class="ig-btn-profile" data-visit-heart="${escapeHtml(u.alias)}">Ver perfil</button>
              <button type="button" class="ig-btn-share" data-feed-share="${escapeHtml(u.alias)}" aria-label="Compartir perfil de @${escapeHtml(u.alias)}">
                <span class="svg-ico">${ICONS.ui('share')}</span>
              </button>
              ${
                state.me && !u.isMe
                  ? `<button type="button" class="ig-btn-dm" data-feed-dm="${escapeHtml(u.alias)}" data-feed-dm-name="${escapeHtml(u.displayName)}" aria-label="Enviar mensaje privado a @${escapeHtml(u.alias)}" title="Mensaje privado">
                <span class="svg-ico">${ICONS.ui('send')}</span>
              </button>
              <button type="button" class="ig-btn-block" data-feed-block="${escapeHtml(u.alias)}" data-feed-block-name="${escapeHtml(u.displayName)}" aria-label="Bloquear a @${escapeHtml(u.alias)}" title="Bloquear usuario">
                <span class="svg-ico">${ICONS.ui('ban')}</span>
              </button>`
                  : ''
              }
            </div>
            <span class="ig-card-fol-count">${Number(u.followersCount || 0).toLocaleString('es-VE')} seg.</span>
          </div>
        </article>`;
      })
      .join('');
  }

  async function loadFeed(reset = true) {
    if (state.feedLoading) return;
    state.feedLoading = true;
    const list = $('#feed-cards-list');
    if (reset) {
      state.feedPage = 1;
      if (list && !state.feedItems.length) {
        list.innerHTML = '<div class="boutique-empty">Cargando corazones en vivo...</div>';
      }
    }
    try {
      const params = new URLSearchParams({
        filter: state.feedFilter,
        page: String(state.feedPage),
        limit: '12',
      });
      if (state.feedQuery) params.set('q', state.feedQuery);
      const data = await api(`/api/feed?${params}`);
      state.feedLastFetchedAt = Date.now();
      state.feedTotal = Number(data.total || 0);
      state.feedHasMore = Boolean(data.hasMore);
      if (reset) {
        state.feedItems = data.items || [];
        if (Array.isArray(data.stories)) state.feedStories = data.stories;
        renderFeedStories();
      } else {
        state.feedItems = [...state.feedItems, ...(data.items || [])];
      }
      renderFeedCards();
    } catch (err) {
      if (list && !state.feedItems.length) {
        list.innerHTML = `<div class="boutique-empty">${escapeHtml(err.message || 'No se pudo cargar el feed.')}</div>`;
      }
    } finally {
      state.feedLoading = false;
    }
  }

  async function loadRanking() {
    try {
      const params = new URLSearchParams({
        tab: state.rankingTab,
        page: String(state.rankingPage),
        limit: '20',
      });
      if (state.rankingQuery) params.set('q', state.rankingQuery);

      const data = await api(`/api/ranking?${params}`);
      state.rankingLoadedOnce = true;
      state.rankingLastFetchedAt = Date.now();
      if (state.rankingTab === 'ranked' && state.rankingPage === 1 && !state.rankingQuery) {
        $('#ranking-podium').innerHTML = data.items
          .slice(0, 3)
          .map(
            (u, i) => `
            <article class="podium-card rank-${i + 1}${i === 0 ? ' is-first' : ''}">
              <span class="podium-medal"><span class="svg-ico" style="width:13px;height:13px;">${ICONS.ui(i === 0 ? 'crown' : 'trophy')}</span> #${i + 1}</span>
              <img class="podium-avatar" src="${escapeHtml(u.avatarUrl || '/assets/brand/app-icon.jpg')}" alt="${escapeHtml(u.displayName)}">
              <h3 class="podium-name">${escapeHtml(u.displayName)}</h3>
              <span class="podium-alias">@${escapeHtml(u.alias)}</span>
              <strong class="podium-count">${u.giftsReceived.toLocaleString('es-VE')} reg.</strong>
              <div class="podium-actions">
                <button type="button" class="btn-podium-ghost" data-visit-heart="${escapeHtml(u.alias)}">Perfil</button>
                <button type="button" class="btn-podium-cta" data-quick-gift="${escapeHtml(u.alias)}">Regalar</button>
              </div>
            </article>`
          )
          .join('');
      }

      const tbody = $('#ranking-tbody');
      if (!data.items.length) {
        tbody.innerHTML = `<tr class="rk-empty-row"><td colspan="5" style="text-align:center;color:var(--ink-muted);padding:24px;">No se encontraron participantes.</td></tr>`;
      } else {
        tbody.innerHTML = data.items
          .map(
            (u) => `
            <tr class="rk-row">
              <td class="rk-pos"><strong>${u.isRanked ? `#${u.rankPosition}` : '—'}</strong></td>
              <td class="rk-user">
                <div class="rank-user-cell">
                  <img src="${escapeHtml(u.avatarUrl || '/assets/brand/app-icon.jpg')}" alt="">
                  <div class="rank-user-meta">
                    <strong>${escapeHtml(u.displayName)}</strong>
                    <span class="rank-user-sub">@${escapeHtml(u.alias)} · ${escapeHtml(u.city)}</span>
                  </div>
                </div>
              </td>
              <td class="rk-prog">
                <strong>${u.giftsReceived} / 200</strong>
                <div class="mini-progress"><span style="width:${u.progressPct}%"></span></div>
              </td>
              <td class="rk-fol"><span class="rk-fol-num">${u.followersCount.toLocaleString('es-VE')}</span><span class="rk-fol-lbl"> seg.</span></td>
              <td class="rk-act">
                <div class="rk-btn-row">
                  <button type="button" class="btn-glass-outline btn-xs" data-visit-heart="${escapeHtml(u.alias)}">Ver</button>
                  <button type="button" class="btn-rose btn-xs" data-quick-gift="${escapeHtml(u.alias)}">Regalar</button>
                </div>
              </td>
            </tr>`
          )
          .join('');
      }

      $('#ranking-pagination').innerHTML = `
        <button type="button" class="btn-glass-outline btn-sm" id="btn-rank-prev" ${data.page <= 1 ? 'disabled' : ''}>Anterior</button>
        <span style="font-size:13px;color:var(--ink-muted);">Página ${data.page} de ${data.totalPages} (${data.total.toLocaleString('es-VE')})</span>
        <button type="button" class="btn-glass-outline btn-sm" id="btn-rank-next" ${data.page >= data.totalPages ? 'disabled' : ''}>Siguiente</button>`;

      $('#btn-rank-prev')?.addEventListener('click', () => { if (state.rankingPage > 1) { state.rankingPage--; loadRanking(); } });
      $('#btn-rank-next')?.addEventListener('click', () => { if (state.rankingPage < data.totalPages) { state.rankingPage++; loadRanking(); } });
    } catch (err) { showToast(err.message); }
  }

  let chkAiBusy = false;

  async function generateCheckoutAiMessage(autoSilent = false) {
    const input = $('#chk-message');
    const btn = $('#btn-chk-ai-msg');
    const lbl = $('#btn-chk-ai-label');
    const hint = $('#chk-ai-hint');
    if (!input || chkAiBusy) return;
    chkAiBusy = true;
    if (btn) btn.disabled = true;
    if (lbl) lbl.textContent = 'Creando...';
    try {
      const aliasVal = ($('#chk-recipient')?.value || '').trim().replace(/^@+/, '');
      const res = await requestAiGiftMessage({
        gift: state.checkoutGift,
        tone: state.chkAiTone || 'romantico',
        recipientName: state.checkoutDeliveryMode === 'self_heart' ? (state.me?.displayName || '') : aliasVal ? `@${aliasVal}` : '',
        previousMessage: input.value.trim(),
      });
      if (res?.message) {
        input.value = res.message;
        if (hint) {
          hint.hidden = false;
          hint.textContent =
            res.source === 'gemini-ai'
              ? '✨ Mensaje único creado en vivo por Lati2 IA · Nunca se repite.'
              : '✨ Dedicatoria dinámica Lati2 IA · Toca de nuevo para otra frase.';
        }
        if (!autoSilent) window.Lati2Sound?.tap();
      }
    } catch {
      if (!autoSilent) showToast('No se pudo generar el mensaje en este momento.');
    } finally {
      chkAiBusy = false;
      if (btn) btn.disabled = false;
      if (lbl) lbl.textContent = 'IA Nuevo mensaje';
    }
  }

  function setCheckoutDeliveryMode(mode) {
    const valid = ['send_other', 'keep_inventory', 'self_heart'].includes(mode) ? mode : 'send_other';
    state.checkoutDeliveryMode = valid;
    $$('[data-delivery-mode]').forEach((btn) => {
      const active = btn.dataset.deliveryMode === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    const recField = $('#chk-recipient-field');
    const msgRow = $('#chk-message-row');
    if (recField) recField.hidden = valid !== 'send_other';
    if (msgRow) msgRow.hidden = valid === 'keep_inventory';
    if (valid !== 'keep_inventory' && state.checkoutGift && TEXT_GIFT_SLUGS.has(state.checkoutGift.slug)) {
      const msgEl = $('#chk-message');
      if (msgEl && !msgEl.value.trim()) generateCheckoutAiMessage(true);
    }
    updateCheckoutSummaryAndPayments();
  }

  function renderCheckoutGiftPicker() {
    const grid = $('#chk-picker-grid');
    if (!grid) return;
    $$('#chk-picker-ranges [data-chk-range]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.chkRange === state.chkPickerRange);
    });
    const q = normalizeSearchText(state.chkPickerSearch).trim();
    const list = (state.gifts || [])
      .filter((g) => matchesPriceRange(g.price_usd, state.chkPickerRange))
      .filter((g) => {
        if (!q) return true;
        return normalizeSearchText(`${g.name} ${g.category} ${g.price_usd} ${formatUsd(g.price_usd)}`).includes(q);
      });
    const currentSlug = state.checkoutGift?.slug;
    if (!list.length) {
      grid.innerHTML = '<div class="boutique-empty" style="padding:14px;">Sin coincidencias.</div>';
      return;
    }
    grid.innerHTML = list
      .map((g) => {
        const p = Number(g.price_usd || 0);
        const isVip = p >= 3.75;
        const isSel = g.slug === currentSlug;
        return `
        <button type="button" class="chk-mini-tile ${isVip ? 'is-vip' : ''} ${isSel ? 'is-selected' : ''}" data-pick-chk-gift="${escapeHtml(g.slug)}">
          <span class="chk-mini-emo is-svg-logo" aria-hidden="true">${ICONS.giftLogo(g)}</span>
          <span class="chk-mini-name">${escapeHtml(g.name)}</span>
          <span class="chk-mini-price">$${formatUsd(p)}</span>
        </button>`;
      })
      .join('');
  }

  function openCheckoutForGift(gift, explicitAlias) {
    state.checkoutMode = 'gift';
    state.checkoutGift = gift || state.gifts[0];
    state.checkoutPackage = null;
    state.checkoutCustomUsd = null;
    state.chkPickerRange = 'all';
    state.chkPickerSearch = '';
    state.chkAiTone = state.chkAiTone || 'romantico';
    $('#checkout-dialog-title').textContent = 'Comprar Obsequio';
    $('#checkout-gift-fields').hidden = false;
    const picker = $('#chk-gift-picker');
    if (picker) picker.hidden = true;
    const pickerSearch = $('#chk-picker-search');
    if (pickerSearch) pickerSearch.value = '';

    const targetAlias = explicitAlias || (state.featured && state.featured.alias !== state.me?.alias ? state.featured.alias : 'sofia_bqto');
    $('#chk-recipient').value = targetAlias;

    const unitPrice = Number(state.checkoutGift?.price_usd || 1.0);
    const qtyInput = $('#chk-qty');
    if (qtyInput) qtyInput.value = '1';
    const usdInput = $('#chk-custom-usd');
    if (usdInput) usdInput.value = unitPrice.toFixed(2);

    $('#chk-sender-name').value = state.me?.displayName || '';
    $('#chk-email').value = state.me?.email || '';
    $('#chk-message').value = '';
    $('#chk-anon').checked = false;
    $('#checkout-feedback').textContent = '';
    const aiHint = $('#chk-ai-hint');
    if (aiHint) aiHint.hidden = true;
    $$('[data-ai-tone]').forEach((b) => b.classList.toggle('is-active', b.dataset.aiTone === state.chkAiTone));
    clearSensitiveCardInputs();

    const defaultDelivery =
      !explicitAlias && state.me && state.featured?.alias === state.me.alias ? 'keep_inventory' : 'send_other';
    setCheckoutDeliveryMode(defaultDelivery);
    openDialog('dialog-checkout');

    if (defaultDelivery !== 'keep_inventory' && state.checkoutGift && TEXT_GIFT_SLUGS.has(state.checkoutGift.slug)) {
      generateCheckoutAiMessage(true);
    }
  }

  function openCheckoutForPackage(pkgSlug) {
    if (!state.me) {
      showToast('Inicia sesión o crea tu cuenta gratis para guardar tus paquetes en tu saldo.');
      openAuthDialog('register');
      return;
    }
    const pkg = state.packages.find((p) => p.slug === pkgSlug);
    if (!pkg) return;
    state.checkoutMode = 'package';
    state.checkoutPackage = pkg;
    state.checkoutGift = null;
    state.checkoutCustomUsd = null;
    $('#checkout-dialog-title').textContent = `Comprar ${pkg.name} (-${pkg.discountPct}%)`;
    $('#checkout-gift-fields').hidden = true;
    const picker = $('#chk-gift-picker');
    if (picker) picker.hidden = true;
    $('#checkout-feedback').textContent = '';
    clearSensitiveCardInputs();
    updateCheckoutSummaryAndPayments();
    openDialog('dialog-checkout');
  }

  function updateCheckoutSummaryAndPayments() {
    const rate = state.bcvInfo?.rate || state.settings?.bcvRate || 948.9664;
    let totalUsd = 0;

    if (state.checkoutMode === 'package' && state.checkoutPackage) {
      const pk = state.checkoutPackage;
      totalUsd = pk.priceUsd;
      const totalBs = formatBs(totalUsd * rate);
      $('#checkout-summary-card').innerHTML = `
        <div class="gift-svg-box">${ICONS.gift('diamante-rosa')}</div>
        <div style="flex:1;">
          <strong>${escapeHtml(pk.name)} · ${pk.credits} obsequios</strong>
          <div style="font-size:12px;color:#059669;font-weight:700;">-${pk.discountPct}% · Ahorras $${formatUsd(pk.savingsUsd)}</div>
        </div>
        <div style="text-align:right;font-variant-numeric:tabular-nums;">
          <strong style="font-size:18px;">$${formatUsd(totalUsd)}</strong>
          <div style="font-size:11.5px;color:var(--ink-subtle);">Bs. ${totalBs}</div>
        </div>`;
      $('#checkout-free-callout').hidden = true;
      $('#checkout-credits-callout').hidden = true;
    } else {
      const gift = state.checkoutGift || state.gifts[0];
      if (!gift) return;
      const unitPrice = Number(gift.price_usd || 1.0);
      const qtyInput = $('#chk-qty');
      const usdInput = $('#chk-custom-usd');
      let qty = Math.max(1, Math.min(5000, Math.floor(Number(qtyInput?.value || 1))));
      if (state.checkoutCustomUsd !== null && Number.isFinite(state.checkoutCustomUsd) && state.checkoutCustomUsd >= 1.0) {
        totalUsd = Math.round(state.checkoutCustomUsd * 100) / 100;
        qty = Math.max(1, Math.min(5000, Math.round(totalUsd / Math.max(1.0, unitPrice))));
        if (qtyInput && document.activeElement !== qtyInput) qtyInput.value = String(qty);
      } else {
        totalUsd = Math.round(unitPrice * qty * 100) / 100;
        if (usdInput && document.activeElement !== usdInput) usdInput.value = totalUsd.toFixed(2);
      }

      const totalBs = formatBs(totalUsd * rate);
      const recipient = $('#chk-recipient').value.trim().replace(/^@+/, '');

      const destText =
        state.checkoutDeliveryMode === 'keep_inventory'
          ? 'Se guarda en tu Inventario'
          : state.checkoutDeliveryMode === 'self_heart'
          ? 'Directo a tu propio corazón'
          : `Para @${escapeHtml(recipient)}`;

      const pickerOpen = !$('#chk-gift-picker')?.hidden;
      $('#checkout-summary-card').innerHTML = `
        <div class="gift-svg-box">${renderGiftMedallion(gift, 'md')}</div>
        <div style="flex:1;min-width:0;">
          <strong>${qty} × ${escapeHtml(gift.name)}</strong>
          <div style="font-size:12px;color:var(--ink-muted);">${destText} · $${formatUsd(unitPrice)} c/u</div>
          <button type="button" class="chk-change-gift-btn" id="btn-toggle-chk-picker">${pickerOpen ? 'Ocultar regalos ▴' : 'Cambiar regalo ▾'}</button>
        </div>
        <div style="text-align:right;font-variant-numeric:tabular-nums;">
          <strong style="font-size:18px;">$${formatUsd(totalUsd)}</strong>
          <div style="font-size:11.5px;color:var(--ink-subtle);">Bs. ${totalBs}</div>
        </div>`;

      const isOther = state.checkoutDeliveryMode === 'send_other';
      const isSelf = state.me && state.me.alias === recipient.toLowerCase();
      $('#checkout-free-callout').hidden = !(isOther && state.me?.verified && state.me?.freeGiftAvailable && !isSelf);
      const credits = Number(state.me?.giftCredits || 0);
      const creditsBox = $('#checkout-credits-callout');
      if (state.me && credits >= qty) {
        creditsBox.hidden = false;
        const actionVerb =
          state.checkoutDeliveryMode === 'keep_inventory'
            ? `Guardar ${qty} en inventario`
            : state.checkoutDeliveryMode === 'self_heart'
            ? `Enviar ${qty} a mi corazón`
            : `Enviar ${qty} con mi saldo`;
        $('#credits-callout-title').textContent = `Tienes ${credits} en saldo (${actionVerb})`;
        const creditsBtn = $('#btn-send-with-credits');
        if (creditsBtn) {
          creditsBtn.textContent =
            state.checkoutDeliveryMode === 'keep_inventory'
              ? 'Guardar en inventario'
              : state.checkoutDeliveryMode === 'self_heart'
              ? 'Aplicar a mi corazón'
              : 'Enviar con saldo';
        }
      } else {
        creditsBox.hidden = true;
      }
    }

    const totalBsFormatted = formatBs(totalUsd * rate);
    const totalUsdStr = totalUsd.toFixed(2);
    const pm = state.settings?.pagoMovil || {};
    const pmPhoneRaw = String(pm.phone || '0414-251-3869').replace(/\D/g, '');
    const pmIdRaw = String(pm.documentId || 'V-17440055').replace(/[^0-9]/g, '');
    const pmCopyAll = `${pm.bank || 'Banco de Venezuela (0102)'} | ${pmPhoneRaw} | ${pm.documentId || 'V-17440055'} | Bs. ${totalBsFormatted}`;

    $('#pm-details-box').innerHTML = `
      <div class="detail-line"><span>Monto exacto</span><strong>Bs. ${totalBsFormatted}</strong></div>
      <div class="detail-line"><span>Banco</span><span>${escapeHtml(pm.bank)}</span></div>
      <div class="detail-line"><span>Teléfono</span><span><code>${escapeHtml(pm.phone)}</code> <button type="button" class="link-btn" data-copy-val="${escapeHtml(pmPhoneRaw)}">Copiar</button></span></div>
      <div class="detail-line"><span>Cédula</span><span><code>${escapeHtml(pm.documentId)}</code> <button type="button" class="link-btn" data-copy-val="${escapeHtml(pmIdRaw)}">Copiar</button></span></div>
      <div style="padding-top:4px;border-top:1px dashed rgba(28,25,38,0.1);display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:11px;color:var(--ink-subtle);">Tasa BCV ${formatBs(rate)}</span>
        <button type="button" class="link-btn" data-copy-val="${escapeHtml(pmCopyAll)}">Copiar todo</button>
      </div>`;

    const net = $('#binance-network').value;
    const bin = state.settings?.binance || {};
    const binMinUsd = Number(bin.minUsd || 10);
    const belowBinMin = totalUsd < binMinUsd;
    const addrVal = net === 'BEP20' ? bin.bep20Address : bin.trc20Address;
    const netReady = net === 'BEP20' ? Boolean(bin.bep20Configured) : Boolean(bin.trc20Configured);
    const binRefField = $('#binance-ref-field');
    if (binRefField) binRefField.hidden = !netReady || belowBinMin;
    if (belowBinMin) {
      $('#binance-details-box').innerHTML = `
        <div style="font-size:12px;line-height:1.45;color:var(--ink-muted);">
          <strong style="color:var(--ink);display:block;margin-bottom:4px;">Binance USDT disponible a partir de $${formatUsd(binMinUsd)} USD</strong>
          Tu compra actual es de <strong>$${formatUsd(totalUsd)} USD</strong>. Para evitar comisiones de red en montos pequeños, usa Pago Móvil o sube tu compra a $${formatUsd(binMinUsd)} USD.
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
            ${
              state.checkoutMode === 'gift'
                ? `<button type="button" class="btn-rose btn-sm" data-chk-preset-usd="${binMinUsd}">Subir a $${formatUsd(binMinUsd)} USD</button>`
                : ''
            }
            <button type="button" class="btn-ghost btn-sm" data-pay-method="pago_movil">Pagar en Bs. (Pago Móvil)</button>
          </div>
        </div>`;
    } else if (netReady && addrVal) {
      $('#binance-details-box').innerHTML = `
        <div class="binance-qr-row">
          <img src="/api/qr-wallet?network=${encodeURIComponent(net)}" alt="QR Wallet USDT ${escapeHtml(net)}" class="binance-qr-img" width="84" height="84">
          <div class="binance-qr-meta">
            <div class="detail-line"><span>Total</span><strong>${totalUsdStr} USDT</strong></div>
            <code style="display:block;margin:4px 0 5px;">${escapeHtml(addrVal)}</code>
            <button type="button" class="link-btn" data-copy-val="${escapeHtml(addrVal)}">Copiar wallet ${escapeHtml(net)}</button>
          </div>
        </div>`;
    } else {
      $('#binance-details-box').innerHTML = `
        <div style="font-size:12px;line-height:1.45;color:var(--ink-muted);">
          <strong style="color:var(--ink);display:block;margin-bottom:3px;">Billetera USDT (${escapeHtml(net)}) en activación</strong>
          Aún no se ha vinculado la dirección oficial de depósito para esta red. Usa <strong>Pago Móvil (Bs. BCV)</strong> ahora mismo para completar tu compra de inmediato.
        </div>`;
    }

    const stripeLive = Boolean(state.settings?.stripeEnabled);
    const cardTab = $('#tab-method-card-usd');
    if (cardTab) cardTab.hidden = !stripeLive;
    if (state.checkoutMethod === 'card_usd' && !stripeLive) {
      state.checkoutMethod = 'pago_movil';
      $$('[data-pay-method]').forEach((b) => b.classList.toggle('is-active', b.dataset.payMethod === 'pago_movil'));
    }

    $('#panel-pago-movil').hidden = state.checkoutMethod !== 'pago_movil';
    $('#panel-card-usd').hidden = !stripeLive || state.checkoutMethod !== 'card_usd';
    $('#panel-binance-usdt').hidden = state.checkoutMethod !== 'binance_usdt';

    const submitBtn = $('#btn-submit-checkout');
    const blockedBinance = state.checkoutMethod === 'binance_usdt' && (!netReady || belowBinMin);
    submitBtn.disabled = blockedBinance;
    submitBtn.textContent =
      state.checkoutMethod === 'pago_movil'
        ? `Confirmar Pago Móvil · Bs. ${totalBsFormatted}`
        : state.checkoutMethod === 'binance_usdt'
        ? belowBinMin
          ? `Mínimo $${formatUsd(binMinUsd)} USD para Binance USDT`
          : !netReady
          ? 'Billetera USDT en activación (usa Pago Móvil)'
          : `Confirmar USDT · ${totalUsdStr} USDT`
        : `Pagar con Tarjeta · $${formatUsd(totalUsd)}`;
  }

  function renderFollowersList() {
    const listEl = $('#followers-list');
    if (!listEl) return;
    const q = normalizeSearchText($('#followers-search-input')?.value || '').trim();
    const filtered = (state.followersItems || []).filter((u) => {
      if (!q) return true;
      return normalizeSearchText(`${u.displayName} ${u.alias} ${u.city}`).includes(q);
    });
    if (!filtered.length) {
      listEl.innerHTML = q
        ? '<p class="muted-copy" style="text-align:center;padding:22px 10px;">No hay seguidores que coincidan con tu búsqueda.</p>'
        : '<p class="muted-copy" style="text-align:center;padding:22px 10px;">Aún no hay seguidores registrados en esta lista. Comparte tu corazón para sumar seguidores.</p>';
      return;
    }
    listEl.innerHTML = filtered
      .map(
        (u) => `
        <div class="follower-row">
          <button type="button" class="follower-row-btn" data-follower-goto="${escapeHtml(u.alias)}">
            <img src="${escapeHtml(u.avatarUrl || '/assets/demo/camila.jpg')}" alt="${escapeHtml(u.displayName)}" class="follower-avatar">
            <div class="follower-meta">
              <strong>${escapeHtml(u.displayName)}</strong>
              <span>@${escapeHtml(u.alias)} · ${escapeHtml(u.city)} · ${Number(u.giftsReceived || 0)} regalos</span>
            </div>
          </button>
          ${
            u.isMe
              ? '<span class="store-pill-chip" style="font-size:11px;">Tú</span>'
              : `<button type="button" class="follower-follow-btn ${u.isFollowing ? 'is-following' : ''}" data-follower-toggle="${escapeHtml(u.alias)}">${u.isFollowing ? 'Siguiendo' : 'Seguir'}</button>`
          }
        </div>`
      )
      .join('');
  }

  async function openFollowersDialog(alias) {
    const targetAlias = alias || state.featured?.alias;
    if (!targetAlias) return;
    state.followersDialogAlias = targetAlias;
    const searchInput = $('#followers-search-input');
    if (searchInput) searchInput.value = '';
    $('#followers-dialog-title').textContent = 'Seguidores';
    $('#followers-dialog-sub').textContent = `@${targetAlias} · Cargando...`;
    $('#followers-list').innerHTML = '<p class="muted-copy" style="text-align:center;padding:18px;">Cargando seguidores...</p>';
    openDialog('dialog-followers');
    try {
      const res = await api(`/api/profiles/${encodeURIComponent(targetAlias)}/followers`);
      state.followersItems = res.items || [];
      $('#followers-dialog-sub').textContent = `@${res.alias} · ${Number(res.totalCount || 0).toLocaleString('es-VE')} seguidores (${res.listedCount} activos)`;
      renderFollowersList();
    } catch (err) {
      $('#followers-list').innerHTML = `<p class="muted-copy" style="text-align:center;padding:18px;">${escapeHtml(err.message)}</p>`;
    }
  }

  let pendingRecovery = { identifier: '', channel: 'email', maskedTarget: '', alias: '', sentFrom: '' };

  function openAuthDialog(mode = 'register', payload = '') {
    const regForm = $('#form-register');
    const loginForm = $('#form-login');
    const confirmForm = $('#form-confirm-code');
    const recReqForm = $('#form-recovery-request');
    const recVerForm = $('#form-recovery-verify');
    const tabs = $('#auth-mode-tabs');
    ['#reg-feedback', '#login-feedback', '#confirm-feedback', '#rec-req-feedback', '#rec-ver-feedback'].forEach((s) => {
      const el = $(s);
      if (el) el.textContent = '';
    });

    if (regForm) regForm.hidden = true;
    if (loginForm) loginForm.hidden = true;
    if (confirmForm) confirmForm.hidden = true;
    if (recReqForm) recReqForm.hidden = true;
    if (recVerForm) recVerForm.hidden = true;

    if (mode === 'confirm') {
      const demoCode = typeof payload === 'string' ? payload : '';
      tabs.hidden = true;
      if (confirmForm) confirmForm.hidden = false;
      $('#auth-dialog-title').textContent = 'Confirma tu cuenta';
      $('#confirm-notice-box').innerHTML = demoCode
        ? `Código enviado desde <strong>${escapeHtml(state.settings?.mailFromAddress || 'notificaciones@lati2.app')}</strong>.<br><strong>Código de verificación:</strong> <code style="font-size:16px;">${escapeHtml(demoCode)}</code>`
        : 'Revisa tu correo o el Buzón de Notificaciones arriba.';
      if (demoCode) $('#confirm-code-input').value = demoCode;
    } else if (mode === 'recover-request') {
      tabs.hidden = true;
      if (recReqForm) recReqForm.hidden = false;
      $('#auth-dialog-title').textContent = 'Recuperar tu perfil';
      const loginId = $('#login-identifier')?.value?.trim();
      const recInput = $('#rec-identifier');
      if (recInput && !recInput.value && loginId) recInput.value = loginId;
    } else if (mode === 'recover-verify') {
      const info = typeof payload === 'object' && payload ? payload : pendingRecovery;
      tabs.hidden = true;
      if (recVerForm) recVerForm.hidden = false;
      $('#auth-dialog-title').textContent = 'Ingresa tu código';
      const viaLabel = info.channel === 'sms' ? 'mensaje de texto (SMS)' : 'correo electrónico';
      const targetTxt = info.maskedTarget ? ` (${escapeHtml(info.maskedTarget)})` : '';
      const fromTxt = info.sentFrom
        ? ` desde <strong>${escapeHtml(info.sentFrom)}</strong>`
        : ` desde <strong>${escapeHtml(state.settings?.mailFromAddress || 'notificaciones@lati2.app')}</strong>`;
      $('#rec-verify-notice').innerHTML = `Enviamos un código confidencial de 6 dígitos por <strong>${viaLabel}</strong>${info.channel === 'email' ? fromTxt : ''} a tu cuenta registrada${targetTxt}. Revisa tu bandeja de entrada o spam (válido por 15 min).<br><small style="opacity:.85;">🛡️ Por seguridad, este código nunca se muestra dentro de la app.</small>`;
      const codeInput = $('#rec-code');
      if (codeInput) codeInput.value = '';
      const pwInput = $('#rec-new-password');
      if (pwInput) pwInput.value = '';
    } else {
      tabs.hidden = false;
      if (regForm) regForm.hidden = mode !== 'register';
      if (loginForm) loginForm.hidden = mode !== 'login';
      $('#auth-dialog-title').textContent = mode === 'register' ? 'Únete a Lati2 y recibe 1 regalo gratis' : 'Inicia sesión en Lati2';
      $$('[data-auth-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.authMode === mode));
    }
    openDialog('dialog-auth');
  }

  // 9:16 Shareable Story Card with Liquid Glass Aesthetic + Lati2 Mascot + Real Scannable Direct-Gift QR!
  async function generateStoryCard({ silent = false } = {}) {
    const p = state.featured;
    if (!p) return;
    if (!silent) openDialog('dialog-story');
    const canvas = $('#story-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    const loadImg = (src) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    // Dynamic vibrant theme palettes
    const activeTheme = document.documentElement.dataset.theme || 'femenino';
    const PALETTES = {
      femenino: {
        bg1: '#1A0B1E', bg2: '#3B0D3C', bg3: '#7C1549',
        orb1: '#FF3D8B', orb2: '#FF7A59', orb3: '#A855F7',
        accent1: '#FF2E7E', accent2: '#FF7B54', accentGlow: 'rgba(255, 46, 126, 0.55)',
        liquidTop: '#FF5EA3', liquidMid: '#E11D6D', liquidBot: '#9B0F50',
        pillBg: 'rgba(255, 46, 126, 0.24)', pillText: '#FFD1E6',
      },
      masculino: {
        bg1: '#071326', bg2: '#0E244D', bg3: '#143B7B',
        orb1: '#2563EB', orb2: '#06B6D4', orb3: '#6366F1',
        accent1: '#3B82F6', accent2: '#06B6D4', accentGlow: 'rgba(56, 189, 248, 0.52)',
        liquidTop: '#38BDF8', liquidMid: '#2563EB', liquidBot: '#1E3A8A',
        pillBg: 'rgba(56, 189, 248, 0.22)', pillText: '#BAE6FD',
      },
      lavanda: {
        bg1: '#140B29', bg2: '#2B1156', bg3: '#53198F',
        orb1: '#A855F7', orb2: '#EC4899', orb3: '#38BDF8',
        accent1: '#A855F7', accent2: '#EC4899', accentGlow: 'rgba(168, 85, 247, 0.55)',
        liquidTop: '#C084FC', liquidMid: '#9333EA', liquidBot: '#581C87',
        pillBg: 'rgba(192, 132, 252, 0.24)', pillText: '#F3E8FF',
      },
      esmeralda: {
        bg1: '#061B1A', bg2: '#0B3532', bg3: '#0E584E',
        orb1: '#10B981', orb2: '#06B6D4', orb3: '#F59E0B',
        accent1: '#10B981', accent2: '#06B6D4', accentGlow: 'rgba(16, 185, 129, 0.52)',
        liquidTop: '#34D399', liquidMid: '#059669', liquidBot: '#065F46',
        pillBg: 'rgba(52, 211, 153, 0.22)', pillText: '#D1FAE5',
      },
    };
    const pal = PALETTES[activeTheme] || PALETTES.femenino;

    // 1. Vibrant Deep Mesh Backdrop + Luminous Neon Aurora Orbs
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, pal.bg1);
    bg.addColorStop(0.52, pal.bg2);
    bg.addColorStop(1, pal.bg3);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const drawOrb = (x, y, r, color, alpha) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawOrb(W * 0.14, H * 0.12, 250, pal.orb1, 0.62);
    drawOrb(W * 0.88, H * 0.28, 240, pal.orb2, 0.5);
    drawOrb(W * 0.5, H * 0.56, 270, pal.orb1, 0.42);
    drawOrb(W * 0.15, H * 0.86, 220, pal.orb3, 0.45);
    drawOrb(W * 0.85, H * 0.9, 230, pal.orb2, 0.48);

    // Subtle dynamic diagonal kinetic light beams
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#FFFFFF';
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.42);
    ctx.fillRect(-420, -280, 900, 38);
    ctx.fillRect(-420, 120, 900, 22);
    ctx.restore();

    // Dynamic ECG Heartbeat Line across the mid background
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 466);
    ctx.lineTo(92, 466);
    ctx.lineTo(114, 434);
    ctx.lineTo(134, 498);
    ctx.lineTo(156, 412);
    ctx.lineTo(176, 484);
    ctx.lineTo(196, 466);
    ctx.lineTo(344, 466);
    ctx.lineTo(364, 438);
    ctx.lineTo(384, 494);
    ctx.lineTo(404, 420);
    ctx.lineTo(424, 480);
    ctx.lineTo(444, 466);
    ctx.lineTo(W, 466);
    ctx.stroke();
    ctx.restore();

    // Floating luminous sparkles
    const sparkles = [
      [66, 178, 3.2], [472, 162, 4], [456, 336, 2.8], [76, 372, 3.5],
      [482, 540, 3.6], [62, 588, 2.8], [468, 704, 3.2], [86, 730, 3],
    ];
    ctx.save();
    for (const [sx, sy, sr] of sparkles) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. Modern Frosted Dark-Glass Main Frame with Gradient Rim
    ctx.save();
    ctx.fillStyle = 'rgba(18, 14, 30, 0.46)';
    ctx.beginPath();
    ctx.roundRect(24, 26, W - 48, H - 52, 36);
    ctx.fill();
    const borderGrad = ctx.createLinearGradient(24, 26, W - 24, H - 26);
    borderGrad.addColorStop(0, 'rgba(255,255,255,0.52)');
    borderGrad.addColorStop(0.5, pal.accent1);
    borderGrad.addColorStop(1, 'rgba(255,255,255,0.42)');
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    // 3. Top Header Bar: Mascot Brand Lockup + Live Top Latidos Pill
    try {
      const mascot = await loadImg('/assets/brand/mascot-icon.jpg');
      ctx.save();
      ctx.beginPath();
      ctx.arc(76, 78, 24, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(mascot, 52, 54, 48, 48);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(76, 78, 24, 0, Math.PI * 2);
      ctx.stroke();
    } catch { /* ignore */ }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 22px "DM Sans", -apple-system, sans-serif';
    ctx.fillText('Lati2', 112, 76);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 12.5px "DM Sans", -apple-system, sans-serif';
    ctx.fillText('Top Latidos · Sin fronteras', 112, 95);

    // Live badge top-right
    ctx.save();
    ctx.fillStyle = pal.pillBg;
    ctx.beginPath();
    ctx.roundRect(W - 164, 58, 120, 34, 17);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.arc(W - 144, 75, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 12px "DM Sans", -apple-system, sans-serif';
    ctx.fillText('EN VIVO', W - 132, 79);
    ctx.restore();

    // 4. Hero Circular Avatar with Vibrant Glowing Story Ring
    const avY = 178;
    ctx.save();
    ctx.shadowColor = pal.accentGlow;
    ctx.shadowBlur = 28;
    const ringGrad = ctx.createLinearGradient(W / 2 - 64, avY - 64, W / 2 + 64, avY + 64);
    ringGrad.addColorStop(0, pal.accent1);
    ringGrad.addColorStop(0.5, '#FDE047');
    ringGrad.addColorStop(1, pal.accent2);
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(W / 2, avY, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    try {
      const img = await loadImg(p.avatarUrl || '/assets/brand/app-icon.jpg');
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, avY, 52, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(img, W / 2 - 52, avY - 52, 104, 104);
      ctx.restore();
    } catch { /* ignore */ }

    // Owner Name & Vibrant Alias Pill
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px "DM Sans", -apple-system, sans-serif';
    ctx.fillText(String(p.displayName || '').slice(0, 22), W / 2, 276);

    const aliasText = `@${p.alias} · ${p.city || 'Sin fronteras'}`;
    ctx.font = '700 16px "DM Sans", -apple-system, sans-serif';
    const aliasW = Math.min(W - 96, ctx.measureText(aliasText).width + 34);
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.roundRect(W / 2 - aliasW / 2, 290, aliasW, 32, 16);
    ctx.fill();
    ctx.fillStyle = pal.pillText;
    ctx.fillText(aliasText, W / 2, 311);
    ctx.restore();

    // 5. 3D Luminous Liquid Heart with Wave Surface & Glass Specular Sheen
    const drawHeart = (cx, cy, s) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 90 * s);
      ctx.bezierCurveTo(cx - 120 * s, cy + 15 * s, cx - 135 * s, cy - 85 * s, cx - 55 * s, cy - 105 * s);
      ctx.bezierCurveTo(cx - 18 * s, cy - 115 * s, cx, cy - 78 * s, cx, cy - 60 * s);
      ctx.bezierCurveTo(cx, cy - 78 * s, cx + 18 * s, cy - 115 * s, cx + 55 * s, cy - 105 * s);
      ctx.bezierCurveTo(cx + 135 * s, cy - 85 * s, cx + 120 * s, cy + 15 * s, cx, cy + 90 * s);
      ctx.closePath();
    };
    const cx = W / 2;
    const cy = 460;
    const pct = Math.min(1, Math.max(0.08, p.giftsReceived / 200));
    const fillTopY = cy + 90 - pct * 195;

    // Outer neon heart glow
    ctx.save();
    ctx.shadowColor = pal.accentGlow;
    ctx.shadowBlur = 42;
    drawHeart(cx, cy, 1.02);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();
    ctx.restore();

    // Inner clipped liquid with curved wave & bubbles
    ctx.save();
    drawHeart(cx, cy, 1.02);
    ctx.clip();

    const liqBack = ctx.createLinearGradient(cx, cy - 105, cx, cy + 95);
    liqBack.addColorStop(0, pal.liquidTop);
    liqBack.addColorStop(0.55, pal.liquidMid);
    liqBack.addColorStop(1, pal.liquidBot);
    ctx.fillStyle = liqBack;
    ctx.beginPath();
    ctx.moveTo(cx - 160, fillTopY + 8);
    ctx.quadraticCurveTo(cx - 60, fillTopY - 12, cx, fillTopY + 4);
    ctx.quadraticCurveTo(cx + 65, fillTopY + 18, cx + 160, fillTopY - 6);
    ctx.lineTo(cx + 160, cy + 140);
    ctx.lineTo(cx - 160, cy + 140);
    ctx.closePath();
    ctx.fill();

    // Glowing crest highlight on wave
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 140, fillTopY + 8);
    ctx.quadraticCurveTo(cx - 60, fillTopY - 12, cx, fillTopY + 4);
    ctx.quadraticCurveTo(cx + 65, fillTopY + 18, cx + 140, fillTopY - 6);
    ctx.stroke();

    // Floating liquid bubbles
    const bubbles = [
      [cx - 38, Math.max(fillTopY + 24, cy + 18), 5],
      [cx + 32, Math.max(fillTopY + 34, cy + 40), 3.8],
      [cx + 6, Math.max(fillTopY + 18, cy + 56), 4.4],
    ];
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (const [bx, by, br] of bubbles) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Specular 3D glass highlight on upper-left lobe
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.ellipse(cx - 56, cy - 58, 28, 13, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp luminous heart outline
    ctx.save();
    drawHeart(cx, cy, 1.02);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // 6. Bold Counter + Dynamic Gradient Progress Bar
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 48px "DM Sans", -apple-system, sans-serif';
    ctx.fillText(`${p.giftsReceived} / 200`, W / 2, 608);

    // Sleek glowing progress track
    const barX = 76;
    const barY = 624;
    const barW = W - 152;
    const barH = 12;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 6);
    ctx.fill();
    const fillGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    fillGrad.addColorStop(0, pal.accent1);
    fillGrad.addColorStop(1, pal.accent2);
    ctx.fillStyle = fillGrad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(24, barW * pct), barH, 6);
    ctx.fill();
    ctx.restore();

    const statusCopy = p.isRanked
      ? `👑 Puesto #${p.rankPosition} en el Top Latidos`
      : `🔥 Faltan ${p.remainingToRank} regalos para el Top Latidos`;
    ctx.fillStyle = pal.pillText;
    ctx.font = '700 17px "DM Sans", -apple-system, sans-serif';
    ctx.fillText(statusCopy, W / 2, 664);

    // 7. Modern Floating QR Dock Card (Left QR + Right Direct Callout)
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.roundRect(52, 690, W - 104, 134, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    try {
      const qrImg = await loadImg(`/api/qr?alias=${encodeURIComponent(p.alias)}`);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(68, 704, 106, 106, 16);
      ctx.fill();
      ctx.drawImage(qrImg, 74, 710, 94, 94);
    } catch { /* ignore */ }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 19px "DM Sans", -apple-system, sans-serif';
    ctx.fillText('¡Haz latir mi corazón!', 192, 742);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '500 14px "DM Sans", -apple-system, sans-serif';
    ctx.fillText('Escanea el código QR o toca', 192, 768);
    ctx.fillText('el enlace para regalar ahora.', 192, 788);

    // 8. Vibrant Gradient CTA Pill at Bottom
    ctx.save();
    ctx.shadowColor = pal.accentGlow;
    ctx.shadowBlur = 22;
    const ctaGrad = ctx.createLinearGradient(52, 842, W - 52, 898);
    ctaGrad.addColorStop(0, pal.accent1);
    ctaGrad.addColorStop(1, pal.accent2);
    ctx.fillStyle = ctaGrad;
    ctx.beginPath();
    ctx.roundRect(52, 842, W - 104, 56, 28);
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 18px "DM Sans", -apple-system, sans-serif';
    ctx.fillText(`❤️  Enviar Regalo a @${p.alias}`, W / 2, 876);

    const cleanHost = window.location.host || 'lati2-production.up.railway.app';
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '700 12.5px "DM Sans", -apple-system, sans-serif';
    ctx.fillText(`${cleanHost}/u/${p.alias}`, W / 2, 922);
    canvas.dataset.renderedAlias = p.alias;
  }

  function setNotifTab(tabName) {
    const isEmails = tabName === 'emails';
    const actPane = $('#notif-pane-activity');
    const emPane = $('#notif-pane-emails');
    if (actPane) actPane.hidden = isEmails;
    if (emPane) emPane.hidden = !isEmails;
    $$('[data-notif-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.notifTab === (isEmails ? 'emails' : 'activity')));
  }

  async function openOutboxDialog(defaultTab = 'activity') {
    openDialog('dialog-outbox');
    syncPushCardStatus();
    setNotifTab(defaultTab);
    $('#outbox-from-label').textContent = state.settings?.mailFromAddress || 'notificaciones@lati2.app';

    const actList = $('#notif-pane-activity');
    if (actList) {
      if (!state.me) {
        actList.innerHTML = '<p class="muted-copy" style="padding:10px 2px;">Inicia sesión para recibir notificaciones de nuevos seguidores, regalos, likes y comentarios.</p>';
      } else {
        actList.innerHTML = '<p class="muted-copy">Cargando actividad...</p>';
        try {
          const res = await api('/api/notifications');
          updateNotificationBadge(res.unreadCount || 0);
          const items = res.items || [];
          actList.innerHTML = items.length
            ? items
                .map(
                  (n) => `
                  <article class="notif-item ${n.is_read ? '' : 'is-unread'}" data-notif-type="${escapeHtml(n.type || '')}" ${n.actor_alias ? `data-notif-goto="${escapeHtml(n.actor_alias)}"` : ''}>
                    ${n.is_read ? '' : '<span class="notif-dot-unread" aria-hidden="true"></span>'}
                    <div class="notif-item-body">
                      <strong>${escapeHtml(n.title)}</strong>
                      ${n.body ? `<p>${escapeHtml(n.body)}</p>` : ''}
                      <small>${escapeHtml(n.created_at || '')}</small>
                    </div>
                  </article>`
                )
                .join('')
            : '<p class="muted-copy" style="padding:10px 2px;">Aún no tienes notificaciones. Comparte tu corazón para empezar a recibir seguidores y regalos.</p>';
        } catch (err) {
          actList.innerHTML = `<p class="muted-copy">${escapeHtml(err.message)}</p>`;
        }
      }
    }

    const list = $('#outbox-list');
    if (list) {
      list.innerHTML = '<p class="muted-copy">Cargando...</p>';
      try {
        const { emails } = await api('/api/emails/outbox');
        list.innerHTML = emails.length
          ? emails
              .map(
                (m) => `
                <article class="email-item">
                  <div class="email-meta"><strong>De:</strong> ${escapeHtml(m.from_address)}${m.to_address ? ` · <strong>Para:</strong> ${escapeHtml(m.to_address)}` : ''}</div>
                  <div class="email-subject">${escapeHtml(m.subject)}</div>
                  <div class="email-preview">${escapeHtml(m.text_body)}</div>
                </article>`
              )
              .join('')
          : '<p class="muted-copy">Sin correos todavía.</p>';
      } catch (err) {
        list.innerHTML = `<p class="muted-copy">${escapeHtml(err.message)}</p>`;
      }
    }
  }

  async function loadAdminOverview() {
    if (!state.me?.isAdmin) return;
    try {
      const data = await api('/api/admin/overview');
      const s = data.settings;
      $('#adm-brand').value = s.brandName;
      $('#adm-rate').value = data.bcvInfo?.rate || s.bcvRate;
      $('#adm-pm-bank').value = s.pagoMovilBank;
      $('#adm-pm-phone').value = s.pagoMovilPhone;
      $('#adm-pm-id').value = s.pagoMovilId;
      $('#adm-pm-holder').value = s.pagoMovilHolder;
      $('#adm-trc20').value = s.binanceTrc20;
      $('#adm-bep20').value = s.binanceBep20;
      $('#adm-mail-from').value = s.mailFromAddress;
      const supEmailEl = $('#adm-support-email');
      if (supEmailEl) supEmailEl.value = s.supportNotifyEmail || '';

      const sec = data.security;
      const badge = $('#sec-integrity-badge');
      badge.textContent = sec.integrity.ok
        ? `Íntegro (${sec.integrity.checkedCount}/${sec.integrity.checkedCount} SHA-256)`
        : `${sec.integrity.tampered.length} alterado(s)`;
      badge.classList.toggle('is-alert', !sec.integrity.ok);

      $('#admin-metrics').innerHTML = `
        <div class="metric-box"><span>Tasa Oficial BCV</span><strong>Bs. ${formatBs(data.bcvInfo?.rate)}</strong></div>
        <div class="metric-box"><span>Ingresos aprobados</span><strong>$${formatUsd(data.totals.revenue_usd || 0)} USD</strong></div>
        <div class="metric-box"><span>Pendientes</span><strong>${data.totals.pending_count || 0}</strong></div>
        <div class="metric-box"><span>Drive Backup</span><strong style="font-size:15px;">${data.drive.connected ? 'Conectado' : 'Sin conexión'}</strong></div>`;

      const agent = data.paymentAgent || {};
      $('#agent-status-pill').textContent = `Blockchain ON · Gemini Vision ${agent.geminiVisionEnabled ? 'ON' : 'OFF'}`;
      $('#agent-verifications-list').innerHTML = (agent.recentVerifications || [])
        .map(
          (v) => `
          <div class="sec-log-item">
            <div><span class="sec-sev ${v.auto_approved ? 'OK' : 'HIGH'}">${escapeHtml(v.verdict)}</span><strong>${escapeHtml(v.order_code)}</strong> (${escapeHtml(v.method)})</div>
            <div style="color:var(--ink-muted);margin-top:2px;">${escapeHtml(v.reasoning)}</div>
          </div>`
        )
        .join('') || '<p class="muted-copy">El Agente IA registrará aquí cada verificación.</p>';

      $('#sec-audits-list').innerHTML = (sec.audits || [])
        .map(
          (a) => `
          <div class="sec-log-item">
            <div><span class="sec-sev ${a.integrity_ok ? 'OK' : 'CRITICAL'}">${a.integrity_ok ? 'ÍNTEGRO' : 'ALERTA'}</span><strong>${escapeHtml(a.trigger_type)}</strong></div>
            <div style="color:var(--ink-muted);">Hallazgos: ${a.issues_found} · Reparados: ${a.issues_fixed}</div>
          </div>`
        )
        .join('') || '<p class="muted-copy">Sin auditorías.</p>';

      $('#sec-events-list').innerHTML = (sec.events || [])
        .map(
          (ev) => `
          <div class="sec-log-item">
            <div><span class="sec-sev ${escapeHtml(ev.severity)}">${escapeHtml(ev.severity)}</span><strong>${escapeHtml(ev.event_type)}</strong></div>
            <div style="color:var(--ink-muted);">${escapeHtml(ev.detail)}</div>
          </div>`
        )
        .join('') || '<p class="muted-copy">0 intentos de intrusión.</p>';

      $('#admin-orders-list').innerHTML = (data.payments || [])
        .map(
          (o) => `
          <div class="order-row">
            <div class="order-row-top">
              <strong>${escapeHtml(o.order_code)} · ${o.quantity}x ${escapeHtml(o.item_name)}</strong>
              <span class="order-status ${escapeHtml(o.status)}">${escapeHtml(o.status)}</span>
            </div>
            <div>Método: <strong>${escapeHtml(o.method)}</strong> · Total: <strong>$${formatUsd(o.amount_usd)} USD</strong>${o.method === 'pago_movil' ? ` (Bs. ${formatBs(o.amount_bs)})` : ''} · Ref: <code>${escapeHtml(o.reference_code)}</code></div>
            ${
              o.status === 'pending'
                ? `<div class="order-actions">
                    <button type="button" class="btn-rose btn-sm" data-approve-pay="${o.id}">Aprobar</button>
                    <button type="button" class="btn-glass-outline btn-sm" data-reject-pay="${o.id}">Rechazar</button>
                  </div>`
                : ''
            }
          </div>`
        )
        .join('') || '<p class="muted-copy">No hay órdenes.</p>';

      loadAdminSupport();
    } catch (err) { showToast(err.message); }
  }

  async function loadAdminSupport() {
    if (!state.me?.isAdmin) return;
    const box = $('#admin-support-list');
    if (!box) return;
    try {
      const { threads } = await api('/api/admin/support');
      if (!threads || !threads.length) {
        box.innerHTML = '<p class="muted-copy">Sin conversaciones de soporte abiertas.</p>';
        return;
      }
      box.innerHTML = threads
        .map((t) => {
          const msgsHtml = (t.messages || [])
            .slice(-6)
            .map(
              (m) => `
              <div class="adm-sup-msg is-${escapeHtml(m.sender_role)}">
                <span class="adm-sup-who">${m.sender_role === 'user' ? `@${escapeHtml(t.alias)}` : m.sender_role === 'support' ? 'Soporte Lati2' : 'Sistema'}</span>
                <span>${escapeHtml(m.body)}</span>
              </div>`
            )
            .join('');
          return `
            <div class="adm-sup-thread">
              <div class="adm-sup-head">
                <div>
                  <strong>${escapeHtml(t.displayName)}</strong>
                  <span>@${escapeHtml(t.alias)} · ${escapeHtml(t.email)}</span>
                </div>
                ${Number(t.unreadCount || 0) > 0 ? `<span class="adm-sup-unread">${t.unreadCount} nuevo(s)</span>` : '<span class="adm-sup-ok">Respondido</span>'}
              </div>
              <div class="adm-sup-msgs">${msgsHtml}</div>
              <form class="adm-sup-reply-form" data-adm-sup-uid="${t.userId}">
                <input type="text" name="body" maxlength="800" placeholder="Responder en tiempo real a @${escapeHtml(t.alias)}..." required>
                <button type="submit" class="btn-rose btn-xs">Responder</button>
              </form>
            </div>`;
        })
        .join('');
    } catch (err) {
      box.innerHTML = `<p class="muted-copy">${escapeHtml(err.message)}</p>`;
    }
  }

  const BOOT_CACHE_KEY = 'lati2_boot_v12';

  async function loadProfileByAlias(alias, switchToHeart = true) {
    try {
      const clean = String(alias || '').trim().toLowerCase();
      if (clean && String(state.featured?.alias || '').toLowerCase() !== clean) {
        state.galleryTab = 'all';
      }
      // Zero-lag optimistic switch when returning to your own profile
      if (state.me && clean === String(state.me.alias || '').toLowerCase() && switchToHeart) {
        if (!state.featured || state.featured.alias !== state.me.alias) {
          state.featured = { ...state.me, canSeeGiftSenders: true, recentGifts: state.featured?.recentGifts || [] };
        }
        renderHeartProfile();
        renderSpotlightChips();
        state.viewingExplicitProfile = true;
        setActiveView('heart', { forceHeart: true });
      }

      const res = await api(`/api/profiles/${encodeURIComponent(alias)}`);
      state.featured = res.profile;
      state.photoMeta = res.photoMeta || {};
      renderHeartProfile();
      renderSpotlightChips();
      if (!res.photoMeta) fetchPhotoMetaForFeatured();
      if (switchToHeart) {
        state.viewingExplicitProfile = true;
        setActiveView('heart', { forceHeart: true });
      }
    } catch (err) { showToast(err.message); }
  }

  async function syncBcvRateLive() {
    try {
      const res = await api('/api/bcv/sync', { method: 'POST' });
      state.bcvInfo = res.bcvInfo;
      if (state.settings) state.settings.bcvRate = res.bcvInfo.rate;
      renderPackagesAndStore();
      if ($('#dialog-checkout').open) updateCheckoutSummaryAndPayments();
      showToast(`Tasa oficial BCV actualizada: Bs. ${formatBs(res.bcvInfo.rate)} / USD`);
    } catch (err) { showToast(err.message); }
  }

  function applyBootstrapPayload(data, { aliasParam, isDescargarPath, autoGift, fromCache = false }) {
    if (!data || !data.brand) return;
    state.brand = data.brand;
    state.packages = data.packages || [];
    state.settings = data.settings;
    state.bcvInfo = data.settings?.bcvInfo || { rate: data.settings?.bcvRate || 948.9664 };
    state.stats = data.stats || state.stats;
    state.gifts = data.gifts || [];
    state.me = data.me || null;
    if (!fromCache) {
      if (data.sessionToken) saveSessionToken(data.sessionToken);
      else if (!data.me) clearSessionToken();
    }
    state.inventory = data.inventory || [];
    state.inventoryTotal = Number(data.inventoryTotal || 0);
    state.pendingInventory = data.pendingInventory || [];
    state.pendingInventoryTotal = Number(data.pendingInventoryTotal || 0);
    state.blockedUsersCount = Number(data.blockedUsersCount || 0);
    updateNotificationBadge(data.unreadNotifications || 0);
    updateDmBadge(data.unreadDmCount || 0);
    if (!fromCache && data.featuredBlocked) {
      showToast('Este perfil no está disponible debido a un bloqueo activo.');
    }

    // ALWAYS ensure a logged-in user without an explicit /u/:alias link lands directly on THEIR OWN profile!
    if (state.me && !aliasParam) {
      state.featured = data.featuredProfile?.alias === state.me.alias ? data.featuredProfile : state.me;
    } else {
      state.featured = data.featuredProfile;
    }
    state.photoMeta = data.featuredPhotoMeta || {};
    if (Array.isArray(data.spotlightUsers) && data.spotlightUsers.length) {
      state.spotlightUsers = data.spotlightUsers;
    }

    const brandEl = $('#brand-name-text');
    if (brandEl) brandEl.textContent = 'Top Latidos';
    document.title = `${state.brand.name} — Llena tu Corazón y Conquista el Top Latidos`;
    const capPill = $('#ranking-capacity-pill');
    if (capPill && state.stats?.totalUsers != null) {
      capPill.textContent = `● En vivo · ${state.stats.totalUsers.toLocaleString('es-VE')} corazones`;
    }

    renderAuthChrome();
    renderHeartProfile();
    renderSpotlightChips();
    renderPackagesAndStore();

    // Never kick the user out of Chat / Store / Feed / Ranking / Profile if they already navigated there while bootstrap was in flight!
    const alreadyInOtherView =
      !fromCache &&
      !aliasParam &&
      !isDescargarPath &&
      state.me &&
      ['chat', 'store', 'feed', 'ranking', 'profile'].includes(state.activeView);

    if (alreadyInOtherView) {
      if (state.activeView === 'chat' && typeof window.__lati2RefreshDm === 'function') {
        window.__lati2RefreshDm();
      }
    } else if (aliasParam) {
      state.viewingExplicitProfile = true;
      setActiveView('heart', { forceHeart: true });
    } else if (isDescargarPath || !state.me) {
      state.viewingExplicitProfile = false;
      setActiveView('landing');
    } else {
      state.viewingExplicitProfile = true;
      setActiveView('heart', { forceHeart: true });
    }

    if (!fromCache && autoGift && state.featured) {
      setTimeout(() => {
        openCheckoutForGift(state.gifts[0], state.featured.alias);
      }, 280);
    }
  }

  async function bootstrap({ forceOwnProfile = false } = {}) {
    const pathMatch = !forceOwnProfile ? window.location.pathname.match(/^\/u\/([^/]+)/i) : null;
    const aliasParam = pathMatch ? decodeURIComponent(pathMatch[1]) : '';
    const isDescargarPath = !forceOwnProfile && /^\/descargar\/?$/i.test(window.location.pathname);
    const urlParams = new URLSearchParams(window.location.search);
    const autoGift = urlParams.get('regalar') === '1';
    const qs = aliasParam ? `?alias=${encodeURIComponent(aliasParam)}` : '';

    // 1. Instant <20ms hydration from local cache while fresh server payload loads
    if (!aliasParam && !isDescargarPath && !forceOwnProfile) {
      try {
        const raw = localStorage.getItem(BOOT_CACHE_KEY);
        if (raw) {
          const cached = JSON.parse(raw);
          if (cached?.brand && Array.isArray(cached.gifts) && cached.gifts.length) {
            applyBootstrapPayload(cached, { aliasParam, isDescargarPath, autoGift: false, fromCache: true });
          }
        }
      } catch { /* ignore stale cache */ }
    }

    // 2. Single-roundtrip live fetch (includes spotlightUsers + featuredPhotoMeta — zero waterfall!)
    const data = await api(`/api/bootstrap${qs}`);
    applyBootstrapPayload(data, { aliasParam, isDescargarPath, autoGift, fromCache: false });

    // 3. Persist snapshot for instant next startup
    if (!aliasParam && !isDescargarPath) {
      try {
        localStorage.setItem(BOOT_CACHE_KEY, JSON.stringify(data));
      } catch { /* quota ok */ }
    }
  }

  function bindEvents() {
    // Clicking the brand logo in header always returns logged-in user cleanly to their own profile (or landing for guests)
    $('#nav-brand')?.addEventListener('click', (e) => {
      e.preventDefault();
      window.Lati2Sound?.tap();
      if (state.me) {
        if (window.location.pathname !== '/') window.history.replaceState({}, '', '/');
        loadProfileByAlias(state.me.alias, true);
      } else {
        state.viewingExplicitProfile = false;
        setActiveView('landing');
      }
    });

    $('#btn-back-to-my-profile')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (state.me) {
        if (window.location.pathname !== '/') window.history.replaceState({}, '', '/');
        loadProfileByAlias(state.me.alias, true);
      }
    });

    $('#btn-gallery-upload-inline')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (!state.me) { openAuthDialog('register'); return; }
      openMediaComposer(state.galleryTab === 'reels' ? 'reel' : 'photo');
    });

    $('#dialog-lightbox')?.addEventListener('close', () => {
      const vid = $('#lightbox-video');
      if (vid) {
        try { vid.pause(); } catch { /* ok */ }
        vid.currentTime = 0;
      }
      const editForm = $('#pv-caption-edit-form');
      if (editForm) editForm.hidden = true;
    });

    // Owner-only: Add or edit description directly on any photo or video inside lightbox
    $('#btn-pv-edit-caption')?.addEventListener('click', () => {
      if (!state.activePhoto || !state.me) return;
      const form = $('#pv-caption-edit-form');
      const input = $('#pv-caption-edit-input');
      const capEl = $('#pv-post-caption');
      if (!form || !input) return;
      window.Lati2Sound?.tap();
      const curMeta = state.photoMeta?.[state.activePhoto.photoUrl] || {};
      input.value = String(curMeta.caption || '');
      form.hidden = false;
      if (capEl) capEl.hidden = true;
      input.focus();
    });

    $('#btn-pv-caption-cancel')?.addEventListener('click', () => {
      const form = $('#pv-caption-edit-form');
      const capEl = $('#pv-post-caption');
      if (form) form.hidden = true;
      if (capEl && capEl.textContent.trim()) capEl.hidden = false;
    });

    $('#pv-caption-edit-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.activePhoto || !state.me) return;
      const input = $('#pv-caption-edit-input');
      const saveBtn = $('#btn-pv-caption-save');
      const caption = String(input?.value || '').trim().slice(0, 400);
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Guardando...';
      }
      try {
        const res = await api('/api/profile/gallery/meta', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ photoUrl: state.activePhoto.photoUrl, caption }),
        });
        if (res.photoMeta) {
          state.photoMeta = res.photoMeta;
        } else {
          state.photoMeta = state.photoMeta || {};
          state.photoMeta[state.activePhoto.photoUrl] = {
            ...(state.photoMeta[state.activePhoto.photoUrl] || {}),
            caption,
          };
        }
        applyLightboxMediaDisplay(state.activePhoto.photoUrl, state.photoMeta[state.activePhoto.photoUrl] || { caption });
        window.Lati2Sound?.success();
        showToast(caption ? 'Descripción guardada.' : 'Descripción eliminada.');
      } catch (err) {
        window.Lati2Sound?.error();
        showToast(err.message || 'No se pudo guardar la descripción.');
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Guardar descripción';
        }
      }
    });

    // Interactive Photo Viewer: Like ❤️ toggle & Comment 💬 post
    $('#pv-like-btn')?.addEventListener('click', async () => {
      if (!state.activePhoto) return;
      if (!state.me) {
        showToast('Inicia sesión o regístrate gratis para dar Me gusta a las fotos.');
        openAuthDialog('register');
        return;
      }
      window.Lati2Sound?.tap();
      try {
        const res = await api('/api/photos/like', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            alias: state.activePhoto.ownerAlias,
            photoUrl: state.activePhoto.photoUrl,
          }),
        });
        if (res.liked) window.Lati2Sound?.heartbeat();
        await refreshActivePhotoSocial();
      } catch (err) {
        showToast(err.message);
      }
    });

    $('#pv-comment-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.activePhoto) return;
      if (!state.me) {
        showToast('Inicia sesión o regístrate gratis para comentar fotos.');
        openAuthDialog('register');
        return;
      }
      const input = $('#pv-comment-input');
      const content = input.value.trim();
      if (!content) return;
      try {
        await api('/api/photos/comment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            alias: state.activePhoto.ownerAlias,
            photoUrl: state.activePhoto.photoUrl,
            content,
          }),
        });
        input.value = '';
        window.Lati2Sound?.success();
        await refreshActivePhotoSocial();
      } catch (err) {
        window.Lati2Sound?.error();
        showToast(err.message);
      }
    });

    // Notifications Center: Enable Push Alerts + Mark All Read
    $('#btn-enable-push-notifs')?.addEventListener('click', async () => {
      window.Lati2Sound?.tap();
      if (typeof Notification === 'undefined') {
        showToast('Instala la app en tu inicio para activar alertas.');
        return;
      }
      try {
        const perm = await Notification.requestPermission();
        syncPushCardStatus();
        if (perm === 'granted') {
          window.Lati2Sound?.success();
          showToast('¡Notificaciones activadas en tu celular!');
          fireDeviceNotification('Lati2 · Alertas activas', 'Te avisaremos cuando alguien te siga, comente o envíe un regalo.');
        } else {
          showToast('Permiso de notificaciones no concedido.');
        }
      } catch {
        showToast('Activa las notificaciones desde los ajustes de tu navegador.');
      }
    });

    $('#btn-mark-notifs-read')?.addEventListener('click', async () => {
      window.Lati2Sound?.tap();
      if (!state.me) return;
      try {
        await api('/api/notifications/read-all', { method: 'POST' });
        updateNotificationBadge(0);
        $$('.notif-item').forEach((el) => {
          const t = el.dataset.notifType || '';
          if (t === 'dm_message' || t === 'dm_accepted') {
            el.remove();
            return;
          }
          el.classList.remove('is-unread');
          el.querySelector('.notif-dot-unread')?.remove();
        });
        const actList = $('#notif-pane-activity');
        if (actList && !actList.querySelector('.notif-item')) {
          actList.innerHTML = '<p class="muted-copy" style="padding:10px 2px;">Estás al día. Sin notificaciones pendientes.</p>';
        }
        showToast('Notificaciones al día.');
      } catch (err) {
        showToast(err.message);
      }
    });

    document.addEventListener('click', (e) => {
      const navBtn = e.target.closest('[data-view]');
      if (navBtn) {
        const target = navBtn.dataset.view;
        if (target === 'chat' && !state.me) {
          showToast('Inicia sesión o regístrate gratis para abrir el Chat DM.');
          openAuthDialog('register');
          return;
        }
        // CRITICAL FIX: tapping "Inicio" when logged in ALWAYS returns to YOUR OWN profile (never stuck on someone else!)
        if (target === 'heart' && state.me) {
          if (window.location.pathname !== '/') window.history.replaceState({}, '', '/');
          loadProfileByAlias(state.me.alias, true);
          return;
        }
        setActiveView(target);
        return;
      }

      const closeBtn = e.target.closest('[data-close-dialog]');
      if (closeBtn) { closeDialog(closeBtn.dataset.closeDialog); return; }

      const notifTabBtn = e.target.closest('[data-notif-tab]');
      if (notifTabBtn) { setNotifTab(notifTabBtn.dataset.notifTab); return; }

      const notifGoto = e.target.closest('[data-notif-goto]');
      if (notifGoto) {
        const nType = notifGoto.dataset.notifType || '';
        const alias = notifGoto.dataset.notifGoto;
        closeDialog('dialog-outbox');
        if (nType === 'dm_group_invite') {
          if (typeof window.__lati2OpenDmRequests === 'function') window.__lati2OpenDmRequests();
          else setActiveView('chat');
          return;
        }
        if (nType.startsWith('dm_') && alias && typeof window.__lati2OpenDmWith === 'function') {
          window.__lati2OpenDmWith(alias);
          return;
        }
        loadProfileByAlias(alias, true);
        return;
      }

      const delivBtn = e.target.closest('[data-delivery-mode]');
      if (delivBtn) {
        window.Lati2Sound?.tap();
        setCheckoutDeliveryMode(delivBtn.dataset.deliveryMode);
        return;
      }

      const invSelfBtn = e.target.closest('[data-inv-use-self]');
      if (invSelfBtn) {
        window.Lati2Sound?.tap();
        useInventoryGift(invSelfBtn.dataset.invUseSelf, 'self');
        return;
      }

      const invOtherBtn = e.target.closest('[data-inv-use-other]');
      if (invOtherBtn) {
        window.Lati2Sound?.tap();
        useInventoryGift(invOtherBtn.dataset.invUseOther, 'other');
        return;
      }

      const spotBtn = e.target.closest('[data-load-alias]');
      if (spotBtn) { loadProfileByAlias(spotBtn.dataset.loadAlias, false); return; }

      const visitBtn = e.target.closest('[data-visit-heart]');
      if (visitBtn) { loadProfileByAlias(visitBtn.dataset.visitHeart, true); return; }

      const quickGiftBtn = e.target.closest('[data-quick-gift]');
      if (quickGiftBtn) { openCheckoutForGift(state.gifts[0], quickGiftBtn.dataset.quickGift); return; }

      const expressGiftBtn = e.target.closest('[data-express-gift]');
      if (expressGiftBtn) {
        window.Lati2Sound?.tap();
        const g = (state.gifts || []).find((item) => item.slug === expressGiftBtn.dataset.expressGift) || state.gifts[0];
        openCheckoutForGift(g, state.featured?.alias);
        return;
      }

      const smartActionBtn = e.target.closest('[data-smart-action]');
      if (smartActionBtn) {
        window.Lati2Sound?.tap();
        const act = smartActionBtn.dataset.smartAction;
        if (act === 'qr') {
          generateStoryCard();
        } else if (act === 'inventory') {
          setActiveView('store');
          setStoreTab('inventory');
        } else if (act === 'self-boost') {
          openCheckoutForGift(state.gifts[0]);
          setCheckoutDeliveryMode('self_heart');
        }
        return;
      }

      const packBtn = e.target.closest('[data-buy-package]');
      if (packBtn) { openCheckoutForPackage(packBtn.dataset.buyPackage); return; }

      const priceRangeBtn = e.target.closest('[data-price-range]');
      if (priceRangeBtn) {
        window.Lati2Sound?.tap();
        state.storePriceRange = priceRangeBtn.dataset.priceRange || 'all';
        renderPackagesAndStore();
        return;
      }

      const catBtn = e.target.closest('[data-gift-cat]');
      if (catBtn) { state.storeCategory = catBtn.dataset.giftCat; renderPackagesAndStore(); return; }

      const buyBtn = e.target.closest('[data-buy-gift]');
      if (buyBtn) {
        const g = state.gifts.find((item) => item.slug === buyBtn.dataset.buyGift);
        openCheckoutForGift(g);
        return;
      }

      if (e.target.closest('#btn-toggle-chk-picker')) {
        window.Lati2Sound?.tap();
        const picker = $('#chk-gift-picker');
        if (picker) {
          picker.hidden = !picker.hidden;
          if (!picker.hidden) renderCheckoutGiftPicker();
          updateCheckoutSummaryAndPayments();
        }
        return;
      }

      if (e.target.closest('#btn-close-chk-picker')) {
        window.Lati2Sound?.tap();
        const picker = $('#chk-gift-picker');
        if (picker) picker.hidden = true;
        updateCheckoutSummaryAndPayments();
        return;
      }

      const chkRangeBtn = e.target.closest('[data-chk-range]');
      if (chkRangeBtn) {
        window.Lati2Sound?.tap();
        state.chkPickerRange = chkRangeBtn.dataset.chkRange || 'all';
        renderCheckoutGiftPicker();
        return;
      }

      const pickGiftBtn = e.target.closest('[data-pick-chk-gift]');
      if (pickGiftBtn) {
        window.Lati2Sound?.tap();
        const g = state.gifts.find((item) => item.slug === pickGiftBtn.dataset.pickChkGift);
        if (g) {
          state.checkoutGift = g;
          if (state.checkoutCustomUsd === null) {
            const qty = Math.max(1, Math.min(5000, Math.floor(Number($('#chk-qty')?.value || 1))));
            const usdIn = $('#chk-custom-usd');
            if (usdIn) usdIn.value = (Number(g.price_usd || 1.0) * qty).toFixed(2);
          }
          const picker = $('#chk-gift-picker');
          if (picker) picker.hidden = true;
          updateCheckoutSummaryAndPayments();
          if (state.checkoutDeliveryMode !== 'keep_inventory' && TEXT_GIFT_SLUGS.has(g.slug)) {
            generateCheckoutAiMessage(true);
          }
        }
        return;
      }

      const presetUsdBtn = e.target.closest('[data-chk-preset-usd]');
      if (presetUsdBtn) {
        window.Lati2Sound?.tap();
        const val = Number(presetUsdBtn.dataset.chkPresetUsd || 1);
        if (Number.isFinite(val) && val >= 1.0) {
          state.checkoutCustomUsd = val;
          const usdIn = $('#chk-custom-usd');
          if (usdIn) usdIn.value = val.toFixed(2);
          updateCheckoutSummaryAndPayments();
        }
        return;
      }

      const presetQtyBtn = e.target.closest('[data-chk-preset-qty]');
      if (presetQtyBtn) {
        window.Lati2Sound?.tap();
        const q = Math.max(1, Math.min(5000, Math.floor(Number(presetQtyBtn.dataset.chkPresetQty || 1))));
        state.checkoutCustomUsd = null;
        const qtyIn = $('#chk-qty');
        if (qtyIn) qtyIn.value = String(q);
        updateCheckoutSummaryAndPayments();
        return;
      }

      const folGotoBtn = e.target.closest('[data-follower-goto]');
      if (folGotoBtn) {
        window.Lati2Sound?.tap();
        closeDialog('dialog-followers');
        loadProfileByAlias(folGotoBtn.dataset.followerGoto, true);
        return;
      }

      const folToggleBtn = e.target.closest('[data-follower-toggle]');
      if (folToggleBtn) {
        window.Lati2Sound?.tap();
        if (!state.me) {
          closeDialog('dialog-followers');
          openAuthDialog('register');
          return;
        }
        const targetAlias = folToggleBtn.dataset.followerToggle;
        api(`/api/profiles/${encodeURIComponent(targetAlias)}/follow`, { method: 'POST' })
          .then((res) => {
            const item = (state.followersItems || []).find((u) => u.alias === targetAlias);
            if (item) item.isFollowing = Boolean(res.following);
            renderFollowersList();
            window.Lati2Sound?.success();
            showToast(res.following ? `Siguiendo a @${targetAlias}` : `Dejaste de seguir a @${targetAlias}`);
          })
          .catch((err) => showToast(err.message));
        return;
      }

      const methodBtn = e.target.closest('[data-pay-method]');
      if (methodBtn) {
        state.checkoutMethod = methodBtn.dataset.payMethod;
        $$('.method-tab[data-pay-method]').forEach((b) =>
          b.classList.toggle('is-active', b.dataset.payMethod === state.checkoutMethod)
        );
        updateCheckoutSummaryAndPayments();
        return;
      }

      const copyValBtn = e.target.closest('[data-copy-val]');
      if (copyValBtn) { copyText(copyValBtn.dataset.copyVal, 'Dato copiado'); return; }

      const authTabBtn = e.target.closest('[data-auth-mode]');
      if (authTabBtn) { openAuthDialog(authTabBtn.dataset.authMode); return; }

      const rankTabBtn = e.target.closest('[data-rank-tab]');
      if (rankTabBtn) {
        state.rankingTab = rankTabBtn.dataset.rankTab;
        state.rankingPage = 1;
        $$('[data-rank-tab]').forEach((b) => {
          const active = b === rankTabBtn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        loadRanking();
        return;
      }

      const galTabBtn = e.target.closest('[data-gallery-tab]');
      if (galTabBtn) {
        const nextTab = galTabBtn.dataset.galleryTab || 'all';
        if (state.galleryTab !== nextTab) {
          window.Lati2Sound?.tap();
          state.galleryTab = nextTab;
          const p = state.featured || state.me;
          if (p) {
            const isOwn = Boolean(state.me && state.me.alias === p.alias);
            renderGalleryGrid('#owner-gallery-grid', p.gallery || [], isOwn, p.displayName, p.alias);
          }
        }
        return;
      }

      const pvImg = !e.target.closest('.gallery-del-btn') && e.target.closest('[data-photo-viewer-src]');
      if (pvImg) {
        window.Lati2Sound?.tap();
        openPhotoViewer(pvImg.dataset.photoViewerAlias, pvImg.dataset.photoViewerSrc, pvImg.dataset.photoViewerName);
        return;
      }

      const addGalBtn = e.target.closest('[data-add-gallery]');
      if (addGalBtn) {
        if (!state.me) { openAuthDialog('register'); return; }
        window.Lati2Sound?.tap();
        const mode = addGalBtn.dataset.addGalleryMode === 'reel' ? 'reel' : 'photo';
        openMediaComposer(mode);
        return;
      }

      const delGalBtn = e.target.closest('[data-del-gallery-idx]');
      if (delGalBtn) {
        api(`/api/profile/gallery/${delGalBtn.dataset.delGalleryIdx}`, { method: 'DELETE' })
          .then((res) => {
            state.me = res.user;
            if (state.featured?.alias === state.me.alias) { state.featured.gallery = res.gallery; renderHeartProfile(); }
            renderAuthChrome();
            showToast('Publicación eliminada.');
          })
          .catch((err) => showToast(err.message));
        return;
      }

      const approveBtn = e.target.closest('[data-approve-pay]');
      if (approveBtn) {
        api(`/api/admin/payments/${approveBtn.dataset.approvePay}/approve`, { method: 'POST' })
          .then(() => { showToast('Orden aprobada.'); loadAdminOverview(); bootstrap(); })
          .catch((err) => showToast(err.message));
        return;
      }

      const rejectBtn = e.target.closest('[data-reject-pay]');
      if (rejectBtn) {
        api(`/api/admin/payments/${rejectBtn.dataset.rejectPay}/reject`, { method: 'POST' })
          .then(() => { showToast('Orden rechazada.'); loadAdminOverview(); })
          .catch((err) => showToast(err.message));
      }
    });

    // Navbar Search Toggle Button (opens global search drawer from ANY view!)
    $('#btn-toggle-pearl-search')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const drawer = $('#pearl-search-drawer');
      if (!drawer) return;
      const willShow = drawer.hidden;
      drawer.hidden = !willShow;
      if (willShow) {
        window.scrollTo(0, 0);
        setTimeout(() => $('#home-search-input')?.focus(), 40);
      }
    });

    // Home Frosted Search Bar
    $('#home-search-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = $('#home-search-input').value.trim().replace(/^@+/, '');
      if (!q) return;
      const drawer = $('#pearl-search-drawer');
      if (drawer) drawer.hidden = true;
      try {
        await loadProfileByAlias(q, true);
        $('#home-search-input').value = '';
      } catch {
        state.rankingQuery = q;
        state.rankingPage = 1;
        $('#ranking-search-input').value = q;
        setActiveView('ranking');
      }
    });

    $('#btn-quick-ranking').addEventListener('click', () => { window.Lati2Sound?.tap(); setActiveView('ranking'); });
    $('#heart-interactive').addEventListener('click', () => {
      window.Lati2Sound?.heartbeat();
      triggerHeartCelebration();
      openHeartZoomModal();
    });
    $('#btn-sync-bcv').addEventListener('click', () => { window.Lati2Sound?.tap(); syncBcvRateLive(); });
    $('#btn-admin-sync-bcv').addEventListener('click', async () => { await syncBcvRateLive(); loadAdminOverview(); });
    $('#btn-header-auth').addEventListener('click', () => { window.Lati2Sound?.tap(); state.me ? setActiveView('profile') : openAuthDialog('register'); });
    $('#btn-header-avatar')?.addEventListener('click', () => { window.Lati2Sound?.tap(); state.me ? setActiveView('profile') : openAuthDialog('register'); });
    $('#btn-header-credits').addEventListener('click', () => { window.Lati2Sound?.tap(); setActiveView('store'); setStoreTab('packages'); });
    $('#btn-hero-join')?.addEventListener('click', () => { window.Lati2Sound?.tap(); state.me ? loadProfileByAlias(state.me.alias, true) : openAuthDialog('register'); });
    $('#btn-hero-packages')?.addEventListener('click', () => { window.Lati2Sound?.tap(); setActiveView('store'); setStoreTab('gifts'); });
    $('#btn-see-store-home')?.addEventListener('click', () => { window.Lati2Sound?.tap(); setActiveView('store'); setStoreTab('gifts'); });
    $('#btn-profile-buy-pack').addEventListener('click', () => { window.Lati2Sound?.tap(); setActiveView('store'); setStoreTab('packages'); });
    $('#btn-open-outbox').addEventListener('click', () => { window.Lati2Sound?.tap(); openOutboxDialog('activity'); });
    $('#btn-open-outbox-profile').addEventListener('click', () => { window.Lati2Sound?.tap(); openOutboxDialog('emails'); });

    $('#btn-quick-avatar').addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (!state.me) {
        showToast('Regístrate gratis para subir tu foto de perfil, Posts 1080×1200 y Reels 9:16.');
        openAuthDialog('register');
        return;
      }
      if (state.featured?.alias !== state.me.alias) {
        loadProfileByAlias(state.me.alias, true);
        showToast('Mostrando tu perfil. Toca de nuevo la cámara para subir tu foto.');
        return;
      }
      $('#input-avatar-file').click();
    });

    $('#btn-upload-avatar-profile').addEventListener('click', () => $('#input-avatar-file').click());
    $('#btn-upload-gallery-profile').addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (!state.me) { openAuthDialog('register'); return; }
      openMediaComposer('photo');
    });

    async function compressImageForUpload(file, { maxDim = 1000, quality = 0.86 } = {}) {
      if (!file || typeof document === 'undefined') return file;
      // Preserve animated GIFs as-is
      if (file.type === 'image/gif') return file;
      try {
        let source = null;
        let width = 0;
        let height = 0;
        let cleanup = () => {};

        if (typeof createImageBitmap === 'function') {
          try {
            const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
            source = bmp;
            width = bmp.width;
            height = bmp.height;
            cleanup = () => { try { bmp.close(); } catch { /* ok */ } };
          } catch {
            source = null;
          }
        }

        if (!source) {
          const objUrl = URL.createObjectURL(file);
          const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = objUrl;
          });
          source = img;
          width = img.naturalWidth || img.width;
          height = img.naturalHeight || img.height;
          cleanup = () => URL.revokeObjectURL(objUrl);
        }

        if (!width || !height) {
          cleanup();
          return file;
        }

        const scale = Math.min(1, maxDim / Math.max(width, height));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(source, 0, 0, targetW, targetH);
        cleanup();

        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (!blob || blob.size === 0) return file;
        const baseName = String(file.name || 'photo').replace(/\.[^.]+$/, '');
        return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
      } catch {
        return file;
      }
    }

    $('#input-avatar-file').addEventListener('change', async (e) => {
      const rawFile = e.target.files?.[0];
      if (!rawFile) return;
      showToast('Subiendo foto de perfil...');
      try {
        const prepared = await compressImageForUpload(rawFile, { maxDim: 800, quality: 0.86 });
        const fd = new FormData();
        fd.append('photo', prepared, prepared.name || 'avatar.jpg');
        const res = await api('/api/profile/avatar', { method: 'POST', body: fd, timeoutMs: 25000 });
        state.me = res.user;
        try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
        if (state.featured?.alias === state.me.alias) { state.featured.avatarUrl = res.avatarUrl; renderHeartProfile(); }
        renderAuthChrome();
        window.Lati2Sound?.success();
        showToast('Foto de perfil actualizada y guardada.');
      } catch (err) { showToast(err.message); } finally { e.target.value = ''; }
    });

    $('#input-gallery-file').addEventListener('change', async (e) => {
      const rawFile = e.target.files?.[0];
      if (!rawFile) return;
      const isVid = String(rawFile.type || '').startsWith('video/');
      showToast(isVid ? 'Subiendo Reel 9:16...' : 'Subiendo Post 1080×1200...');
      try {
        const prepared = isVid ? rawFile : await compressImageForUpload(rawFile, { maxDim: 1600, quality: 0.9 });
        const fd = new FormData();
        fd.append('photo', prepared, prepared.name || (isVid ? 'reel.mp4' : 'post.jpg'));
        const res = await api('/api/profile/gallery', { method: 'POST', body: fd, timeoutMs: 60000 });
        state.me = res.user;
        try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
        if (state.featured?.alias === state.me.alias) {
          state.featured.gallery = res.gallery;
          if (res.photoMeta) state.photoMeta = res.photoMeta;
          renderHeartProfile();
          fetchPhotoMetaForFeatured();
        }
        renderAuthChrome();
        window.Lati2Sound?.success();
        showToast(isVid ? '🎬 Reel 9:16 publicado en tu perfil.' : '🖼️ Post 1080×1200 publicado en tu perfil.');
      } catch (err) { showToast(err.message); } finally { e.target.value = ''; }
    });

    $('#btn-send-gift-hero').addEventListener('click', (e) => {
      window.Lati2Sound?.tap();
      const ownAction = e.currentTarget.dataset.ownAction;
      if (ownAction === 'inventory') {
        setActiveView('store');
        setStoreTab('inventory');
        return;
      }
      if (ownAction === 'store') {
        setActiveView('store');
        setStoreTab('gifts');
        return;
      }
      openCheckoutForGift(state.gifts[0], state.featured?.alias);
    });

    $('#btn-follow-owner').addEventListener('click', async (e) => {
      if (e.currentTarget.dataset.ownAction === 'edit') {
        window.Lati2Sound?.tap();
        setActiveView('profile');
        return;
      }
      if (!state.me) { openAuthDialog('register'); return; }
      if (!state.featured) return;
      try {
        const res = await api(`/api/profiles/${encodeURIComponent(state.featured.alias)}/follow`, { method: 'POST' });
        state.featured.isFollowing = res.following;
        state.featured.followersCount = res.followersCount;
        renderHeartProfile();
        window.Lati2Sound?.success();
        showToast(res.following ? `Siguiendo a @${state.featured.alias}` : 'Dejaste de seguir');
      } catch (err) { showToast(err.message); }
    });

    $('#btn-copy-alias-link')?.addEventListener('click', () => {
      window.Lati2Sound?.success();
      if (state.featured) copyText(getProfileShareUrl(state.featured.alias), 'Enlace directo copiado');
    });

    const buildShareCopy = () => {
      const alias = state.featured?.alias || state.me?.alias || 'lati2';
      const displayName = state.featured?.displayName || state.me?.displayName || `@${alias}`;
      const url = getProfileShareUrl(alias);
      const giftsCount = state.featured?.giftsReceived ?? 0;
      const text = `💖 ${displayName} (@${alias}) en Lati2 (${giftsCount}/200 regalos para el Top Latidos). Toca para ver mi perfil y enviarme un regalo:\n${url}`;
      return { alias, displayName, url, text };
    };

    const ensureStoryCanvasReady = async () => {
      const canvas = $('#story-canvas');
      const alias = state.featured?.alias || '';
      if (!canvas || !alias) return null;
      if (canvas.dataset.renderedAlias !== alias) {
        await generateStoryCard({ silent: true });
      }
      return canvas;
    };

    const getStoryPngFile = async () => {
      const canvas = await ensureStoryCanvasReady();
      if (!canvas) return null;
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return null;
      return new File([blob], `lati2-${state.featured?.alias || 'corazon'}-tarjeta.png`, { type: 'image/png' });
    };

    const triggerStoryPngDownload = async () => {
      const canvas = await ensureStoryCanvasReady();
      if (!canvas) return;
      const a = document.createElement('a');
      a.download = `lati2-${state.featured?.alias || 'corazon'}-tarjeta.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };

    const openWhatsAppShare = async () => {
      window.Lati2Sound?.tap();
      if (!state.featured) return;
      const { url, text } = buildShareCopy();
      try { await navigator.clipboard.writeText(url); } catch { /* ok */ }
      try {
        const file = await getStoryPngFile();
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          // Omit separate `url` when `files` is attached so mobile WhatsApp sends BOTH the contact card AND the clickable profile link in text!
          await navigator.share({ title: 'Lati2 · Tarjeta de contacto', text, files: [file] });
          return;
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
      // Desktop / web fallback: WhatsApp automatically fetches our 1200x630 Open Graph Contact Card from /u/:alias!
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    };

    const shareStoryInstagram = async () => {
      window.Lati2Sound?.tap();
      if (!state.featured) return;
      const { url, text } = buildShareCopy();
      try { await navigator.clipboard.writeText(url); } catch { /* ok */ }
      try {
        const file = await getStoryPngFile();
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: 'Lati2 · Comparte tu corazón', text, files: [file] });
          return;
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
      await triggerStoryPngDownload();
      window.Lati2Sound?.success();
      showToast('Tarjeta descargada y enlace directo copiado. Pega el sticker de enlace en tu Historia de Instagram.');
    };

    const shareStoryFacebook = async () => {
      window.Lati2Sound?.tap();
      if (!state.featured) return;
      const { url, text } = buildShareCopy();
      try { await navigator.clipboard.writeText(url); } catch { /* ok */ }
      try {
        const file = await getStoryPngFile();
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: 'Lati2 · Comparte tu corazón', text, files: [file] });
          return;
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
      // Facebook unfurls our server-generated 1200x630 Open Graph Contact Card linked to /u/:alias!
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`,
        '_blank',
        'noopener'
      );
    };

    $('#btn-share-whatsapp')?.addEventListener('click', openWhatsAppShare);
    $('#btn-story-whatsapp').addEventListener('click', openWhatsAppShare);
    $('#btn-story-instagram')?.addEventListener('click', shareStoryInstagram);
    $('#btn-story-facebook')?.addEventListener('click', shareStoryFacebook);
    $('#btn-story-copy')?.addEventListener('click', () => {
      window.Lati2Sound?.success();
      if (state.featured) copyText(getProfileShareUrl(state.featured.alias), 'Enlace directo copiado');
    });
    $('#btn-generate-story').addEventListener('click', () => { window.Lati2Sound?.tap(); generateStoryCard(); });

    $('#btn-download-story').addEventListener('click', async () => {
      window.Lati2Sound?.success();
      await triggerStoryPngDownload();
      if (state.featured) {
        copyText(getProfileShareUrl(state.featured.alias), 'Tarjeta descargada y enlace directo copiado');
      }
    });

    $('#btn-share-native')?.addEventListener('click', async () => {
      window.Lati2Sound?.tap();
      if (!state.featured) return;
      const { url, text } = buildShareCopy();
      try {
        const file = await getStoryPngFile();
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: state.brand.name, text, files: [file] });
          return;
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
      if (navigator.share) { try { await navigator.share({ title: state.brand.name, text, url }); } catch { /* ok */ } }
      else copyText(text, 'Tarjeta y enlace copiados');
    });

    $('#btn-change-recipient').addEventListener('click', () => { window.Lati2Sound?.tap(); setActiveView('ranking'); });

    $('#store-search-input')?.addEventListener('input', (e) => {
      state.storeSearch = e.target.value || '';
      renderPackagesAndStore();
    });

    $('#btn-store-sort')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      state.storeSortAsc = !state.storeSortAsc;
      renderPackagesAndStore();
    });

    $('#ranking-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.rankingQuery = $('#ranking-search-input').value.trim();
      state.rankingPage = 1;
      loadRanking();
    });

    $('#btn-profile-register').addEventListener('click', () => openAuthDialog('register'));
    $('#btn-profile-login').addEventListener('click', () => openAuthDialog('login'));
    $('#lp-btn-login')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      openAuthDialog('login');
    });
    $('#btn-open-recovery')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      openAuthDialog('recover-request');
    });
    $$('[data-auth-back-login]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.Lati2Sound?.tap();
        openAuthDialog('login');
      });
    });
    $$('[data-rec-channel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.Lati2Sound?.tap();
        const ch = btn.dataset.recChannel === 'sms' ? 'sms' : 'email';
        const hiddenIn = $('#rec-channel');
        if (hiddenIn) hiddenIn.value = ch;
        $$('[data-rec-channel]').forEach((b) => {
          const active = b.dataset.recChannel === ch;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
      });
    });
    $$('[data-toggle-pw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.togglePw);
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Ocultar' : 'Ver';
      });
    });

    $('#btn-view-my-heart').addEventListener('click', () => { if (state.me) loadProfileByAlias(state.me.alias, true); });
    $('#btn-logout').addEventListener('click', async () => {
      await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
      clearSessionToken();
      try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
      state.me = null;
      state.inventory = [];
      state.inventoryTotal = 0;
      updateNotificationBadge(0);
      await bootstrap();
      showToast('Sesión cerrada.');
    });

    $('#form-register').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('#reg-feedback').textContent = '';
      const acceptBox = $('#reg-accept');
      if (!acceptBox || !acceptBox.checked) {
        $('#reg-feedback').textContent =
          'Debes aceptar los Términos y Condiciones (Versión 2026.2), la Política de Privacidad y las Normas de Cero Discriminación y Cero Violencia para crear tu cuenta.';
        acceptBox?.focus();
        window.Lati2Sound?.error?.();
        return;
      }
      if (!e.currentTarget.reportValidity()) return;
      const body = Object.fromEntries(new FormData(e.currentTarget).entries());
      body.acceptTerms = Boolean(acceptBox.checked);
      try {
        const res = await api('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (res.sessionToken) saveSessionToken(res.sessionToken);
        try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
        state.me = res.user;
        renderAuthChrome();
        openAuthDialog('confirm', res.demoVerificationCode || '');
        showToast('Cuenta creada. Ingresa el código enviado desde notificaciones@lati2.app.');
      } catch (err) { $('#reg-feedback').textContent = err.message; }
    });

    // CRITICAL FIX: Confirming registration lands cleanly on YOUR OWN profile right away!
    $('#form-confirm-code').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('#confirm-feedback').textContent = '';
      try {
        const res = await api('/api/auth/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: $('#confirm-code-input').value.trim() }) });
        try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
        state.me = res.user;
        closeDialog('dialog-auth');
        if (window.location.pathname !== '/') window.history.replaceState({}, '', '/');
        await bootstrap({ forceOwnProfile: true });
        await loadProfileByAlias(state.me.alias, true);
        showToast('¡Cuenta confirmada! Bienvenido a tu perfil Lati2 (+1 regalo gratis).');
      } catch (err) { $('#confirm-feedback').textContent = err.message; }
    });

    // CRITICAL FIX: Resilient login with backup X-Session-Token + smart phone/alias lookup!
    $('#form-login').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fb = $('#login-feedback');
      const submitBtn = $('#btn-login-submit');
      fb.textContent = '';
      const body = Object.fromEntries(new FormData(e.currentTarget).entries());
      body.identifier = String(body.identifier || '').trim();
      body.password = String(body.password || '');
      if (!body.identifier || !body.password) {
        fb.textContent = 'Ingresa tu correo, @alias o teléfono y tu contraseña.';
        return;
      }
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Entrando...'; }
      try {
        const res = await api('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (res.sessionToken) saveSessionToken(res.sessionToken);
        try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
        state.me = res.user;
        closeDialog('dialog-auth');
        if (window.location.pathname !== '/') window.history.replaceState({}, '', '/');
        await bootstrap({ forceOwnProfile: true });
        await loadProfileByAlias(state.me.alias, true);
        if (state.me.isAdmin) loadAdminOverview();
        window.Lati2Sound?.success();
        showToast(`Bienvenido, @${state.me.alias}`);
      } catch (err) {
        window.Lati2Sound?.error();
        fb.textContent = err.message;
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Entrar a mi cuenta'; }
      }
    });

    // RECOVERY STEP 1: Request 6-digit code via Email or SMS
    async function requestRecoveryCode(identifier, channel) {
      const fb = $('#rec-req-feedback');
      const btn = $('#btn-rec-send-code');
      if (fb) fb.textContent = '';
      if (!identifier) {
        if (fb) fb.textContent = 'Ingresa tu correo, @alias o número de teléfono.';
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = 'Enviando código...'; }
      try {
        const res = await api('/api/auth/recovery/request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, channel }),
        });
        pendingRecovery = {
          identifier,
          channel: res.channel,
          maskedTarget: res.maskedTarget,
          alias: res.alias,
          sentFrom: res.sentFrom || '',
        };
        window.Lati2Sound?.success();
        openAuthDialog('recover-verify', pendingRecovery);
        showToast(
          res.channel === 'sms'
            ? `Código confidencial enviado por SMS a ${res.maskedTarget}`
            : `Código confidencial enviado a tu correo ${res.maskedTarget}`
        );
      } catch (err) {
        window.Lati2Sound?.error();
        if (fb) fb.textContent = err.message;
        else showToast(err.message);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Enviar código de recuperación'; }
      }
    }

    $('#form-recovery-request')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const identifier = String($('#rec-identifier')?.value || '').trim();
      const channel = $('#rec-channel')?.value === 'sms' ? 'sms' : 'email';
      await requestRecoveryCode(identifier, channel);
    });

    $('#btn-rec-resend')?.addEventListener('click', async () => {
      window.Lati2Sound?.tap();
      if (!pendingRecovery.identifier) {
        openAuthDialog('recover-request');
        return;
      }
      await requestRecoveryCode(pendingRecovery.identifier, pendingRecovery.channel);
    });

    // RECOVERY STEP 2: Verify 6-digit code, reset password, and sign straight into profile
    $('#form-recovery-verify')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fb = $('#rec-ver-feedback');
      const btn = $('#btn-rec-confirm');
      if (fb) fb.textContent = '';
      const code = String($('#rec-code')?.value || '').replace(/\D/g, '').trim();
      const newPassword = String($('#rec-new-password')?.value || '');
      if (code.length !== 6) {
        fb.textContent = 'Ingresa los 6 dígitos del código de recuperación.';
        return;
      }
      if (newPassword.length < 6) {
        fb.textContent = 'Crea una nueva contraseña de al menos 6 caracteres.';
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = 'Verificando...'; }
      try {
        const res = await api('/api/auth/recovery/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: pendingRecovery.identifier || $('#rec-identifier')?.value?.trim(),
            code,
            newPassword,
          }),
        });
        if (res.sessionToken) saveSessionToken(res.sessionToken);
        try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
        state.me = res.user;
        closeDialog('dialog-auth');
        if (window.location.pathname !== '/') window.history.replaceState({}, '', '/');
        await bootstrap({ forceOwnProfile: true });
        await loadProfileByAlias(state.me.alias, true);
        if (state.me.isAdmin) loadAdminOverview();
        window.Lati2Sound?.success();
        showToast(`¡Perfil @${state.me.alias} recuperado! Ya estás dentro de tu sesión.`);
      } catch (err) {
        window.Lati2Sound?.error();
        fb.textContent = err.message;
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Verificar código y entrar a mi perfil'; }
      }
    });

    $('#btn-demo-admin-login').addEventListener('click', () => {
      $('#login-identifier').value = 'admin@latido.app';
      $('#login-password').value = 'LatidoAdmin2026!';
      $('#form-login').requestSubmit();
    });

    $('#form-edit-profile').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.currentTarget).entries());
      try {
        const res = await api('/api/profile/me', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        state.me = res.user;
        if (state.featured?.id === state.me.id) { state.featured = { ...state.featured, ...state.me }; renderHeartProfile(); }
        renderAuthChrome();
        showToast('Perfil actualizado.');
      } catch (err) { showToast(err.message); }
    });

    $('#btn-open-followers')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      openFollowersDialog(state.featured?.alias);
    });

    $('#followers-search-input')?.addEventListener('input', () => {
      renderFollowersList();
    });

    $('#chk-picker-search')?.addEventListener('input', (e) => {
      state.chkPickerSearch = e.target.value || '';
      renderCheckoutGiftPicker();
    });

    const syncFromQtyInput = () => {
      const qtyIn = $('#chk-qty');
      const raw = Math.floor(Number(qtyIn?.value || 1));
      const safeQty = Math.max(1, Math.min(5000, Number.isFinite(raw) ? raw : 1));
      state.checkoutCustomUsd = null;
      if (qtyIn && document.activeElement !== qtyIn) qtyIn.value = String(safeQty);
      updateCheckoutSummaryAndPayments();
    };

    $('#chk-qty')?.addEventListener('input', syncFromQtyInput);
    $('#chk-qty')?.addEventListener('change', syncFromQtyInput);

    $('#btn-qty-minus')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const qtyIn = $('#chk-qty');
      const cur = Math.max(1, Math.floor(Number(qtyIn?.value || 1)));
      const next = Math.max(1, cur - 1);
      state.checkoutCustomUsd = null;
      if (qtyIn) qtyIn.value = String(next);
      updateCheckoutSummaryAndPayments();
    });

    $('#btn-qty-plus')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const qtyIn = $('#chk-qty');
      const cur = Math.max(1, Math.floor(Number(qtyIn?.value || 1)));
      const next = Math.min(5000, cur + 1);
      state.checkoutCustomUsd = null;
      if (qtyIn) qtyIn.value = String(next);
      updateCheckoutSummaryAndPayments();
    });

    $('#chk-custom-usd')?.addEventListener('input', (e) => {
      const val = Number(String(e.target.value || '').replace(',', '.'));
      if (Number.isFinite(val) && val >= 1.0 && val <= 50000) {
        state.checkoutCustomUsd = Math.round(val * 100) / 100;
        updateCheckoutSummaryAndPayments();
      }
    });

    $('#chk-recipient').addEventListener('input', updateCheckoutSummaryAndPayments);
    $('#binance-network').addEventListener('change', updateCheckoutSummaryAndPayments);

    $('#btn-send-free-now').addEventListener('click', async () => {
      try {
        const res = await api('/api/gifts/send-free', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipientAlias: $('#chk-recipient').value.trim(),
            giftSlug: state.checkoutGift?.slug || 'rosa-eterna',
            message: $('#chk-message').value.trim(),
            isAnonymous: $('#chk-anon').checked,
          }),
        });
        state.me = res.me;
        closeDialog('dialog-checkout');
        await loadProfileByAlias(res.recipient.alias, true);
        renderAuthChrome();
        triggerHeartCelebration();
        window.Lati2Sound?.giftSent();
        showToast(`Tu 1er regalo gratis llegó a @${res.recipient.alias}`);
      } catch (err) { window.Lati2Sound?.error(); $('#checkout-feedback').textContent = err.message; }
    });

    $('#btn-send-with-credits').addEventListener('click', async () => {
      try {
        const res = await api('/api/gifts/send-with-credits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deliveryMode: state.checkoutDeliveryMode,
            recipientAlias: $('#chk-recipient').value.trim(),
            giftSlug: state.checkoutGift?.slug || 'rosa-eterna',
            quantity: Number($('#chk-qty').value || 1),
            message: $('#chk-message').value.trim(),
            isAnonymous: $('#chk-anon').checked,
          }),
        });
        state.me = res.me;
        try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
        closeDialog('dialog-checkout');
        renderAuthChrome();
        if (res.deliveryMode === 'keep_inventory') {
          state.inventory = res.inventory || [];
          state.inventoryTotal = Number(res.inventoryTotal || 0);
          state.pendingInventory = res.pendingInventory || state.pendingInventory;
          state.pendingInventoryTotal = Number(res.pendingInventoryTotal ?? state.pendingInventoryTotal ?? 0);
          renderInventoryPane();
          renderHeartProfile();
          setActiveView('store');
          setStoreTab('inventory');
          window.Lati2Sound?.success();
          openPostPurchaseDialog({
            gift: state.checkoutGift,
            quantity: Number($('#chk-qty')?.value || 1),
            isPending: false,
          });
        } else {
          await loadProfileByAlias(res.recipient.alias, true);
          triggerHeartCelebration();
          window.Lati2Sound?.giftSent();
          showToast(`Enviado desde tu saldo. Te quedan ${state.me.giftCredits} obsequios.`);
        }
      } catch (err) { window.Lati2Sound?.error(); $('#checkout-feedback').textContent = err.message; }
    });

    $('#form-checkout').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('#checkout-feedback').textContent = '';

      if (
        state.checkoutMode === 'gift' &&
        (state.checkoutDeliveryMode === 'keep_inventory' || state.checkoutDeliveryMode === 'self_heart') &&
        !state.me
      ) {
        showToast('Inicia sesión para guardar regalos en tu inventario o enviarlos a tu propio corazón.');
        closeDialog('dialog-checkout');
        openAuthDialog('register');
        return;
      }

      const fd = new FormData();
      fd.append('method', state.checkoutMethod);

      if (state.checkoutMethod === 'pago_movil') {
        fd.append('network', 'PAGO_MOVIL_PERSONAL');
        fd.append('referenceCode', $('#pm-reference').value.trim());
        const file = $('#pm-receipt').files?.[0];
        if (file) fd.append('receipt', file);
      } else if (state.checkoutMethod === 'binance_usdt') {
        const net = $('#binance-network').value;
        const bin = state.settings?.binance || {};
        const binMinUsd = Number(bin.minUsd || 10);
        const currentTotalUsd =
          state.checkoutMode === 'package' && state.checkoutPackage
            ? Number(state.checkoutPackage.priceUsd || 0)
            : state.checkoutCustomUsd !== null && Number.isFinite(state.checkoutCustomUsd) && state.checkoutCustomUsd >= 1.0
            ? Math.round(state.checkoutCustomUsd * 100) / 100
            : Math.round(Number(state.checkoutGift?.price_usd || 1.0) * Math.max(1, Number($('#chk-qty').value || 1)) * 100) / 100;
        if (currentTotalUsd < binMinUsd) {
          window.Lati2Sound?.error();
          $('#checkout-feedback').textContent = `Los pagos por Binance USDT están disponibles desde $${formatUsd(binMinUsd)} USD. Sube el monto o usa Pago Móvil.`;
          return;
        }
        const netReady = net === 'BEP20' ? Boolean(bin.bep20Configured) : Boolean(bin.trc20Configured);
        if (!netReady) {
          window.Lati2Sound?.error();
          $('#checkout-feedback').textContent = 'Esta red USDT está en activación. Usa Pago Móvil por ahora.';
          return;
        }
        fd.append('network', net);
        fd.append('referenceCode', $('#binance-reference').value.trim());
      } else if (state.checkoutMethod === 'card_usd') {
        if (!state.settings?.stripeEnabled) {
          window.Lati2Sound?.error();
          $('#checkout-feedback').textContent = 'El pago con tarjeta requiere pasarela oficial conectada. Usa Pago Móvil o Binance USDT.';
          return;
        }
        try {
          const payload =
            state.checkoutMode === 'package'
              ? { mode: 'package', packageSlug: state.checkoutPackage.slug }
              : {
                  mode: 'gift',
                  deliveryMode: state.checkoutDeliveryMode,
                  recipientAlias: $('#chk-recipient').value.trim(),
                  giftSlug: state.checkoutGift?.slug || 'rosa-eterna',
                  quantity: Number($('#chk-qty').value || 1),
                  customAmountUsd: state.checkoutCustomUsd || undefined,
                  senderName: $('#chk-sender-name').value.trim(),
                  payerEmail: $('#chk-email').value.trim(),
                  message: $('#chk-message').value.trim(),
                  isAnonymous: $('#chk-anon').checked,
                };
          const stripeRes = await api('/api/stripe/create-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          window.location.href = stripeRes.checkoutUrl;
          return;
        } catch (err) {
          window.Lati2Sound?.error();
          $('#checkout-feedback').textContent = err.message;
          return;
        }
      }

      try {
        if (state.checkoutMode === 'package') {
          fd.append('packageSlug', state.checkoutPackage.slug);
          const res = await api('/api/packages/checkout', { method: 'POST', body: fd });
          clearSensitiveCardInputs();
          state.me = res.me;
          try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
          closeDialog('dialog-checkout');
          renderAuthChrome();
          renderHeartProfile();
          window.Lati2Sound?.success();
          showToast(
            res.status === 'approved'
              ? `${res.package.name} acreditado (+${res.package.credits} obsequios).`
              : `Orden ${res.orderCode} registrada: ${res.agentVerdict?.reasoning || 'en verificación IA'}`
          );
        } else {
          const boughtGift = state.checkoutGift;
          const boughtQty = Number($('#chk-qty').value || 1);
          fd.append('deliveryMode', state.checkoutDeliveryMode);
          fd.append('recipientAlias', $('#chk-recipient').value.trim());
          fd.append('giftSlug', boughtGift?.slug || 'rosa-eterna');
          fd.append('quantity', String(boughtQty));
          if (state.checkoutCustomUsd !== null && state.checkoutCustomUsd >= 0.2) {
            fd.append('customAmountUsd', String(state.checkoutCustomUsd));
          }
          fd.append('senderName', $('#chk-sender-name').value.trim());
          fd.append('payerEmail', $('#chk-email').value.trim());
          fd.append('message', $('#chk-message').value.trim());
          fd.append('isAnonymous', String($('#chk-anon').checked));
          const res = await api('/api/payments/checkout', { method: 'POST', body: fd });
          clearSensitiveCardInputs();
          try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
          closeDialog('dialog-checkout');

          if (res.deliveryMode === 'keep_inventory') {
            if (Array.isArray(res.inventory)) {
              state.inventory = res.inventory;
              state.inventoryTotal = Number(res.inventoryTotal || 0);
            }
            if (Array.isArray(res.pendingInventory)) {
              state.pendingInventory = res.pendingInventory;
              state.pendingInventoryTotal = Number(res.pendingInventoryTotal || 0);
            } else {
              await refreshInventory();
            }
            renderInventoryPane();
            renderHeartProfile();
            setActiveView('store');
            setStoreTab('inventory');
            if (typeof res.unreadNotifications === 'number') {
              updateNotificationBadge(res.unreadNotifications);
            } else {
              api('/api/notifications')
                .then((n) => updateNotificationBadge(n.unreadCount || 0))
                .catch(() => {});
            }
            window.Lati2Sound?.success();
            openPostPurchaseDialog({
              gift: boughtGift,
              quantity: boughtQty,
              isPending: res.status !== 'approved',
              orderCode: res.orderCode || '',
            });
          } else if (res.status === 'approved' && res.credited) {
            await loadProfileByAlias(res.credited.recipient.alias, true);
            triggerHeartCelebration();
            if (res.credited.justEnteredRanking) window.Lati2Sound?.rankUp();
            else window.Lati2Sound?.giftSent();
            showToast(
              res.credited.justEnteredRanking
                ? `¡Corazón lleno! @${res.credited.recipient.alias} entró al Top Latidos.`
                : `Pago ${res.orderCode} validado (${res.agentVerdict?.verdict || 'OK'}).`
            );
          } else {
            window.Lati2Sound?.success();
            showToast(`Orden ${res.orderCode}: ${res.agentVerdict?.reasoning || 'en verificación IA'}`);
          }
        }
      } catch (err) { window.Lati2Sound?.error(); $('#checkout-feedback').textContent = err.message; }
    });

    $('#form-sim-bank-alert').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/agent/bank-notification', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bank: state.settings?.pagoMovil?.bank || 'Banco de Venezuela',
            referenceCode: $('#sim-bank-ref').value.trim(),
            amountBs: Number($('#sim-bank-bs').value.replace(',', '.')),
          }),
        });
        showToast(res.message);
        $('#sim-bank-ref').value = '';
        $('#sim-bank-bs').value = '';
        loadAdminOverview();
        bootstrap();
      } catch (err) { showToast(err.message); }
    });

    $('#form-admin-settings').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.currentTarget).entries());
      try {
        await api('/api/admin/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        await bootstrap();
        await loadAdminOverview();
        showToast('Configuración actualizada.');
      } catch (err) { showToast(err.message); }
    });

    $('#btn-run-self-audit').addEventListener('click', async () => {
      try {
        const res = await api('/api/admin/security/audit', { method: 'POST' });
        showToast(`Auto-revisión completada: ${res.report.issuesFixed} reparados · Integridad ${res.report.integrityOk ? 'OK' : 'ALERTA'}`);
        loadAdminOverview();
      } catch (err) { showToast(err.message); }
    });

    $('#btn-test-security-alert').addEventListener('click', async () => {
      try {
        await api('/api/admin/security/test-alert', { method: 'POST' });
        showToast('Alerta de seguridad enviada al buzón oficial.');
        loadAdminOverview();
      } catch (err) { showToast(err.message); }
    });

    $('#btn-trigger-drive-backup').addEventListener('click', async () => {
      const btn = $('#btn-trigger-drive-backup');
      btn.disabled = true;
      try {
        const res = await api('/api/admin/drive-backup', { method: 'POST' });
        showToast(`Respaldo guardado en Google Drive (${res.fileName})`);
        loadAdminOverview();
      } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
    });
  }

  const THEME_META = {
    femenino: { label: 'Perla Rosa · Claro', color: '#F5F2FA', dark: false },
    masculino: { label: 'Perla Azul · Claro', color: '#EFF5FF', dark: false },
    lavanda: { label: 'Lavanda · Claro', color: '#F2EEFC', dark: false },
    esmeralda: { label: 'Menta · Claro', color: '#ECF9F6', dark: false },
    noche: { label: 'Amatista · Seda 3D', color: '#3D2066', dark: true },
    vino: { label: 'Atardecer · Seda 3D', color: '#D97268', dark: true },
    abismo: { label: 'Caribe · Seda 3D', color: '#116D9C', dark: true },
    bosque: { label: 'Esmeralda · Seda 3D', color: '#0D4B46', dark: true },
  };

  function applyTheme(themeName, { persistRemote = false, gender = null } = {}) {
    const valid = THEME_META[themeName] ? themeName : 'femenino';
    const meta = THEME_META[valid];
    document.documentElement.dataset.theme = valid;
    if (meta.dark) {
      document.documentElement.dataset.darkTheme = '1';
    } else {
      delete document.documentElement.dataset.darkTheme;
    }
    try { localStorage.setItem('lati2_theme', valid); } catch { /* ok */ }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', meta.color);

    const badge = $('#active-theme-badge');
    if (badge) badge.textContent = meta.label.split(' · ')[0];

    $$('[data-set-theme]').forEach((btn) => {
      const active = btn.dataset.setTheme === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });

    $$('[data-lp-theme]').forEach((btn) => {
      const active = btn.dataset.lpTheme === valid;
      btn.classList.toggle('active', active);
      btn.classList.toggle('is-active', active);
    });

    const resolvedGender =
      gender ||
      (valid === 'masculino'
        ? 'hombre'
        : valid === 'femenino'
        ? 'mujer'
        : state.me?.gender || 'mujer');
    const regGender = $('#reg-gender');
    const regTheme = $('#reg-theme');
    if (regGender && (valid === 'femenino' || valid === 'masculino')) {
      regGender.value = resolvedGender;
      if (regTheme) regTheme.value = valid;
      $$('[data-pick-gender]').forEach((btn) => {
        const isOn = btn.dataset.pickGender === resolvedGender;
        btn.classList.toggle('is-active', isOn);
        btn.setAttribute('aria-pressed', String(isOn));
      });
    }

    if (persistRemote && state.me) {
      api('/api/profile/theme', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themePalette: valid, gender: resolvedGender }),
      })
        .then((res) => {
          state.me = res.user;
        })
        .catch(() => {});
    }
  }

  function setStoreTab(tabName) {
    const valid = ['gifts', 'packages', 'inventory'].includes(tabName) ? tabName : 'gifts';
    state.storeTab = valid;
    const giftsPane = $('#store-pane-gifts');
    const packsPane = $('#store-pane-packages');
    const invPane = $('#store-pane-inventory');
    if (giftsPane) giftsPane.hidden = valid !== 'gifts';
    if (packsPane) packsPane.hidden = valid !== 'packages';
    if (invPane) invPane.hidden = valid !== 'inventory';
    $$('[data-store-tab]').forEach((btn) => {
      const active = btn.dataset.storeTab === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (valid === 'inventory' && state.me) refreshInventory().catch(() => {});
  }

  // =========================================================================
  // INTERACTIVE FULL-SIZE HEART ZOOM + DUAL SENSOR (ACCELEROMETER + GYRO) + SLIDER
  // =========================================================================
  const heartPhysics = {
    rafId: null,
    targetAngle: 0,
    currentAngle: 0,
    lastSoundAngle: 0,
    velocity: 0,
    pitchOffset: 0,
    wavePhase: 0,
    sensorActive: false,
    sensorBlockedHint: false,
    dragging: false,
    dragStartX: 0,
    onOrientation: null,
    onMotion: null,
    detectTimer: null,
  };

  function updateHeartTiltReadout() {
    const pill = $('#heart-tilt-status');
    if (!pill) return;
    const deg = Math.round(heartPhysics.currentAngle);
    if (heartPhysics.sensorActive) {
      pill.textContent = `Sensor activo · Inclinación ${deg}°`;
    } else if (heartPhysics.sensorBlockedHint) {
      pill.textContent = `Vista previa: desliza el control (${deg}°) · En HTTPS usa el celular`;
    } else {
      pill.textContent = `Inclina tu celular o mueve el control · ${deg}°`;
    }
  }

  function startHeartPhysicsLoop() {
    if (heartPhysics.rafId) cancelAnimationFrame(heartPhysics.rafId);
    const tiltEl = $('#zoom-liquid-tilt');
    const levelEl = $('#zoom-liquid-level');
    const waveFront = $('#zoom-wave-front');
    const waveBack = $('#zoom-wave-back');
    const slider = $('#heart-tilt-slider');

    const p = state.featured || { giftsReceived: 198 };
    const goal = state.brand.heartGoal || 200;
    const pct = Math.min(100, (p.giftsReceived / goal) * 100);
    // Keep slightly below top cap inside zoom so sloshing liquid tilts dramatically even at 99-100%!
    const visualPct = Math.min(78, Math.max(22, pct * 0.78));
    const baseY = Math.round(256 - (visualPct / 100) * 204);

    const step = () => {
      const force = (heartPhysics.targetAngle - heartPhysics.currentAngle) * 0.14;
      heartPhysics.velocity = (heartPhysics.velocity + force) * 0.8;
      heartPhysics.currentAngle += heartPhysics.velocity;
      heartPhysics.wavePhase += 0.05 + Math.abs(heartPhysics.velocity) * 0.04;

      const clampedAngle = Math.max(-44, Math.min(44, heartPhysics.currentAngle));
      const sloshX = Math.sin(heartPhysics.wavePhase) * (18 + Math.abs(heartPhysics.velocity) * 7);
      const sloshXBack = Math.cos(heartPhysics.wavePhase * 0.76) * (15 + Math.abs(heartPhysics.velocity) * 6);
      const yShift = baseY + heartPhysics.pitchOffset;

      if (tiltEl) tiltEl.setAttribute('transform', `rotate(${clampedAngle.toFixed(2)} 160 150)`);
      if (levelEl) levelEl.setAttribute('transform', `translate(0, ${yShift.toFixed(1)})`);
      if (waveFront) waveFront.setAttribute('transform', `translate(${sloshX.toFixed(1)}, 0)`);
      if (waveBack) waveBack.setAttribute('transform', `translate(${sloshXBack.toFixed(1)}, 0)`);

      if (heartPhysics.sensorActive && slider && !heartPhysics.dragging) {
        slider.value = String(Math.round(clampedAngle));
      }

      if (Math.abs(clampedAngle - heartPhysics.lastSoundAngle) > 10 && Math.abs(heartPhysics.velocity) > 0.65) {
        heartPhysics.lastSoundAngle = clampedAngle;
        window.Lati2Sound?.slosh(Math.min(1, Math.abs(heartPhysics.velocity) / 4));
      }

      updateHeartTiltReadout();
      heartPhysics.rafId = requestAnimationFrame(step);
    };
    heartPhysics.rafId = requestAnimationFrame(step);
  }

  function stopHeartPhysicsLoop() {
    if (heartPhysics.rafId) {
      cancelAnimationFrame(heartPhysics.rafId);
      heartPhysics.rafId = null;
    }
    if (heartPhysics.detectTimer) {
      clearTimeout(heartPhysics.detectTimer);
      heartPhysics.detectTimer = null;
    }
    if (heartPhysics.onOrientation) {
      window.removeEventListener('deviceorientation', heartPhysics.onOrientation, true);
      heartPhysics.onOrientation = null;
    }
    if (heartPhysics.onMotion) {
      window.removeEventListener('devicemotion', heartPhysics.onMotion, true);
      heartPhysics.onMotion = null;
    }
    heartPhysics.sensorActive = false;
    heartPhysics.sensorBlockedHint = false;
    heartPhysics.targetAngle = 0;
    heartPhysics.pitchOffset = 0;
  }

  function attachMotionAndOrientationListeners() {
    // 1. Accelerometer (DeviceMotionEvent) — most reliable left/right gravity tilt on iPhone & Android!
    if (!heartPhysics.onMotion && 'DeviceMotionEvent' in window) {
      heartPhysics.onMotion = (ev) => {
        const acc = ev.accelerationIncludingGravity;
        if (!acc || typeof acc.x !== 'number' || acc.x === null) return;
        if (Math.abs(acc.x) < 0.0001 && Math.abs(acc.y || 0) < 0.0001) return;
        heartPhysics.sensorActive = true;
        heartPhysics.sensorBlockedHint = false;
        // Gravity vector on X axis: tilting phone right -> liquid levels to the left (smooth natural physics)
        const angleFromGravity = Math.atan2(acc.x, -(acc.y || -9.8)) * (180 / Math.PI);
        heartPhysics.targetAngle = Math.max(-44, Math.min(44, angleFromGravity * 0.95));
        const btn = $('#btn-enable-gyro');
        if (btn) btn.hidden = true;
      };
      window.addEventListener('devicemotion', heartPhysics.onMotion, true);
    }

    // 2. Gyroscope (DeviceOrientationEvent) — complementary roll/pitch
    if (!heartPhysics.onOrientation && 'DeviceOrientationEvent' in window) {
      heartPhysics.onOrientation = (ev) => {
        if (typeof ev.gamma !== 'number' || ev.gamma === null) return;
        heartPhysics.sensorActive = true;
        heartPhysics.sensorBlockedHint = false;
        const gamma = Number(ev.gamma || 0);
        const beta = Number(ev.beta || 45);
        heartPhysics.targetAngle = Math.max(-44, Math.min(44, -gamma * 0.9));
        heartPhysics.pitchOffset = Math.max(-18, Math.min(18, (beta - 45) * 0.28));
        const btn = $('#btn-enable-gyro');
        if (btn) btn.hidden = true;
      };
      window.addEventListener('deviceorientation', heartPhysics.onOrientation, true);
    }
  }

  async function requestGyroAccess() {
    window.Lati2Sound?.tap();
    let grantedAny = false;
    const isSecure = window.isSecureContext || location.protocol === 'https:';
    const inIframe = window.self !== window.top;

    try {
      if (typeof window.DeviceMotionEvent !== 'undefined' && typeof window.DeviceMotionEvent.requestPermission === 'function') {
        const res = await window.DeviceMotionEvent.requestPermission();
        if (res === 'granted') grantedAny = true;
      }
      if (typeof window.DeviceOrientationEvent !== 'undefined' && typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        const res = await window.DeviceOrientationEvent.requestPermission();
        if (res === 'granted') grantedAny = true;
      }
    } catch { /* iOS blocks permission inside preview iframe or non-HTTPS */ }

    attachMotionAndOrientationListeners();

    if (grantedAny) {
      window.Lati2Sound?.success();
      showToast('Sensor del celular activado. Inclínalo a izquierda o derecha.');
    } else if (!isSecure || inIframe) {
      heartPhysics.sensorBlockedHint = true;
      showToast('iOS bloquea el giroscopio dentro de la vista previa. Usa el deslizador aquí o ábrelo en tu link HTTPS.');
    }
  }

  function openHeartZoomModal() {
    const p = state.featured;
    if (!p) return;
    const goal = state.brand.heartGoal || 200;
    $('#heart-zoom-title').textContent = p.displayName;
    $('#heart-zoom-alias').textContent = `@${p.alias} · ${p.giftsReceived.toLocaleString('es-VE')} / ${goal} regalos`;
    const btnSend = $('#btn-zoom-send-gift');
    if (btnSend) btnSend.textContent = `Enviar Regalo a @${p.alias} ($${formatUsd(state.brand.giftPriceUsd)})`;

    const slider = $('#heart-tilt-slider');
    if (slider) slider.value = '0';

    const enableBtn = $('#btn-enable-gyro');
    const needsIosPrompt =
      (typeof window.DeviceMotionEvent !== 'undefined' && typeof window.DeviceMotionEvent.requestPermission === 'function') ||
      (typeof window.DeviceOrientationEvent !== 'undefined' && typeof window.DeviceOrientationEvent.requestPermission === 'function');
    if (enableBtn) enableBtn.hidden = !needsIosPrompt;

    openDialog('dialog-heart-zoom');
    startHeartPhysicsLoop();
    attachMotionAndOrientationListeners();

    // Detect if preview iframe blocks hardware sensor after 800ms
    heartPhysics.detectTimer = setTimeout(() => {
      if (!heartPhysics.sensorActive && (window.self !== window.top || location.protocol !== 'https:')) {
        heartPhysics.sensorBlockedHint = true;
      }
    }, 800);
  }

  function updateSoundToggleUi() {
    const btn = $('#btn-toggle-sound');
    if (!btn) return;
    const on = window.Lati2Sound ? window.Lati2Sound.isEnabled() : true;
    btn.setAttribute('aria-pressed', String(on));
    btn.title = on ? 'Sonidos activados' : 'Sonidos silenciados';
    btn.innerHTML = `<span class="svg-ico">${ICONS.ui(on ? 'volumeOn' : 'volumeOff')}</span>`;
  }

  function bindV6Controls() {
    // Sound toggle in header
    updateSoundToggleUi();
    $('#btn-toggle-sound')?.addEventListener('click', () => {
      const on = window.Lati2Sound?.toggle();
      updateSoundToggleUi();
      showToast(on ? 'Sonidos de Lati2 activados' : 'Sonidos silenciados');
    });

    // Subtle glass tap sound on floating bottom dock & gift tiles
    $$('.dock-item').forEach((btn) => btn.addEventListener('click', () => window.Lati2Sound?.tap()));
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-buy-gift], [data-buy-package], [data-gift-cat]')) {
        window.Lati2Sound?.tap();
      }
    });

    // Store segmented tabs
    $$('[data-store-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.Lati2Sound?.tap();
        setStoreTab(btn.dataset.storeTab);
      });
    });

    // Registration Gender -> Live Feminine/Masculine palette preview + harmonic chime!
    $$('[data-pick-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = btn.dataset.pickGender;
        const theme = btn.dataset.pickTheme;
        applyTheme(theme, { persistRemote: false, gender: g });
        window.Lati2Sound?.themeSwitch(theme);
      });
    });

    // Mi Cuenta Theme Swatches
    $$('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const theme = btn.dataset.setTheme;
        const g = btn.dataset.themeGender || null;
        applyTheme(theme, { persistRemote: true, gender: g });
        window.Lati2Sound?.themeSwitch(theme);
        showToast(`Tema ${THEME_META[theme]?.label || theme} aplicado.`);
      });
    });

    // Mi Cuenta Gender dropdown sync
    $('#edit-gender')?.addEventListener('change', (e) => {
      const g = e.target.value;
      const mapped = g === 'hombre' ? 'masculino' : 'femenino';
      applyTheme(mapped, { persistRemote: true, gender: g });
      window.Lati2Sound?.themeSwitch(mapped);
    });

    // Heart Zoom dialog lifecycle + interactive slider + drag fallback + iOS sensor button
    const zoomDlg = $('#dialog-heart-zoom');
    zoomDlg?.addEventListener('close', stopHeartPhysicsLoop);
    $('#btn-enable-gyro')?.addEventListener('click', requestGyroAccess);
    $('#btn-zoom-send-gift')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      closeDialog('dialog-heart-zoom');
      openCheckoutForGift(state.gifts[0], state.featured?.alias);
    });

    const slider = $('#heart-tilt-slider');
    slider?.addEventListener('input', (e) => {
      const val = Number(e.target.value || 0);
      heartPhysics.targetAngle = Math.max(-42, Math.min(42, val));
    });

    const stage = $('#heart-zoom-stage');
    if (stage) {
      stage.addEventListener('pointerdown', (e) => {
        heartPhysics.dragging = true;
        heartPhysics.dragStartX = e.clientX;
        stage.setPointerCapture?.(e.pointerId);
      });
      stage.addEventListener('pointermove', (e) => {
        if (!heartPhysics.dragging) return;
        const dx = e.clientX - heartPhysics.dragStartX;
        const angle = Math.max(-42, Math.min(42, dx * 0.42));
        heartPhysics.targetAngle = angle;
        if (slider) slider.value = String(Math.round(angle));
      });
      const endDrag = () => {
        if (!heartPhysics.dragging) return;
        heartPhysics.dragging = false;
        if (!heartPhysics.sensorActive) {
          heartPhysics.targetAngle = 0;
          if (slider) slider.value = '0';
        }
      };
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);
    }
  }

  function initMascotSplashIntro() {
    const splash = $('#splash-intro');
    if (!splash) return;
    try {
      if (sessionStorage.getItem('lati2_intro_seen') === '1') {
        splash.hidden = true;
        return;
      }
      sessionStorage.setItem('lati2_intro_seen', '1');
    } catch { /* ok */ }
    const dismiss = () => {
      if (splash.classList.contains('is-leaving')) return;
      splash.classList.add('is-leaving');
      setTimeout(() => { splash.hidden = true; }, 340);
    };
    splash.addEventListener('click', () => { window.Lati2Sound?.splash(); dismiss(); }, { once: true });
    // Sleek 1.35s Perla Editorial startup animation on first load; instant on repeat loads
    setTimeout(dismiss, 1350);
  }

  // Handle return from Stripe Hosted Checkout (?stripe_session_id=cs_...)
  async function checkStripeReturn() {
    const params = new URLSearchParams(window.location.search);
    const sid = params.get('stripe_session_id');
    if (sid) {
      try {
        const res = await api(`/api/stripe/verify-session?session_id=${encodeURIComponent(sid)}`);
        window.history.replaceState({}, '', '/');
        await bootstrap();
        triggerHeartCelebration();
        window.Lati2Sound?.giftSent();
        showToast(res.orderType === 'package' ? `Paquete acreditado (+${res.credits} obsequios).` : `Pago ${res.orderCode} confirmado por Stripe.`);
      } catch (err) {
        window.Lati2Sound?.error();
        showToast(err.message);
      }
    } else if (params.get('stripe_cancelled') === '1') {
      window.history.replaceState({}, '', '/');
      showToast('Pago con tarjeta cancelado.');
    }
  }

  // PWA Install App handler (Android 1-tap prompt + iPhone Safari guide)
  let deferredInstallPrompt = null;
  function initPwaInstallButton() {
    const btn = $('#btn-install-pwa');
    const hint = $('#install-app-hint');
    if (!btn) return;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (isStandalone) {
      btn.textContent = 'Instalada';
      btn.disabled = true;
      if (hint) hint.textContent = 'Ya estás usando Lati2 instalada';
      return;
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (hint) hint.textContent = 'Lista para instalar en 1 toque';
    });
    btn.addEventListener('click', async () => {
      window.Lati2Sound?.tap();
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          window.Lati2Sound?.success();
          showToast('Instalando Lati2 en tu inicio...');
        }
        deferredInstallPrompt = null;
      } else if (isIos) {
        showToast('En iPhone: toca Compartir (↑) abajo y luego "Agregar a inicio".');
      } else {
        showToast('Abre el menú del navegador (⋮) y elige "Instalar app" o "Agregar a pantalla principal".');
      }
    });
  }

  // ---- REAL-TIME LIVE SYNC (SSE) & AUTOMATIC LIVE APP UPDATES ----
  let liveKnownBuildId = null;
  let liveReloading = false;
  let liveRefreshTimer = null;

  async function applyLiveAppUpdate() {
    if (liveReloading) return;
    liveReloading = true;
    window.Lati2Sound?.success?.();
    showToast('✨ Lati2 se actualizó en vivo — cargando nueva versión...');
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) {
        await reg.update();
        if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING');
      }
    } catch { /* ok */ }
    setTimeout(() => window.location.reload(), 1200);
  }

  let activeEventSource = null;

  function closeLiveEventSource() {
    if (activeEventSource) {
      try { activeEventSource.close(); } catch { /* ok */ }
      activeEventSource = null;
    }
  }

  function scheduleRankingRefresh() {
    if (state.activeView !== 'ranking' && state.activeView !== 'feed') return;
    clearTimeout(liveRefreshTimer);
    liveRefreshTimer = setTimeout(() => {
      if (state.activeView === 'ranking' && typeof loadRanking === 'function') {
        loadRanking().catch(() => {});
      } else if (state.activeView === 'feed' && typeof loadFeed === 'function') {
        loadFeed(true).catch(() => {});
      }
      window.dispatchEvent(new CustomEvent('lati2:live-refresh'));
    }, 500);
  }

  function syncOptionsControls() {
    const soundBtn = $('#btn-opt-sound');
    const soundHint = $('#opt-sound-hint');
    if (soundBtn) {
      const on = window.Lati2Sound ? window.Lati2Sound.isEnabled() : true;
      soundBtn.classList.toggle('is-on', on);
      soundBtn.setAttribute('aria-checked', String(on));
      if (soundHint) {
        soundHint.textContent = on
          ? 'Latidos, olas del corazón y celebraciones activos'
          : 'Sonidos silenciados en este dispositivo';
      }
    }

    const pushBtn = $('#btn-opt-push');
    const pushHint = $('#opt-push-hint');
    if (pushBtn) {
      if (typeof Notification === 'undefined') {
        pushBtn.textContent = 'Info';
        if (pushHint) pushHint.textContent = 'Instala la app en tu inicio para alertas del celular';
      } else if (Notification.permission === 'granted') {
        pushBtn.textContent = 'Activas';
        pushBtn.disabled = true;
        if (pushHint) pushHint.textContent = 'Recibirás alertas al instante en este dispositivo';
      } else if (Notification.permission === 'denied') {
        pushBtn.textContent = 'Bloqueadas';
        pushBtn.disabled = false;
        if (pushHint) pushHint.textContent = 'Habilita el permiso desde ajustes de tu navegador';
      } else {
        pushBtn.textContent = 'Activar';
        pushBtn.disabled = false;
        if (pushHint) pushHint.textContent = 'Seguidores, comentarios y regalos en vivo';
      }
    }
  }

  function openLegalDialog(tab = 'terminos') {
    const valid = ['terminos', 'privacidad', 'normas'].includes(tab) ? tab : 'terminos';
    $$('[data-legal-tab]').forEach((b) => {
      const active = b.dataset.legalTab === valid;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    ['terminos', 'privacidad', 'normas'].forEach((id) => {
      const pane = $(`#legal-pane-${id}`);
      if (pane) pane.hidden = id !== valid;
    });
    const scrollBox = $('.legal-scroll-body');
    if (scrollBox) scrollBox.scrollTop = 0;
    openDialog('dialog-legal');
  }

  function bindV20FeedAndOptions() {
    // 1. Feed filter pills
    let feedSearchTimer = null;
    document.addEventListener('click', async (e) => {
      const filterBtn = e.target.closest('[data-feed-filter]');
      if (filterBtn) {
        window.Lati2Sound?.tap();
        state.feedFilter = filterBtn.dataset.feedFilter || 'all';
        $$('[data-feed-filter]').forEach((b) => {
          const active = b.dataset.feedFilter === state.feedFilter;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        loadFeed(true);
        return;
      }

      // (Photo viewer clicks are handled cleanly by the unified [data-photo-viewer-src] listener)

      // Feed follow toggle
      const feedFollowBtn = e.target.closest('[data-feed-follow]');
      if (feedFollowBtn) {
        window.Lati2Sound?.tap();
        const alias = feedFollowBtn.dataset.feedFollow;
        if (!state.me) {
          showToast('Crea tu cuenta gratis o inicia sesión para seguir participantes.');
          openAuthDialog('register');
          return;
        }
        feedFollowBtn.disabled = true;
        try {
          const res = await api(`/api/profiles/${encodeURIComponent(alias)}/follow`, { method: 'POST' });
          const item = state.feedItems.find((x) => x.alias === alias);
          if (item) {
            item.isFollowing = Boolean(res.following);
            item.followersCount = Number(res.followersCount ?? item.followersCount);
          }
          feedFollowBtn.classList.toggle('is-following', Boolean(res.following));
          feedFollowBtn.textContent = res.following ? 'Siguiendo' : 'Seguir';
          const card = feedFollowBtn.closest('.ig-feed-card');
          const folEl = card?.querySelector('.ig-card-fol-count');
          if (folEl && res.followersCount != null) {
            folEl.textContent = `${Number(res.followersCount).toLocaleString('es-VE')} seg.`;
          }
          if (res.following) window.Lati2Sound?.success();
        } catch (err) {
          showToast(err.message);
        } finally {
          feedFollowBtn.disabled = false;
        }
        return;
      }

      // Feed share profile link
      const feedShareBtn = e.target.closest('[data-feed-share]');
      if (feedShareBtn) {
        window.Lati2Sound?.tap();
        const alias = feedShareBtn.dataset.feedShare;
        const url = `${window.location.origin}/u/${encodeURIComponent(alias)}?regalar=1`;
        const text = `❤️ Mira el corazón de @${alias} en Lati2 y ayúdalo a llegar al Top Latidos:`;
        if (navigator.share) {
          navigator.share({ title: `Corazón de @${alias} — Lati2`, text, url }).catch(() => {});
        } else if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(url).then(() => showToast(`Enlace de @${alias} copiado`)).catch(() => showToast(url));
        } else {
          showToast(url);
        }
        return;
      }

      // Block user from Feed card
      const feedBlockBtn = e.target.closest('[data-feed-block]');
      if (feedBlockBtn) {
        window.Lati2Sound?.tap();
        const alias = feedBlockBtn.dataset.feedBlock;
        const name = feedBlockBtn.dataset.feedBlockName || alias;
        if (alias) await blockUserByAlias(alias, name);
        return;
      }

      // Unblock user inside Blocked Users modal
      const unblockBtn = e.target.closest('[data-unblock-alias]');
      if (unblockBtn) {
        window.Lati2Sound?.tap();
        const alias = unblockBtn.dataset.unblockAlias;
        if (alias) {
          unblockBtn.disabled = true;
          try {
            const res = await api(`/api/blocks/${encodeURIComponent(alias)}`, { method: 'DELETE' });
            try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
            window.Lati2Sound?.success();
            showToast(res.message || `Has desbloqueado a @${alias}.`);
            await loadBlockedUsers();
            if ($('#view-feed') && !$('#view-feed').hidden) loadFeed(true);
            scheduleRankingRefresh();
          } catch (err) {
            window.Lati2Sound?.error();
            showToast(err.message);
            unblockBtn.disabled = false;
          }
        }
        return;
      }

      // In-app Legal Center triggers & tabs
      const legalOpenBtn = e.target.closest('[data-open-legal]');
      if (legalOpenBtn) {
        e.preventDefault();
        window.Lati2Sound?.tap();
        openLegalDialog(legalOpenBtn.dataset.openLegal || 'terminos');
        return;
      }

      const legalTabBtn = e.target.closest('[data-legal-tab]');
      if (legalTabBtn) {
        window.Lati2Sound?.tap();
        openLegalDialog(legalTabBtn.dataset.legalTab || 'terminos');
        return;
      }
    });

    async function loadBlockedUsers() {
      const listEl = $('#blocked-users-list');
      const countEl = $('#opt-blocked-count');
      if (!state.me) return;
      if (listEl) listEl.innerHTML = '<div class="empty-note">Cargando usuarios bloqueados...</div>';
      try {
        const res = await api('/api/blocks');
        const items = Array.isArray(res.items) ? res.items : Array.isArray(res.blocked) ? res.blocked : [];
        state.blockedUsersCount = items.length;
        if (countEl) countEl.textContent = String(items.length);
        if (!listEl) return;
        if (!items.length) {
          listEl.innerHTML = '<div class="empty-note">No has bloqueado a ningún usuario.</div>';
          return;
        }
        listEl.innerHTML = items
          .map(
            (u) => `
            <div class="blocked-user-row">
              <div class="blocked-user-info">
                <img src="${escapeHtml(u.avatarUrl || '/assets/brand/app-icon.jpg')}" alt="${escapeHtml(u.displayName)}">
                <div class="blocked-user-meta">
                  <strong>${escapeHtml(u.displayName)}</strong>
                  <span>@${escapeHtml(u.alias)}</span>
                </div>
              </div>
              <button type="button" class="btn-unblock-sm" data-unblock-alias="${escapeHtml(u.alias)}">Desbloquear</button>
            </div>`
          )
          .join('');
      } catch (err) {
        if (listEl) listEl.innerHTML = `<div class="empty-note">${escapeHtml(err.message)}</div>`;
      }
    }

    async function blockUserByAlias(alias, displayName) {
      if (!state.me) {
        showToast('Inicia sesión para bloquear usuarios.');
        openAuthDialog('login');
        return;
      }
      const clean = String(alias || '').trim().toLowerCase();
      if (!clean || clean === String(state.me.alias || '').toLowerCase()) return;
      const confirmed = window.confirm(
        `¿Bloquear a ${displayName || `@${clean}`} (@${clean})?\n\nEsta persona no podrá ver tu perfil, corazón, fotos ni seguidores, ni podrá seguirte, comentar o enviarte regalos. Puedes desbloquearla cuando quieras en Mi Cuenta → Ajustes.`
      );
      if (!confirmed) return;
      try {
        const res = await api(`/api/blocks/${encodeURIComponent(clean)}`, { method: 'POST' });
        try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
        state.blockedUsersCount = Number(state.blockedUsersCount || 0) + 1;
        const countEl = $('#opt-blocked-count');
        if (countEl) countEl.textContent = String(state.blockedUsersCount);
        state.feedItems = (state.feedItems || []).filter((x) => x.alias !== clean);
        state.spotlightUsers = (state.spotlightUsers || []).filter((x) => x.alias !== clean);
        if (Array.isArray(state.feedStories)) {
          state.feedStories = state.feedStories.filter((x) => x.alias !== clean);
          renderFeedStories?.();
        }
        renderFeedCards();
        renderSpotlightChips();
        scheduleRankingRefresh();
        window.Lati2Sound?.success();
        showToast(res.message || `@${clean} fue bloqueado. Ya no podrá ver tu perfil.`);
        if (state.featured && state.featured.alias === clean) {
          await loadProfileByAlias(state.me.alias, true);
        }
      } catch (err) {
        window.Lati2Sound?.error();
        showToast(err.message);
      }
    }

    $('#btn-block-profile')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const btn = $('#btn-block-profile');
      const alias = btn?.dataset.blockAlias || state.featured?.alias;
      const name = btn?.dataset.blockName || state.featured?.displayName || alias;
      if (alias) blockUserByAlias(alias, name);
    });

    $('#btn-opt-blocked-users')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      openDialog('dialog-blocked-users');
      loadBlockedUsers();
    });

    // Feed search & pagination
    $('#feed-search-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      state.feedQuery = ($('#feed-search-input')?.value || '').trim();
      loadFeed(true);
    });
    $('#feed-search-input')?.addEventListener('input', (e) => {
      clearTimeout(feedSearchTimer);
      feedSearchTimer = setTimeout(() => {
        state.feedQuery = (e.target.value || '').trim();
        loadFeed(true);
      }, 280);
    });
    $('#btn-refresh-feed')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      loadFeed(true);
    });
    $('#btn-feed-load-more')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (state.feedHasMore && !state.feedLoading) {
        state.feedPage += 1;
        loadFeed(false);
      }
    });

    // 2. Complete Options Controls & V22 Mi Cuenta Control Hub (Tabs + Private Activity)
    async function loadAccountActivity() {
      const giftsList = $('#acct-received-gifts-list');
      const ordersList = $('#acct-orders-list');
      if (!state.me) return;
      if (giftsList) giftsList.innerHTML = '<p class="acct-empty-note">Cargando regalos recibidos...</p>';
      if (ordersList) ordersList.innerHTML = '<p class="acct-empty-note">Cargando historial de pagos...</p>';
      try {
        const data = await api('/api/account/activity');
        const gifts = Array.isArray(data.receivedGifts) ? data.receivedGifts : [];
        const orders = Array.isArray(data.orders) ? data.orders : [];

        if (giftsList) {
          if (!gifts.length) {
            giftsList.innerHTML = '<p class="acct-empty-note">Aún no has recibido obsequios. Comparte tu tarjeta QR para recibir el primero.</p>';
          } else {
            giftsList.innerHTML = gifts
              .map(
                (g) => `
                <div class="acct-act-item">
                  <div class="acct-act-emo" aria-hidden="true">${escapeHtml(g.giftEmoji || '🎁')}</div>
                  <div class="acct-act-body">
                    <strong>${escapeHtml(g.giftName)}${g.isFreeGift ? ' · Gratis' : ''}</strong>
                    <span>De: <b>${escapeHtml(g.senderName)}</b>${g.senderAlias ? ` (@${escapeHtml(g.senderAlias)})` : ''}</span>
                    ${g.message ? `<span class="acct-act-msg">“${escapeHtml(g.message)}”</span>` : ''}
                  </div>
                </div>`
              )
              .join('');
          }
        }

        if (ordersList) {
          if (!orders.length) {
            ordersList.innerHTML = '<p class="acct-empty-note">Todavía no has realizado compras en la tienda.</p>';
          } else {
            const statusMap = {
              approved: ['Aprobado', 'is-approved'],
              pending: ['En revisión', 'is-pending'],
              rejected: ['Rechazado', 'is-rejected'],
            };
            const methodMap = {
              pago_movil: 'Pago Móvil',
              binance_usdt: 'Binance USDT',
              card_usd: 'Tarjeta',
            };
            ordersList.innerHTML = orders
              .map((o) => {
                const [stLbl, stCls] = statusMap[o.status] || [o.status || 'Pendiente', 'is-pending'];
                const mLbl = methodMap[o.method] || o.method;
                const itemDesc = o.orderType === 'package'
                  ? `Paquete (${o.quantity} créditos)`
                  : `${o.quantity}× obsequio${o.recipientAlias ? ` → @${o.recipientAlias}` : ''}`;
                return `
                  <div class="acct-act-item">
                    <div class="acct-act-emo" aria-hidden="true">${o.method === 'binance_usdt' ? '₮' : '💳'}</div>
                    <div class="acct-act-body">
                      <strong>${escapeHtml(itemDesc)} · $${formatUsd(o.amountUsd)}</strong>
                      <span>${escapeHtml(mLbl)}${o.network ? ` (${escapeHtml(o.network)})` : ''} · Ref: ${escapeHtml(o.referenceCode || o.orderCode)}</span>
                    </div>
                    <span class="acct-order-pill ${stCls}">${escapeHtml(stLbl)}</span>
                  </div>`;
              })
              .join('');
          }
        }
      } catch (err) {
        if (giftsList) giftsList.innerHTML = `<p class="acct-empty-note">${escapeHtml(err.message)}</p>`;
        if (ordersList) ordersList.innerHTML = '<p class="acct-empty-note">No se pudo cargar el historial.</p>';
      }
    }

    let supportCategory = 'general';
    let supportPollTimer = null;

    function stopSupportPoll() {
      if (supportPollTimer) {
        clearInterval(supportPollTimer);
        supportPollTimer = null;
      }
    }

    async function loadSupportMessages(markRead = false) {
      if (!state.me) return;
      const listEl = $('#support-messages-list');
      const badgeEl = $('#acct-tab-sup-count');
      const footEl = $('#support-mail-foot');
      try {
        const res = await api(`/api/support/messages${markRead ? '?markRead=1' : ''}`);
        const msgs = res.messages || [];
        const unread = Number(res.unreadCount || 0);
        if (badgeEl) {
          badgeEl.hidden = unread <= 0;
          badgeEl.textContent = String(unread);
        }
        if (footEl && res.supportEmail) {
          footEl.textContent = res.emailDeliveryReady
            ? `Alertas en vivo enviadas automáticamente a ${res.supportEmail}.`
            : `Tickets registrados en vivo en Lati2 · Buzón destino: ${res.supportEmail}.`;
        }
        if (!listEl) return;
        if (!msgs.length) {
          listEl.innerHTML = `
            <div class="support-empty-hint">
              <strong>¿En qué podemos ayudarte hoy?</strong>
              <p>Escribe tu consulta aquí. Nuestro equipo recibe la alerta en tiempo real y también llega notificación al correo oficial de soporte.</p>
            </div>`;
          return;
        }
        const catLabels = {
          general: 'General',
          pagos: 'Pagos / BCV',
          obsequios: 'Obsequios',
          cuenta: 'Mi cuenta',
          reporte: 'Reporte',
          soporte: 'Soporte Lati2',
        };
        listEl.innerHTML = msgs
          .map((m) => {
            const role = m.sender_role || 'user';
            const timeStr = m.created_at
              ? new Date(`${String(m.created_at).replace(' ', 'T')}Z`).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })
              : '';
            const who = role === 'user' ? 'Tú' : role === 'support' ? 'Soporte Lati2 ✓' : 'Sistema Lati2';
            const cat = catLabels[m.category] || '';
            return `
              <div class="support-msg-row is-${escapeHtml(role)}">
                <div class="support-msg-bubble is-${escapeHtml(role)}">
                  <div class="support-msg-meta">
                    <strong>${who}</strong>
                    ${cat && role === 'user' ? `<span class="support-msg-cat">${escapeHtml(cat)}</span>` : ''}
                    ${timeStr ? `<time>${escapeHtml(timeStr)}</time>` : ''}
                  </div>
                  <p>${escapeHtml(m.body)}</p>
                </div>
              </div>`;
          })
          .join('');
        listEl.scrollTop = listEl.scrollHeight;
      } catch (err) {
        if (listEl) listEl.innerHTML = `<p class="acct-empty-note">${escapeHtml(err.message)}</p>`;
      }
    }

    window.__lati2RefreshSupport = loadSupportMessages;

    window.__lati2SetAccountTab = function setAcctTabInner(tabName = 'settings') {
      const valid = ['settings', 'activity', 'edit', 'support'].includes(tabName) ? tabName : 'settings';
      const resolved = !state.me && valid !== 'settings' ? 'settings' : valid;
      $$('[data-acct-tab]').forEach((b) => {
        const active = b.dataset.acctTab === resolved;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      ['settings', 'activity', 'edit', 'support'].forEach((id) => {
        const pane = $(`#acct-pane-${id}`);
        if (pane) pane.hidden = id !== resolved;
      });
      stopSupportPoll();
      if (resolved === 'activity' && state.me) {
        loadAccountActivity();
      } else if (resolved === 'support' && state.me) {
        loadSupportMessages(true);
        supportPollTimer = setInterval(() => {
          const pane = $('#acct-pane-support');
          if (!state.me || !pane || pane.hidden || document.visibilityState === 'hidden') {
            stopSupportPoll();
            return;
          }
          loadSupportMessages(true);
        }, 6000);
      }
    };

    $('#acct-seg-tabs')?.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-acct-tab]');
      if (!tabBtn) return;
      window.Lati2Sound?.tap();
      window.__lati2SetAccountTab(tabBtn.dataset.acctTab);
    });

    // Support Category Pills + Live Send + Refresh
    $('#support-cat-pills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sup-cat]');
      if (!btn) return;
      window.Lati2Sound?.tap();
      supportCategory = btn.dataset.supCat || 'general';
      $$('#support-cat-pills [data-sup-cat]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });

    $('#btn-refresh-support')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      loadSupportMessages(true);
    });

    $('#form-support-send')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.me) { openAuthDialog('login'); return; }
      const input = $('#support-input');
      const sendBtn = $('#btn-support-send');
      const body = String(input?.value || '').trim();
      if (!body) return;
      if (sendBtn) sendBtn.disabled = true;
      try {
        const res = await api('/api/support/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ body, category: supportCategory }),
        });
        if (input) input.value = '';
        window.Lati2Sound?.success();
        await loadSupportMessages(true);
        if (state.me.isAdmin) loadAdminSupport();
        showToast(`Mensaje enviado a Soporte · Aviso a ${res.emailNotifiedTo || 'soporte'}`);
      } catch (err) {
        window.Lati2Sound?.error();
        showToast(err.message);
      } finally {
        if (sendBtn) sendBtn.disabled = false;
      }
    });

    // Admin Support Live Inbox Refresh & Reply
    $('#btn-admin-refresh-support')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      loadAdminSupport();
    });

    $('#admin-support-list')?.addEventListener('submit', async (e) => {
      const form = e.target.closest('.adm-sup-reply-form');
      if (!form) return;
      e.preventDefault();
      const uid = Number(form.dataset.admSupUid || 0);
      const input = form.querySelector('input[name="body"]');
      const body = String(input?.value || '').trim();
      if (!uid || !body) return;
      try {
        await api(`/api/admin/support/${uid}/reply`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ body }),
        });
        if (input) input.value = '';
        window.Lati2Sound?.success();
        showToast('Respuesta de soporte enviada en tiempo real.');
        loadAdminSupport();
        if (state.me && Number(state.me.id) === uid) loadSupportMessages(true);
      } catch (err) {
        window.Lati2Sound?.error();
        showToast(err.message);
      }
    });

    // Checkout AI Dynamic Message Controls
    $('#btn-chk-ai-msg')?.addEventListener('click', () => {
      generateCheckoutAiMessage(false);
    });

    $('#chk-ai-tones')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ai-tone]');
      if (!btn) return;
      window.Lati2Sound?.tap();
      state.chkAiTone = btn.dataset.aiTone || 'romantico';
      $$('#chk-ai-tones [data-ai-tone]').forEach((b) => b.classList.toggle('is-active', b === btn));
      generateCheckoutAiMessage(false);
    });

    // Post-Purchase 3-Option Action Dialog
    $('#btn-pp-send-other')?.addEventListener('click', () => {
      const slug = postPurchaseCtx?.giftSlug;
      closeDialog('dialog-post-purchase');
      if (slug) openInventorySendDialog(slug);
    });

    $('#btn-pp-use-self')?.addEventListener('click', async () => {
      const slug = postPurchaseCtx?.giftSlug;
      closeDialog('dialog-post-purchase');
      if (slug) await useInventoryGift(slug, 'self');
    });

    $('#btn-pp-keep-inv')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      closeDialog('dialog-post-purchase');
      setActiveView('store');
      setStoreTab('inventory');
      showToast('Guardado en tu Inventario. Puedes usarlo en ti o enviarlo cuando quieras.');
    });

    // Inventory Send Dialog (Replaces window.prompt with sleek AI-powered modal!)
    $('#inv-quick-picks')?.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-inv-pick-alias]');
      if (!chip) return;
      window.Lati2Sound?.tap();
      const input = $('#inv-send-alias');
      if (input) input.value = chip.dataset.invPickAlias || '';
    });

    $('#btn-inv-ai-msg')?.addEventListener('click', () => {
      generateInvSendAiMessage(false);
    });

    $('#inv-ai-tones')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-inv-ai-tone]');
      if (!btn) return;
      window.Lati2Sound?.tap();
      invSendCtx.tone = btn.dataset.invAiTone || 'romantico';
      $$('#inv-ai-tones [data-inv-ai-tone]').forEach((b) => b.classList.toggle('is-active', b === btn));
      generateInvSendAiMessage(false);
    });

    $('#form-inv-send')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fb = $('#inv-send-feedback');
      const submitBtn = $('#btn-inv-send-submit');
      if (fb) fb.textContent = '';
      const alias = ($('#inv-send-alias')?.value || '').trim().replace(/^@+/, '');
      const message = ($('#inv-send-message')?.value || '').trim();
      const isAnonymous = Boolean($('#inv-send-anon')?.checked);
      if (!alias) {
        if (fb) fb.textContent = 'Escribe el @alias de la persona a quien deseas enviarlo.';
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      try {
        await useInventoryGift(invSendCtx.giftSlug, 'other', {
          skipDialog: true,
          rethrow: true,
          recipientAlias: alias,
          quantity: 1,
          message,
          isAnonymous,
        });
        closeDialog('dialog-inv-send');
      } catch (err) {
        if (fb) fb.textContent = err.message || 'No se pudo enviar este obsequio.';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    $('#btn-acct-tile-credits')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      $('#btn-profile-buy-pack')?.click();
    });

    $('#btn-acct-go-inventory')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      setActiveView('store');
      const invTab = document.querySelector('[data-store-tab="inventory"]');
      if (invTab) invTab.click();
    });

    $('#btn-acct-go-activity')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      window.__lati2SetAccountTab('activity');
    });

    $('#btn-acct-quick-qr')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      $('#btn-opt-share-qr')?.click();
    });

    $('#btn-refresh-activity')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      loadAccountActivity();
    });

    $('#btn-activity-open-outbox')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      $('#btn-open-outbox-profile')?.click();
    });

    function renderLanguagePickerGrid() {
      const grid = $('#lang-picker-grid');
      if (!grid || !window.Lati2I18n) return;
      const activeCode = window.Lati2I18n.getLang();
      grid.innerHTML = window.Lati2I18n.LANGUAGES.map(
        (lang) => `
          <button type="button" class="lang-option-btn ${lang.code === activeCode ? 'is-active' : ''}" data-pick-lang="${escapeHtml(lang.code)}" aria-pressed="${lang.code === activeCode ? 'true' : 'false'}">
            <span class="lang-flag" aria-hidden="true">${lang.flag}</span>
            <span class="lang-meta">
              <strong>${escapeHtml(lang.name)}</strong>
              <span>${escapeHtml(lang.region)}</span>
            </span>
            <span class="lang-check" aria-hidden="true">✓</span>
          </button>`
      ).join('');
    }

    $('#btn-opt-language')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      renderLanguagePickerGrid();
      openDialog('dialog-language');
    });

    $('#lang-picker-grid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-lang]');
      if (!btn || !window.Lati2I18n) return;
      const info = window.Lati2I18n.setLang(btn.dataset.pickLang);
      window.Lati2Sound?.success();
      closeDialog('dialog-language');
      showToast(`${info.flag} ${info.name}`);
    });

    $('#btn-opt-sound')?.addEventListener('click', () => {
      if (window.Lati2Sound) {
        const next = window.Lati2Sound.toggle();
        const headerBtn = $('#btn-toggle-sound');
        if (headerBtn) {
          headerBtn.setAttribute('aria-pressed', String(next));
          headerBtn.title = next ? 'Sonidos activados' : 'Sonidos silenciados';
          headerBtn.innerHTML = `<span class="svg-ico">${ICONS.ui(next ? 'volumeOn' : 'volumeOff')}</span>`;
        }
        syncOptionsControls();
        showToast(next ? '🔊 Sonidos activados' : '🔇 Sonidos silenciados');
      }
    });

    $('#btn-opt-push')?.addEventListener('click', async () => {
      window.Lati2Sound?.tap();
      if (typeof Notification === 'undefined') {
        showToast('Instala Lati2 en tu pantalla de inicio para recibir alertas.');
        return;
      }
      if (Notification.permission === 'denied') {
        showToast('Las alertas están bloqueadas en el navegador. Actívalas en Configuración del sitio.');
        return;
      }
      try {
        const perm = await Notification.requestPermission();
        syncPushCardStatus();
        syncOptionsControls();
        if (perm === 'granted') {
          window.Lati2Sound?.success();
          showToast('¡Alertas activadas en tu celular!');
          fireDeviceNotification('Lati2 · Alertas activas', 'Te avisaremos cuando recibas seguidores, comentarios o regalos.');
        }
      } catch {
        showToast('Activa las notificaciones desde los ajustes de tu navegador.');
      }
    });

    $('#btn-opt-force-update')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      applyLiveAppUpdate();
    });

    $('#btn-opt-share-qr')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (!state.me) {
        openAuthDialog('register');
        return;
      }
      if (state.featured?.alias !== state.me.alias) {
        loadProfileByAlias(state.me.alias, false).then(() => generateStoryCard()).catch(() => {});
      } else {
        generateStoryCard();
      }
    });

    $('#btn-opt-change-pw')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const form = $('#form-change-password');
      if (form) form.reset();
      const fb = $('#chg-pw-feedback');
      if (fb) fb.textContent = '';
      openDialog('dialog-change-password');
    });

    $('#form-change-password')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fb = $('#chg-pw-feedback');
      const currentPassword = $('#chg-current-pw')?.value || '';
      const newPassword = $('#chg-new-pw')?.value || '';
      const confirmPassword = $('#chg-confirm-pw')?.value || '';
      if (fb) fb.textContent = '';

      if (!currentPassword) {
        if (fb) fb.textContent = 'Ingresa tu contraseña actual.';
        return;
      }
      if (newPassword.length < 6) {
        if (fb) fb.textContent = 'La nueva contraseña debe tener mínimo 6 caracteres.';
        return;
      }
      if (newPassword !== confirmPassword) {
        if (fb) fb.textContent = 'Las contraseñas nuevas no coinciden.';
        return;
      }
      try {
        const res = await api('/api/account/password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        window.Lati2Sound?.success();
        closeDialog('dialog-change-password');
        showToast(res.message || 'Contraseña actualizada correctamente.');
      } catch (err) {
        window.Lati2Sound?.error();
        if (fb) fb.textContent = err.message;
      }
    });

    $('#btn-opt-delete-account')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const form = $('#form-delete-account');
      if (form) form.reset();
      const fb = $('#del-acct-feedback');
      if (fb) fb.textContent = '';
      openDialog('dialog-delete-account');
    });

    $('#form-delete-account')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fb = $('#del-acct-feedback');
      const password = $('#del-acct-pw')?.value || '';
      const confirmWord = ($('#del-acct-word')?.value || '').trim().toUpperCase();
      if (fb) fb.textContent = '';

      if (!password) {
        if (fb) fb.textContent = 'Ingresa tu contraseña actual.';
        return;
      }
      if (confirmWord !== 'ELIMINAR') {
        if (fb) fb.textContent = 'Escribe exactamente la palabra ELIMINAR para confirmar.';
        return;
      }
      try {
        const res = await api('/api/account', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password, confirmWord }),
        });
        state.me = null;
        try {
          localStorage.removeItem('latido_session_token');
          localStorage.removeItem(BOOT_CACHE_KEY);
        } catch { /* ok */ }
        closeDialog('dialog-delete-account');
        renderAuthChrome();
        setActiveView('landing');
        showToast(res.message || 'Tu cuenta fue eliminada permanentemente.');
      } catch (err) {
        window.Lati2Sound?.error();
        if (fb) fb.textContent = err.message;
      }
    });

    syncOptionsControls();
  }

  function connectLiveEventSource() {
    if (typeof EventSource === 'undefined' || document.visibilityState === 'hidden') return;
    closeLiveEventSource();
    const es = new EventSource('/api/live/stream');
    activeEventSource = es;

    es.addEventListener('hello', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (!liveKnownBuildId) {
          liveKnownBuildId = data.buildId;
        } else if (data.buildId && data.buildId !== liveKnownBuildId) {
          applyLiveAppUpdate();
        }
      } catch { /* ok */ }
    });

    es.addEventListener('gift_sent', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (state.featured && state.featured.alias === data.recipientAlias) {
          state.featured.giftsReceived = data.giftsReceived;
          state.featured.remainingToRank = data.remainingToRank;
          state.featured.progressPct = data.progressPct;
          state.featured.isRanked = data.isRanked;
          state.featured.rankPosition = data.rankPosition;
          renderHeartProfile();
          triggerHeartCelebration();
          if (data.justEnteredRanking) window.Lati2Sound?.rankUp?.();
          else window.Lati2Sound?.giftSent?.();
          showToast(`${data.giftEmoji || '💖'} ¡@${data.recipientAlias} recibió ${data.quantity > 1 ? `${data.quantity}× ` : ''}${data.giftName} en vivo!`);
        } else if (data.justEnteredRanking) {
          showToast(`🏆 ¡@${data.recipientAlias} acaba de entrar al Top Latidos!`);
        }
        scheduleRankingRefresh();
      } catch { /* ok */ }
    });

    es.addEventListener('follow_updated', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (state.featured && state.featured.alias === data.alias) {
          state.featured.followersCount = data.followersCount;
          const el = $('#owner-stat-followers');
          if (el) el.textContent = Number(data.followersCount || 0).toLocaleString('es-VE');
        }
        scheduleRankingRefresh();
      } catch { /* ok */ }
    });

    es.addEventListener('profile_updated', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (state.featured && state.featured.alias === data.alias) {
          loadProfileByAlias(data.alias, false).catch(() => {});
        }
        scheduleRankingRefresh();
      } catch { /* ok */ }
    });

    es.addEventListener('user_joined', () => {
      if (state.stats) {
        state.stats.totalUsers = Number(state.stats.totalUsers || 0) + 1;
        const pill = $('#ranking-capacity-pill');
        if (pill) pill.textContent = `● En vivo · ${state.stats.totalUsers.toLocaleString('es-VE')} corazones`;
      }
      scheduleRankingRefresh();
    });

    es.addEventListener('user_notification', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        const targetId = data.targetUserId ?? data.userId;
        const n = data.notification || data;
        if (state.me && Number(targetId) === Number(state.me.id)) {
          updateNotificationBadge(data.unreadCount);
          window.Lati2Sound?.notification?.();
          if (navigator.vibrate) try { navigator.vibrate([16, 40, 16]); } catch { /* ok */ }
          const title = n.title || 'Lati2';
          const body = n.body || '';
          showToast(body ? `${title}: ${body}` : title);
          fireDeviceNotification(title, body);
        }
      } catch { /* ok */ }
    });

    es.addEventListener('support_event', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (state.me && Number(data.userId) === Number(state.me.id)) {
          const pane = $('#acct-pane-support');
          const isOpen = pane && !pane.hidden;
          window.__lati2RefreshSupport?.(isOpen);
        }
        if (state.me?.isAdmin) {
          loadAdminSupport();
        }
      } catch { /* ok */ }
    });

    es.addEventListener('photo_activity', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        const alias = data.alias || data.ownerAlias;
        if (state.featured && state.featured.alias === alias) {
          fetchPhotoMetaForFeatured();
        }
        if (
          $('#dialog-lightbox')?.open &&
          state.activePhoto?.ownerAlias === alias &&
          state.activePhoto?.photoUrl === data.photoUrl
        ) {
          refreshActivePhotoSocial();
        }
      } catch { /* ok */ }
    });

    es.addEventListener('dm_event', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (!state.me) return;
        const myId = Number(state.me.id);
        if (Number(data.targetUserId) === myId) {
          if (data.unreadDmCount != null) updateDmBadge(data.unreadDmCount);
          if (data.kind !== 'viewed_once') {
            window.Lati2Sound?.dmIncoming?.();
            if (navigator.vibrate) try { navigator.vibrate(14); } catch { /* ok */ }
          }
        }
        if (Number(data.targetUserId) === myId || Number(data.senderId) === myId) {
          if (typeof window.__lati2OnDmRealtime === 'function') {
            window.__lati2OnDmRealtime(data);
          }
        }
      } catch { /* ok */ }
    });
  }

  function bindV25DmAndBioLinks() {
    // 1. Live 160-character profile description counter (10 more than Instagram's 150)
    const editBioEl = $('#edit-bio');
    const editBioCounter = $('#edit-bio-counter');
    if (editBioEl && editBioCounter) {
      const syncBioCounter = () => {
        const len = String(editBioEl.value || '').length;
        editBioCounter.textContent = `${len} / 160`;
        editBioCounter.classList.toggle('is-near', len >= 140);
      };
      editBioEl.addEventListener('input', syncBioCounter);
      syncBioCounter();
    }

    // 2. Toggle DM Media Shield in Mi Cuenta -> Ajustes (IA Auto vs Estricto)
    $('#btn-opt-dm-shield')?.addEventListener('click', async () => {
      window.Lati2Sound?.tap();
      if (!state.me) {
        openAuthDialog('login');
        return;
      }
      const nextMode = state.me.dmMediaShield === 'strict' ? 'auto' : 'strict';
      try {
        const res = await api('/api/account/dm-shield', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: nextMode }),
        });
        if (res.user) state.me = res.user;
        renderAuthChrome();
        window.Lati2Sound?.success();
        showToast(res.message || 'Preferencia de Escudo IA actualizada.');
      } catch (err) {
        window.Lati2Sound?.error();
        showToast(err.message);
      }
    });

    // 3. V32 Flagship Native 2027 Messenger + Custom Themes + Voice Notes + Archive/Delete + Gestures
    const dmState = {
      tab: 'active', // 'active' | 'requests' | 'archived'
      activeThreads: [],
      requestThreads: [],
      archivedThreads: [],
      activeGroups: [],
      inviteGroups: [],
      archivedGroups: [],
      quickPeople: [],
      inboxLoaded: false,
      inboxReqSeq: 0,
      threadReqSeq: 0,
      quickPeopleLoaded: false,
      openThread: null,
      openGroup: null,
      messages: [],
      pendingFile: null,
      pendingPreviewUrl: '',
      pendingVideoFrame: '',
      pendingViewOnce: false,
      sendingMedia: false,
      openingDirect: false,
      replyTo: null, // { senderName, snippet }
      reactions: new Map(), // msgId -> emoji
      isRecording: false,
      mediaRecorder: null,
      recStream: null,
      recChunks: [],
      recStartAt: 0,
      recTimerId: null,
      recViewOnce: false,
      recShouldSend: false,
      activeAudio: null,
      activeVoiceMsgId: null,
      voiceSpeed: 1,
      multiMode: 'group', // 'group' | 'broadcast'
      multiSelected: new Set(),
      multiEmoji: '💖',
      multiUsers: [],
      multiSubmitting: false,
    };

    const CHAT_PREFS_KEY = 'lati2_chat_prefs_v32';
    const NOTIF_SOUND_LABELS = {
      cristal: 'Cristal',
      latido: 'Latido',
      burbuja: 'Burbuja',
      campana: 'Campana',
      arpegio: 'Arpegio',
    };
    const chatPrefs = { bg: 'seda', bubble: 'auto', font: 'md' };
    try {
      const raw = JSON.parse(localStorage.getItem(CHAT_PREFS_KEY) || '{}');
      if (raw && typeof raw === 'object') {
        if (raw.bg) chatPrefs.bg = raw.bg;
        if (raw.bubble) chatPrefs.bubble = raw.bubble;
        if (raw.font) chatPrefs.font = raw.font;
      }
    } catch { /* ok */ }

    function applyChatPrefs() {
      const shell = $('#dm-shell');
      const preview = $('#dm-custom-preview');
      [shell, preview].forEach((el) => {
        if (!el) return;
        el.dataset.chatBg = chatPrefs.bg;
        el.dataset.chatBubble = chatPrefs.bubble;
        el.dataset.chatFont = chatPrefs.font;
      });
      $$('[data-set-chat-bg]').forEach((b) => b.classList.toggle('is-active', b.dataset.setChatBg === chatPrefs.bg));
      $$('[data-set-chat-bubble]').forEach((b) =>
        b.classList.toggle('is-active', b.dataset.setChatBubble === chatPrefs.bubble)
      );
      $$('[data-set-chat-font]').forEach((b) =>
        b.classList.toggle('is-active', b.dataset.setChatFont === chatPrefs.font)
      );
      const curSound = window.Lati2Sound?.getNotifSound?.() || 'cristal';
      $$('[data-set-notif-sound]').forEach((b) =>
        b.classList.toggle('is-active', b.dataset.setNotifSound === curSound)
      );
      const outboxLbl = $('#notif-sound-current-label');
      if (outboxLbl) outboxLbl.textContent = NOTIF_SOUND_LABELS[curSound] || 'Cristal';
      try {
        localStorage.setItem(CHAT_PREFS_KEY, JSON.stringify(chatPrefs));
      } catch { /* ok */ }
    }
    applyChatPrefs();

    function openChatCustomizeModal() {
      applyChatPrefs();
      const dlg = $('#dialog-dm-customize');
      if (dlg && !dlg.open) dlg.showModal();
    }

    function formatDurationSec(sec) {
      const s = Math.max(0, Math.round(Number(sec || 0)));
      const m = Math.floor(s / 60);
      const rem = s % 60;
      return `${m}:${String(rem).padStart(2, '0')}`;
    }

    function formatDmTime(iso) {
      if (!iso) return '';
      try {
        const normalized = String(iso).includes('T') ? iso : `${String(iso).replace(' ', 'T')}Z`;
        const d = new Date(normalized);
        if (Number.isNaN(d.getTime())) return '';
        return d.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
      } catch {
        return '';
      }
    }

    function parseIsoMs(iso) {
      if (!iso) return 0;
      const normalized = String(iso).includes('T') ? iso : `${String(iso).replace(' ', 'T')}Z`;
      const ms = Date.parse(normalized);
      return Number.isNaN(ms) ? 0 : ms;
    }

    // Live VisualViewport Keyboard Lock: guarantees composer bar NEVER disappears on iPhone/Android
    // without shifting the fixed thread pane off-screen when Safari's toolbar/scroll changes!
    function syncDmVisualViewport() {
      const root = document.documentElement;
      if (!document.body.classList.contains('dm-thread-open')) {
        root.style.removeProperty('--dm-vvh');
        root.style.removeProperty('--dm-vv-top');
        return;
      }
      const vv = window.visualViewport;
      const keyboardOpen = Boolean(vv && vv.height > 180 && vv.height < window.innerHeight - 90);
      if (keyboardOpen) {
        root.style.setProperty('--dm-vvh', `${Math.round(vv.height)}px`);
        root.style.setProperty('--dm-vv-top', `${Math.max(0, Math.round(vv.offsetTop))}px`);
      } else {
        const pxH = Math.round(vv?.height || window.innerHeight || 0);
        root.style.setProperty('--dm-vvh', pxH >= 320 ? `${pxH}px` : '100dvh');
        root.style.setProperty('--dm-vv-top', '0px');
      }
    }

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => {
        syncDmVisualViewport();
        if (document.body.classList.contains('dm-thread-open')) scrollDmToBottom(false);
      });
      window.visualViewport.addEventListener('scroll', syncDmVisualViewport);
    }
    window.addEventListener('resize', syncDmVisualViewport);

    function closeThreadPopover() {
      const pop = $('#dm-thread-popover');
      const btn = $('#btn-dm-thread-menu');
      if (pop) pop.hidden = true;
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }

    function syncDmThreadBodyClass() {
      const wasOpen = document.body.classList.contains('dm-thread-open');
      const isOpen = Boolean(state.activeView === 'chat' && (dmState.openThread || dmState.openGroup));
      document.documentElement.classList.toggle('dm-thread-open', isOpen);
      document.body.classList.toggle('dm-thread-open', isOpen);
      const pane = $('#dm-thread-pane');
      if (pane) {
        pane.style.transform = '';
        pane.classList.remove('is-gesture-dragging', 'is-gesture-animating');
      }
      if (isOpen && !wasOpen) {
        try { window.scrollTo(0, 0); } catch { /* ok */ }
      }
      if (!isOpen) closeThreadPopover();
      syncDmVisualViewport();
    }

    function syncComposerActionButton() {
      const input = $('#dm-text-input');
      const sendBtn = $('#btn-dm-send');
      const voiceBtn = $('#btn-dm-voice');
      const hasTextOrMedia = Boolean((input?.value || '').trim() || dmState.pendingFile);
      const canSendMedia = dmState.openGroup ? dmState.openGroup.canSendMedia : dmState.openThread?.canSendMedia;
      const canSendMsg = dmState.openGroup ? dmState.openGroup.canSendMessages : dmState.openThread?.canSendMessages;

      if (voiceBtn && sendBtn) {
        const showVoice = !hasTextOrMedia && Boolean(canSendMedia) && !dmState.isRecording;
        voiceBtn.hidden = !showVoice;
        voiceBtn.disabled = !canSendMedia || dmState.sendingMedia;
        sendBtn.hidden = showVoice;
        sendBtn.disabled = !canSendMsg || dmState.sendingMedia;
      }
    }

    function clearReplyQuote() {
      dmState.replyTo = null;
      const bar = $('#dm-reply-bar');
      if (bar) bar.hidden = true;
    }

    function setReplyQuote(senderName, snippet) {
      const cleanSnippet = String(snippet || '').replace(/\s+/g, ' ').trim().slice(0, 90);
      if (!cleanSnippet) return;
      dmState.replyTo = { senderName: senderName || 'Mensaje', snippet: cleanSnippet };
      const bar = $('#dm-reply-bar');
      const senderEl = $('#dm-reply-sender');
      const textEl = $('#dm-reply-text');
      if (senderEl) senderEl.textContent = `Respondiendo a ${dmState.replyTo.senderName}`;
      if (textEl) textEl.textContent = dmState.replyTo.snippet;
      if (bar) bar.hidden = false;
      $('#dm-text-input')?.focus();
      window.Lati2Sound?.swipe?.();
    }

    function syncViewOnceToggleUi() {
      const btn = $('#btn-dm-toggle-view-once');
      const lbl = $('#dm-vo-toggle-label');
      if (btn) btn.setAttribute('aria-pressed', String(Boolean(dmState.pendingViewOnce)));
      if (lbl) lbl.textContent = dmState.pendingViewOnce ? 'Ver una sola vez: Sí' : 'Ver una sola vez: No';
    }

    function clearPendingMedia() {
      dmState.pendingFile = null;
      dmState.pendingVideoFrame = '';
      dmState.pendingViewOnce = false;
      if (dmState.pendingPreviewUrl) {
        try { URL.revokeObjectURL(dmState.pendingPreviewUrl); } catch { /* ok */ }
        dmState.pendingPreviewUrl = '';
      }
      const inp = $('#dm-media-input');
      if (inp) inp.value = '';
      const bar = $('#dm-media-preview-bar');
      if (bar) bar.hidden = true;
      const wrap = $('#dm-preview-thumb-wrap');
      if (wrap) wrap.innerHTML = '';
      syncViewOnceToggleUi();
      syncComposerActionButton();
    }

    // Fast client-side JPEG compressor for instant mobile chat photo uploads (~15x faster than raw 8MB camera files!)
    async function compressChatPhoto(file, { maxDim = 1280, quality = 0.82 } = {}) {
      if (!file || typeof document === 'undefined') return file;
      const mime = String(file.type || '').toLowerCase();
      if (!mime.startsWith('image/') || mime === 'image/gif') return file;
      try {
        let source = null;
        let width = 0;
        let height = 0;
        let cleanup = () => {};

        if (typeof createImageBitmap === 'function') {
          try {
            const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
            source = bmp;
            width = bmp.width;
            height = bmp.height;
            cleanup = () => { try { bmp.close(); } catch { /* ok */ } };
          } catch {
            source = null;
          }
        }
        if (!source) {
          const objUrl = URL.createObjectURL(file);
          const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = objUrl;
          });
          source = img;
          width = img.naturalWidth || img.width;
          height = img.naturalHeight || img.height;
          cleanup = () => URL.revokeObjectURL(objUrl);
        }
        if (!width || !height) {
          cleanup();
          return file;
        }
        const scale = Math.min(1, maxDim / Math.max(width, height));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(source, 0, 0, targetW, targetH);
        cleanup();
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (!blob || blob.size === 0) return file;
        const baseName = String(file.name || 'foto').replace(/\.[^.]+$/, '');
        return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
      } catch {
        return file;
      }
    }

    // Lightweight 1-frame snapshot for video files so the server neural net can auto-detect explicit videos too!
    function extractVideoFrameForNeuralNet(previewUrl) {
      return new Promise((resolve) => {
        const done = (frame) => resolve(frame || '');
        const timer = setTimeout(() => done(''), 1400);
        const vid = document.createElement('video');
        vid.muted = true;
        vid.playsInline = true;
        vid.preload = 'metadata';
        vid.onloadeddata = () => {
          try {
            vid.currentTime = Math.min(0.6, (vid.duration || 1) * 0.2);
          } catch {
            clearTimeout(timer);
            done('');
          }
        };
        vid.onseeked = () => {
          clearTimeout(timer);
          try {
            const c = document.createElement('canvas');
            c.width = 224;
            c.height = 224;
            c.getContext('2d').drawImage(vid, 0, 0, 224, 224);
            done(c.toDataURL('image/jpeg', 0.72));
          } catch {
            done('');
          }
        };
        vid.onerror = () => { clearTimeout(timer); done(''); };
        vid.src = previewUrl;
      });
    }

    function closeAllSwipeTrays(exceptEl = null) {
      $$('.dm-swipe-item.is-tray-open').forEach((item) => {
        if (item === exceptEl) return;
        item.classList.remove('is-tray-open');
        const fg = item.querySelector('.dm-swipe-foreground');
        if (fg) fg.style.transform = '';
      });
    }

    let pendingConfirmResolve = null;
    function askDmDeleteConfirm({ title, desc }) {
      return new Promise((resolve) => {
        const dlg = $('#dialog-dm-confirm');
        if (!dlg) {
          resolve(true);
          return;
        }
        const titleEl = $('#dm-confirm-title');
        const descEl = $('#dm-confirm-desc');
        if (titleEl) titleEl.textContent = title || '¿Eliminar chat?';
        if (descEl) descEl.textContent = desc || 'Esta conversación se eliminará de tu bandeja.';
        pendingConfirmResolve = resolve;
        if (!dlg.open) dlg.showModal();
      });
    }

    $('#btn-dm-confirm-ok')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const dlg = $('#dialog-dm-confirm');
      const fn = pendingConfirmResolve;
      pendingConfirmResolve = null;
      if (dlg?.open) dlg.close();
      if (fn) fn(true);
    });
    $('#btn-dm-confirm-cancel')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const dlg = $('#dialog-dm-confirm');
      const fn = pendingConfirmResolve;
      pendingConfirmResolve = null;
      if (dlg?.open) dlg.close();
      if (fn) fn(false);
    });
    $('#dialog-dm-confirm')?.addEventListener('close', () => {
      if (pendingConfirmResolve) {
        const fn = pendingConfirmResolve;
        pendingConfirmResolve = null;
        fn(false);
      }
    });

    let activeSheetTarget = null;
    function openDmRowActionSheet(target) {
      activeSheetTarget = target;
      const dlg = $('#dialog-dm-row-actions');
      if (!dlg) return;
      const titleEl = $('#dm-sheet-title');
      const subEl = $('#dm-sheet-sub');
      const arcIco = $('#dm-sheet-archive-ico');
      const arcLbl = $('#dm-sheet-archive-label');
      const isArc = Boolean(target.isArchived);
      if (titleEl) titleEl.textContent = target.label || 'Opciones del chat';
      if (subEl) subEl.textContent = target.kind === 'group' ? 'Grupo privado en Lati2' : 'Conversación privada en Lati2';
      if (arcIco) arcIco.textContent = isArc ? '📂' : '📦';
      if (arcLbl) {
        arcLbl.textContent = isArc
          ? target.kind === 'group'
            ? 'Sacar grupo de archivados'
            : 'Sacar chat de archivados'
          : target.kind === 'group'
          ? 'Archivar grupo'
          : 'Archivar chat';
      }
      if (!dlg.open) dlg.showModal();
    }

    $('#btn-dm-sheet-open')?.addEventListener('click', () => {
      const target = activeSheetTarget;
      const dlg = $('#dialog-dm-row-actions');
      if (dlg?.open) dlg.close();
      if (!target) return;
      window.Lati2Sound?.tap();
      if (target.kind === 'group') openDmGroupById(target.id);
      else openDmThreadById(target.id);
    });
    $('#btn-dm-sheet-archive')?.addEventListener('click', () => {
      const target = activeSheetTarget;
      const dlg = $('#dialog-dm-row-actions');
      if (dlg?.open) dlg.close();
      if (!target) return;
      archiveDmChat(target.kind, target.id, !target.isArchived);
    });
    $('#btn-dm-sheet-delete')?.addEventListener('click', () => {
      const target = activeSheetTarget;
      const dlg = $('#dialog-dm-row-actions');
      if (dlg?.open) dlg.close();
      if (!target) return;
      deleteDmChat(target.kind, target.id, target.label);
    });

    async function archiveDmChat(kind, id, archived) {
      try {
        const endpoint =
          kind === 'group' ? `/api/chat/groups/${id}/archive` : `/api/chat/threads/${id}/archive`;
        const res = await api(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ archived }),
        });
        if (typeof res.totalUnread === 'number') updateDmBadge(res.totalUnread);
        window.Lati2Sound?.swipe?.();
        showToast(res.message || (archived ? '📦 Chat archivado.' : '📂 Chat devuelto a tu bandeja.'));
        const isCurrentOpen =
          (kind === 'group' && dmState.openGroup && Number(dmState.openGroup.id) === Number(id)) ||
          (kind === 'dm' && dmState.openThread && Number(dmState.openThread.id) === Number(id));
        if (isCurrentOpen && archived) {
          dmState.openThread = null;
          dmState.openGroup = null;
          clearPendingMedia();
          clearReplyQuote();
          renderDmThread();
        }
        await loadDmInbox({ keepOpenThread: Boolean(!archived && isCurrentOpen) });
      } catch (err) {
        window.Lati2Sound?.error?.();
        showToast(err.message || 'No se pudo archivar el chat.');
      }
    }

    async function deleteDmChat(kind, id, label = '') {
      const ok = await askDmDeleteConfirm({
        title: kind === 'group' ? `¿Eliminar «${label || 'este grupo'}»?` : `¿Eliminar chat con ${label || 'este usuario'}?`,
        desc:
          kind === 'group'
            ? 'Saldrás de este grupo y desaparecerá de tu bandeja de mensajes.'
            : 'Esta conversación y su historial se eliminarán de tu bandeja al instante.',
      });
      if (!ok) return;
      try {
        const endpoint = kind === 'group' ? `/api/chat/groups/${id}` : `/api/chat/threads/${id}`;
        const res = await api(endpoint, { method: 'DELETE' });
        if (typeof res.totalUnread === 'number') updateDmBadge(res.totalUnread);
        if (typeof res.unreadNotifications === 'number') updateNotificationBadge(res.unreadNotifications);
        window.Lati2Sound?.success?.();
        showToast(res.message || '🗑️ Chat eliminado.');
        const isCurrentOpen =
          (kind === 'group' && dmState.openGroup && Number(dmState.openGroup.id) === Number(id)) ||
          (kind === 'dm' && dmState.openThread && Number(dmState.openThread.id) === Number(id));
        if (isCurrentOpen) {
          dmState.openThread = null;
          dmState.openGroup = null;
          clearPendingMedia();
          clearReplyQuote();
          renderDmThread();
        }
        // Optimistic immediate removal from local arrays
        if (kind === 'group') {
          dmState.activeGroups = dmState.activeGroups.filter((x) => Number(x.id) !== Number(id));
          dmState.inviteGroups = dmState.inviteGroups.filter((x) => Number(x.id) !== Number(id));
          dmState.archivedGroups = dmState.archivedGroups.filter((x) => Number(x.id) !== Number(id));
        } else {
          dmState.activeThreads = dmState.activeThreads.filter((x) => Number(x.id) !== Number(id));
          dmState.requestThreads = dmState.requestThreads.filter((x) => Number(x.id) !== Number(id));
          dmState.archivedThreads = dmState.archivedThreads.filter((x) => Number(x.id) !== Number(id));
        }
        renderDmInbox();
        await loadDmInbox({ keepOpenThread: false });
      } catch (err) {
        window.Lati2Sound?.error?.();
        showToast(err.message || 'No se pudo eliminar el chat.');
      }
    }

    function renderDmInbox() {
      const list = $('#dm-threads-list');
      const reqBadge = $('#dm-req-tab-badge');
      const archBadge = $('#dm-arch-tab-badge');
      const hintBar = $('#dm-swipe-hint-bar');
      const reqCount = dmState.requestThreads.length + dmState.inviteGroups.length;
      const archCount = dmState.archivedThreads.length + dmState.archivedGroups.length;
      if (reqBadge) {
        reqBadge.textContent = String(reqCount);
        reqBadge.hidden = reqCount <= 0;
      }
      if (archBadge) {
        archBadge.textContent = String(archCount);
        archBadge.hidden = archCount <= 0;
      }
      $$('[data-dm-tab]').forEach((b) => {
        const active = b.dataset.dmTab === dmState.tab;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (!list) return;

      const combined =
        dmState.tab === 'requests'
          ? [
              ...dmState.inviteGroups.map((g) => ({ kind: 'group', item: g, ts: parseIsoMs(g.lastMessageAt) })),
              ...dmState.requestThreads.map((t) => ({ kind: 'dm', item: t, ts: parseIsoMs(t.lastMessageAt) })),
            ]
          : dmState.tab === 'archived'
          ? [
              ...dmState.archivedGroups.map((g) => ({ kind: 'group', item: g, ts: parseIsoMs(g.lastMessageAt) })),
              ...dmState.archivedThreads.map((t) => ({ kind: 'dm', item: t, ts: parseIsoMs(t.lastMessageAt) })),
            ]
          : [
              ...dmState.activeGroups.map((g) => ({ kind: 'group', item: g, ts: parseIsoMs(g.lastMessageAt) })),
              ...dmState.activeThreads.map((t) => ({ kind: 'dm', item: t, ts: parseIsoMs(t.lastMessageAt) })),
            ];
      combined.sort((a, b) => b.ts - a.ts);

      if (hintBar) hintBar.hidden = !combined.length || dmState.tab === 'requests';

      if (!combined.length) {
        list.innerHTML =
          dmState.tab === 'requests'
            ? `<div class="dm-empty-state">
                <div class="dm-empty-ico"><span class="svg-ico">${ICONS.ui('shield')}</span></div>
                <strong>No tienes solicitudes pendientes</strong>
                <p>Cuando alguien nuevo quiera chatear contigo o te invite a un grupo, aparecerá aquí para que decidas.</p>
              </div>`
            : dmState.tab === 'archived'
            ? `<div class="dm-empty-state">
                <div class="dm-empty-ico">📦</div>
                <strong>Sin chats archivados</strong>
                <p>Toca ⋯ en cualquier chat o deslízalo a la izquierda para archivarlo y mantener tu bandeja limpia.</p>
              </div>`
            : `<div class="dm-empty-state">
                <div class="dm-empty-ico"><span class="svg-ico">${ICONS.ui('send')}</span></div>
                <strong>¡Rompe el hielo en Lati2!</strong>
                <p>Toca cualquier perfil arriba, arma un grupo privado o envía un mensaje a varias personas al instante.</p>
                <div class="dm-empty-quick-btns">
                  <button type="button" class="dm-empty-cta is-primary" data-dm-empty-action="group">👥 Crear grupo</button>
                  <button type="button" class="dm-empty-cta" data-dm-empty-action="broadcast">✨ Enviar a varios</button>
                </div>
              </div>`;
        return;
      }

      list.innerHTML = combined
        .map((entry) => {
          const isArchivedTab = dmState.tab === 'archived';
          const arcLabel = isArchivedTab ? 'Sacar' : 'Archivar';
          const arcIcon = isArchivedTab ? '📂' : '📦';
          const nextArchiveVal = isArchivedTab ? '0' : '1';

          if (entry.kind === 'group') {
            const g = entry.item;
            const tagHtml = g.isPendingInvite
              ? '<span class="dm-pill-tag is-req">Invitación</span>'
              : `<span class="dm-pill-tag is-group-tag">Grupo · ${g.acceptedCount || g.memberCount || 1}</span>`;
            return `
              <div class="dm-swipe-item" data-swipe-kind="group" data-swipe-id="${g.id}">
                <div class="dm-swipe-actions-tray">
                  <button type="button" class="dm-swipe-act-btn is-archive" data-dm-archive-kind="group" data-dm-archive-id="${g.id}" data-dm-archive-val="${nextArchiveVal}">
                    <span aria-hidden="true">${arcIcon}</span>
                    <span>${arcLabel}</span>
                  </button>
                  <button type="button" class="dm-swipe-act-btn is-delete" data-dm-delete-kind="group" data-dm-delete-id="${g.id}" data-dm-delete-label="${escapeHtml(g.name)}">
                    <span aria-hidden="true">🗑️</span>
                    <span>Eliminar</span>
                  </button>
                </div>
                <div class="dm-swipe-foreground">
                  <button type="button" class="dm-thread-row ${g.isPendingInvite ? 'is-unread' : ''}" data-open-dm-group="${g.id}">
                    <span class="dm-group-avatar-badge" aria-hidden="true">${escapeHtml(g.avatarEmoji || '💖')}</span>
                    <span class="dm-thread-meta">
                      <span class="dm-thread-top">
                        <strong>${escapeHtml(g.name)}</strong>
                        <span class="dm-thread-time">${escapeHtml(formatDmTime(g.lastMessageAt))}</span>
                      </span>
                      <span class="dm-thread-bottom">
                        <span class="dm-thread-preview">${escapeHtml(g.lastMessagePreview || `${g.memberCount} participantes`)}</span>
                        ${tagHtml}
                      </span>
                    </span>
                  </button>
                  <button type="button" class="dm-row-more-btn" data-dm-toggle-tray data-dm-row-kind="group" data-dm-row-id="${g.id}" data-dm-row-label="${escapeHtml(g.name)}" data-dm-row-archived="${isArchivedTab ? '1' : '0'}" aria-label="Archivar o eliminar">⋯</button>
                </div>
              </div>`;
          }

          const t = entry.item;
          const u = t.otherUser;
          const isUnread = t.unreadCount > 0 || t.isPendingIncoming;
          const tagHtml = t.isPendingIncoming
            ? '<span class="dm-pill-tag is-req">Permiso</span>'
            : t.isPendingOutgoing
            ? '<span class="dm-pill-tag is-wait">Esperando</span>'
            : t.unreadCount > 0
            ? `<span class="dm-unread-count-pill" aria-label="${t.unreadCount} sin leer">${t.unreadCount > 9 ? '9+' : t.unreadCount}</span>`
            : '';
          return `
            <div class="dm-swipe-item" data-swipe-kind="dm" data-swipe-id="${t.id}">
              <div class="dm-swipe-actions-tray">
                <button type="button" class="dm-swipe-act-btn is-archive" data-dm-archive-kind="dm" data-dm-archive-id="${t.id}" data-dm-archive-val="${nextArchiveVal}">
                  <span aria-hidden="true">${arcIcon}</span>
                  <span>${arcLabel}</span>
                </button>
                <button type="button" class="dm-swipe-act-btn is-delete" data-dm-delete-kind="dm" data-dm-delete-id="${t.id}" data-dm-delete-label="${escapeHtml(u.displayName)}">
                  <span aria-hidden="true">🗑️</span>
                  <span>Eliminar</span>
                </button>
              </div>
              <div class="dm-swipe-foreground">
                <button type="button" class="dm-thread-row ${isUnread ? 'is-unread' : ''}" data-open-dm-thread="${t.id}">
                  <span class="dm-thread-avatar-wrap">
                    <img src="${escapeHtml(u.avatarUrl || '/assets/brand/app-icon.jpg')}" alt="${escapeHtml(u.displayName)}">
                  </span>
                  <span class="dm-thread-meta">
                    <span class="dm-thread-top">
                      <strong>${escapeHtml(u.displayName)}</strong>
                      <span class="dm-thread-time">${escapeHtml(formatDmTime(t.lastMessageAt))}</span>
                    </span>
                    <span class="dm-thread-bottom">
                      <span class="dm-thread-preview">${escapeHtml(t.lastMessagePreview || `@${u.alias}`)}</span>
                      ${tagHtml}
                    </span>
                  </span>
                </button>
                <button type="button" class="dm-row-more-btn" data-dm-toggle-tray data-dm-row-kind="dm" data-dm-row-id="${t.id}" data-dm-row-label="${escapeHtml(u.displayName)}" data-dm-row-archived="${isArchivedTab ? '1' : '0'}" aria-label="Archivar o eliminar">⋯</button>
              </div>
            </div>`;
        })
        .join('');
    }

    function formatDmDatePill(iso) {
      if (!iso) return '';
      try {
        const normalized = String(iso).includes('T') ? iso : `${String(iso).replace(' ', 'T')}Z`;
        const d = new Date(normalized);
        if (Number.isNaN(d.getTime())) return '';
        const now = new Date();
        const sameDay = (a, b) =>
          a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
        if (sameDay(d, now)) return 'Hoy';
        const yest = new Date(now);
        yest.setDate(now.getDate() - 1);
        if (sameDay(d, yest)) return 'Ayer';
        return d.toLocaleDateString('es-VE', { day: 'numeric', month: 'short' });
      } catch {
        return '';
      }
    }

    function buildVoicePlayerHtml(m, timeLabel, ticksHtml) {
      const seed = Number(String(m.id || '7').replace(/\D/g, '').slice(-4)) || 17;
      const bars = Array.from({ length: 22 }, (_, i) => {
        const h = 24 + ((Math.abs(Math.sin(seed * 0.7 + i * 0.85)) * 76) | 0);
        return `<span class="dm-voice-bar" data-bar-idx="${i}" style="height:${Math.min(100, h)}%"></span>`;
      }).join('');
      const durText = formatDurationSec(m.audioDuration || 0);
      return `
        <div class="dm-voice-player" data-voice-msg-id="${escapeHtml(String(m.id))}" data-voice-url="${escapeHtml(m.mediaUrl)}" data-voice-dur="${Number(m.audioDuration || 0)}">
          <button type="button" class="dm-voice-play-btn" data-voice-toggle="${escapeHtml(String(m.id))}" aria-label="Reproducir nota de voz">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><polygon points="7 4 20 12 7 20 7 4"/></svg>
          </button>
          <div class="dm-voice-mid">
            <div class="dm-voice-wave" data-voice-seek="${escapeHtml(String(m.id))}">${bars}</div>
            <div class="dm-voice-foot">
              <span class="dm-voice-time-lbl">${escapeHtml(durText)}</span>
              <span style="display:inline-flex;align-items:center;gap:6px;">
                <button type="button" class="dm-voice-speed-btn" data-voice-speed="${escapeHtml(String(m.id))}">1×</button>
                <span>${escapeHtml(timeLabel)}</span>${ticksHtml}
              </span>
            </div>
          </div>
        </div>`;
    }

    function formatBubbleBodyHtml(rawText) {
      const text = String(rawText || '');
      if (!text) return '';
      if (text.startsWith('↩ ')) {
        const nl = text.indexOf('\n');
        if (nl > 0) {
          const quotePart = text.slice(2, nl).trim();
          const mainPart = text.slice(nl + 1).trim();
          return `<span class="dm-quoted-line">${escapeHtml(quotePart)}</span><span class="dm-msg-text">${escapeHtml(mainPart)}</span>`;
        }
      }
      return `<span class="dm-msg-text">${escapeHtml(text)}</span>`;
    }

    function buildDmMessageHtml(m, g, t, { isGrouped = false, showAvatar = true } = {}) {
      const isViewOnce = Boolean(m.viewOnce);
      const isAudio = m.mediaType === 'audio';
      const hasMedia = Boolean(m.mediaUrl || isViewOnce);
      const isMediaOnlyVisual = Boolean(
        !isViewOnce &&
          !isAudio &&
          m.mediaUrl &&
          !m.body &&
          !m.shouldBlurForViewer &&
          !(m.isSensitive && m.isMine)
      );
      const senderAlias = g ? m.senderAlias || '' : t?.otherUser?.alias || '';
      const senderName = g ? m.senderName || 'Usuario' : t?.otherUser?.displayName || 'Usuario';
      const senderAvatar = g
        ? m.senderAvatar || '/assets/brand/app-icon.jpg'
        : t?.otherUser?.avatarUrl || '/assets/brand/app-icon.jpg';
      const kindWord = isAudio ? 'Nota de voz' : m.mediaType === 'video' ? 'Video' : 'Foto';
      const timeLabel = m.isPending ? 'Enviando…' : formatDmTime(m.createdAt);
      const ticksHtml =
        m.isMine && !m.isPending
          ? `<span class="dm-read-ticks ${m.isRead ? 'is-read' : ''}" aria-hidden="true">${m.isRead ? '✓✓' : '✓'}</span>`
          : '';
      const inlineStampHtml = `<span class="dm-inline-stamp"><span>${escapeHtml(timeLabel)}</span>${ticksHtml}</span>`;
      let mediaHtml = '';

      if (isViewOnce) {
        if (m.isMine) {
          const statusLabel = m.viewedOnce ? 'Abierta · Expirada' : 'Enviada · Desaparece al abrir';
          mediaHtml = `
            <div class="dm-vo-card ${m.viewedOnce ? 'is-expired' : 'is-unopened'}">
              <div class="dm-vo-row">
                <span class="dm-vo-circle" aria-hidden="true">${m.viewedOnce ? '✓' : '1'}</span>
                <div class="dm-vo-text">
                  <strong>${kindWord} (1 vez)</strong>
                  <span>${statusLabel}</span>
                </div>
              </div>
              ${m.isSensitive ? '<div class="dm-sender-shield-tag">🛡️ Protegida con aviso IA al receptor</div>' : ''}
            </div>`;
        } else if (m.viewedOnce || !m.canOpenOnce) {
          mediaHtml = `
            <div class="dm-vo-card is-expired">
              <div class="dm-vo-row">
                <span class="dm-vo-circle" aria-hidden="true">✓</span>
                <div class="dm-vo-text">
                  <strong>${kindWord} abierta · Expirada</strong>
                  <span>Ya no se puede volver a abrir</span>
                </div>
              </div>
            </div>`;
        } else if (m.isSensitive) {
          mediaHtml = `
            <div class="dm-vo-card is-unopened is-sensitive-vo">
              <div class="dm-vo-row">
                <span class="dm-vo-circle is-light" aria-hidden="true">1</span>
                <div class="dm-vo-text">
                  <strong>⚠️ Contenido explícito · Ver 1 vez</strong>
                  <span>${escapeHtml(m.sensitivityReason || 'Bloqueado automáticamente por Escudo IA. ¿Deseas abrirlo 1 sola vez?')}</span>
                </div>
              </div>
              <div class="dm-sensitive-actions">
                <button type="button" class="dm-vo-open-btn" data-dm-open-once-id="${m.id}">Aceptar y ver (1 vez)</button>
                <button type="button" class="btn-dm-keep-hidden" data-dm-block-sender="${escapeHtml(senderAlias)}" data-dm-block-name="${escapeHtml(senderName)}">Bloquear</button>
              </div>
            </div>`;
        } else {
          mediaHtml = `
            <div class="dm-vo-card is-unopened">
              <div class="dm-vo-row">
                <span class="dm-vo-circle" aria-hidden="true">1</span>
                <div class="dm-vo-text">
                  <strong>${kindWord} · 1 sola vez</strong>
                  <span>${isAudio ? 'Toca para escuchar · Desaparece al cerrar' : 'Toca para abrir · Desaparece al cerrar'}</span>
                </div>
              </div>
              <button type="button" class="dm-vo-open-btn" data-dm-open-once-id="${m.id}">${isAudio ? 'Escuchar (1 vez)' : 'Abrir (1 vez)'}</button>
            </div>`;
        }
      } else if (m.mediaUrl) {
        if (isAudio) {
          mediaHtml = buildVoicePlayerHtml(m, timeLabel, ticksHtml);
        } else if (m.shouldBlurForViewer) {
          const mediaKindLabel = m.mediaType === 'video' ? 'Video explícito detectado' : 'Foto explícita detectada';
          const backdropEl =
            m.mediaType === 'video'
              ? `<video class="dm-sensitive-backdrop" src="${escapeHtml(m.mediaUrl)}" muted playsinline preload="metadata"></video>`
              : `<img class="dm-sensitive-backdrop" src="${escapeHtml(m.mediaUrl)}" alt="Contenido protegido">`;
          mediaHtml = `
            <div class="dm-sensitive-wrap">
              ${backdropEl}
              <div class="dm-sensitive-card">
                <div class="dm-sensitive-ico"><span class="svg-ico">${ICONS.ui('eyeOff')}</span></div>
                <span class="dm-sensitive-badge">🛡️ ${escapeHtml(mediaKindLabel)}</span>
                <p class="dm-sensitive-q">¿Deseas ver este contenido?</p>
                <p class="dm-sensitive-reason">${escapeHtml(m.sensitivityReason || 'Bloqueado parcialmente de forma automática por el Escudo IA de Lati2.')}</p>
                <div class="dm-sensitive-actions">
                  <button type="button" class="btn-dm-reveal" data-dm-reveal-id="${m.id}">Sí, aceptar y ver</button>
                  <button type="button" class="btn-dm-keep-hidden" data-dm-block-sender="${escapeHtml(senderAlias)}" data-dm-block-name="${escapeHtml(senderName)}">Rechazar · Bloquear</button>
                </div>
              </div>
            </div>`;
        } else {
          const hideAgainBtn =
            m.isSensitive && !m.isMine
              ? `<button type="button" class="dm-hide-again-btn" data-dm-hide-id="${m.id}">Ocultar</button>`
              : '';
          const senderShieldNote =
            m.isSensitive && m.isMine
              ? `<div class="dm-sender-shield-tag">🛡️ Enviado con bloqueo previo automático al receptor</div>`
              : '';
          const floatStamp = isMediaOnlyVisual
            ? `<span class="dm-media-float-stamp"><span>${escapeHtml(timeLabel)}</span>${ticksHtml}</span>`
            : '';
          if (m.mediaType === 'video') {
            mediaHtml = `
              <div class="dm-media-wrap">
                <video class="dm-media-video" src="${escapeHtml(m.mediaUrl)}" controls playsinline preload="metadata"></video>
                ${hideAgainBtn}${floatStamp}
              </div>${senderShieldNote}`;
          } else {
            mediaHtml = `
              <div class="dm-media-wrap">
                <img class="dm-media-img" src="${escapeHtml(m.mediaUrl)}" alt="Foto enviada en chat" decoding="async" data-dm-zoom-img="${escapeHtml(m.mediaUrl)}">
                ${hideAgainBtn}${floatStamp}
              </div>${senderShieldNote}`;
          }
        }
      }

      const bodyHtml = m.body
        ? `<div class="${hasMedia ? 'dm-bubble-caption' : 'dm-bubble-text-wrap'}">${formatBubbleBodyHtml(m.body)}${!isAudio && !isMediaOnlyVisual ? inlineStampHtml : ''}</div>`
        : !isAudio && !isMediaOnlyVisual
        ? `<div class="dm-bubble-caption" style="padding-top:2px;">${inlineStampHtml}</div>`
        : '';

      const groupSenderTag =
        g && !m.isMine && !isGrouped
          ? `<span class="dm-sender-mini-label">${escapeHtml(m.senderName || 'Usuario')} (@${escapeHtml(m.senderAlias || '')})</span>`
          : '';
      const peerAvatarHtml = !m.isMine
        ? showAvatar
          ? `<img class="dm-msg-mini-avatar" src="${escapeHtml(senderAvatar)}" alt="${escapeHtml(senderName)}" decoding="async">`
          : '<span class="dm-msg-avatar-spacer" aria-hidden="true"></span>'
        : '';
      const reactionEmoji = dmState.reactions.get(String(m.id)) || '';
      const reactionHtml = reactionEmoji
        ? `<span class="dm-bubble-react" aria-label="Reacción">${reactionEmoji}</span>`
        : '';
      const replyPreviewSnippet = m.body
        ? m.body.slice(0, 70)
        : isAudio
        ? '🎤 Nota de voz'
        : m.mediaType === 'video'
        ? '🎥 Video'
        : '📷 Foto';

      return `
        <div class="dm-msg-row ${m.isMine ? 'is-mine' : 'is-peer'} ${m.isPending ? 'is-pending' : ''} ${isGrouped ? 'is-grouped' : ''}" data-dm-msg-id="${escapeHtml(String(m.id))}" data-dm-reply-sender="${escapeHtml(m.isMine ? 'Tú' : senderName)}" data-dm-reply-snippet="${escapeHtml(replyPreviewSnippet)}">
          ${groupSenderTag}
          <div class="dm-msg-cluster">
            ${peerAvatarHtml}
            <div class="dm-bubble ${hasMedia && !isAudio ? 'has-media' : ''} ${isMediaOnlyVisual ? 'is-media-only' : ''}">
              ${mediaHtml}
              ${bodyHtml}
              ${reactionHtml}
            </div>
          </div>
        </div>`;
    }

    function scrollDmToBottom(smooth = false) {
      const scroll = $('#dm-messages-scroll');
      if (!scroll) return;
      requestAnimationFrame(() => {
        if (smooth && typeof scroll.scrollTo === 'function') {
          scroll.scrollTo({ top: scroll.scrollHeight, behavior: 'smooth' });
        } else {
          scroll.scrollTop = scroll.scrollHeight;
        }
      });
    }

    function appendDmMessageRow(m) {
      const scroll = $('#dm-messages-scroll');
      if (!scroll) return;
      if (scroll.querySelector('.dm-hero-intro')) {
        scroll.innerHTML = '';
      }
      if (scroll.querySelector(`[data-dm-msg-id="${CSS.escape(String(m.id))}"]`)) {
        patchDmMessageRow(m.id, m);
        return;
      }
      const prev = dmState.messages.length >= 2 ? dmState.messages[dmState.messages.length - 2] : null;
      const isGrouped = Boolean(
        prev &&
          Number(prev.senderId || (prev.isMine ? 1 : 2)) === Number(m.senderId || (m.isMine ? 1 : 2)) &&
          Math.abs(parseIsoMs(m.createdAt) - parseIsoMs(prev.createdAt)) < 180000
      );
      const tpl = document.createElement('template');
      tpl.innerHTML = buildDmMessageHtml(m, dmState.openGroup, dmState.openThread, {
        isGrouped,
        showAvatar: true,
      }).trim();
      if (tpl.content.firstElementChild) {
        scroll.appendChild(tpl.content.firstElementChild);
      }
      scrollDmToBottom(true);
    }

    function patchDmMessageRow(targetId, updatedMsg) {
      const scroll = $('#dm-messages-scroll');
      if (!scroll) return;
      const existing = scroll.querySelector(`[data-dm-msg-id="${CSS.escape(String(targetId))}"]`);
      if (!existing) {
        appendDmMessageRow(updatedMsg);
        return;
      }
      const wasGrouped = existing.classList.contains('is-grouped');
      const hadAvatar = Boolean(existing.querySelector('.dm-msg-mini-avatar'));
      const tpl = document.createElement('template');
      tpl.innerHTML = buildDmMessageHtml(updatedMsg, dmState.openGroup, dmState.openThread, {
        isGrouped: wasGrouped,
        showAvatar: hadAvatar || !existing.classList.contains('is-peer'),
      }).trim();
      if (tpl.content.firstElementChild) {
        existing.replaceWith(tpl.content.firstElementChild);
      }
    }

    function removeDmMessageRow(targetId) {
      const scroll = $('#dm-messages-scroll');
      if (!scroll) return;
      const existing = scroll.querySelector(`[data-dm-msg-id="${CSS.escape(String(targetId))}"]`);
      if (existing) existing.remove();
    }

    function renderDmThreadHeaderAndComposer() {
      const inboxPane = $('#dm-inbox-pane');
      const threadPane = $('#dm-thread-pane');
      const g = dmState.openGroup;
      const t = dmState.openThread;
      syncDmThreadBodyClass();

      if (!t && !g) {
        if (inboxPane) inboxPane.hidden = false;
        if (threadPane) threadPane.hidden = true;
        return false;
      }
      if (inboxPane) inboxPane.hidden = true;
      if (threadPane) threadPane.hidden = false;

      const peerRing = $('#btn-dm-peer-profile .dm-peer-ring');
      const peerName = $('#dm-peer-name');
      const peerSub = $('#dm-peer-sub');
      const outBanner = $('#dm-pending-out-banner');
      const outText = $('#dm-pending-out-text');
      const permCard = $('#dm-permission-card');
      const permBadge = permCard?.querySelector('.dm-perm-badge');
      const permTitle = $('#dm-perm-title');
      const permDesc = $('#dm-perm-desc');
      const btnAccept = $('#btn-dm-accept');
      const btnDecline = $('#btn-dm-decline');
      const btnBlockFromReq = $('#btn-dm-block-from-req');
      const btnBlockHeader = $('#btn-dm-block-peer');
      const popBlockLbl = $('#dm-pop-block-label');
      const popArchiveLbl = $('#dm-pop-archive-label');
      const composer = $('#dm-composer');
      const textInput = $('#dm-text-input');
      const attachBtn = $('#btn-dm-attach');
      const camBtn = $('#btn-dm-camera');
      const sendBtn = $('#btn-dm-send');

      if (g) {
        if (peerRing) {
          peerRing.classList.add('is-group-ring');
          peerRing.innerHTML = `<span class="dm-peer-emoji-head" aria-hidden="true">${escapeHtml(g.avatarEmoji || '💖')}</span>`;
        }
        if (peerName) peerName.textContent = g.name;
        if (peerSub) {
          peerSub.textContent = g.isPendingInvite
            ? `Invitación · ${g.memberCount || 1} participantes`
            : `${g.acceptedCount || 1} miembros · Grupo`;
        }
        if (btnBlockHeader) {
          btnBlockHeader.title = 'Salir del grupo';
          btnBlockHeader.setAttribute('aria-label', 'Salir del grupo');
        }
        if (popBlockLbl) popBlockLbl.textContent = 'Salir del grupo';
        if (popArchiveLbl) popArchiveLbl.textContent = g.isArchived ? 'Sacar de archivados' : 'Archivar grupo';
        if (outBanner) outBanner.hidden = true;
        if (permCard) {
          permCard.hidden = !g.isPendingInvite;
          if (permBadge) permBadge.textContent = 'Invitación de grupo';
          if (permTitle) permTitle.textContent = `¿Deseas unirte al grupo «${g.name}»?`;
          if (permDesc) {
            permDesc.textContent =
              'Al unirte podrás enviar mensajes, notas de voz, fotos, videos y contenido de una sola vista. El Escudo IA bloquea automáticamente fotos y videos explícitos.';
          }
          if (btnAccept) btnAccept.textContent = 'Unirme al grupo';
          if (btnDecline) btnDecline.textContent = 'Rechazar';
          if (btnBlockFromReq) btnBlockFromReq.hidden = true;
        }
        if (composer) composer.hidden = Boolean(g.isPendingInvite || dmState.isRecording);
        if (textInput) {
          textInput.disabled = !g.canSendMessages;
          textInput.placeholder = g.canSendMessages ? `Mensaje en ${g.name}...` : 'Acepta la invitación...';
        }
        if (attachBtn) attachBtn.disabled = !g.canSendMedia || dmState.sendingMedia;
        if (camBtn) camBtn.disabled = !g.canSendMedia || dmState.sendingMedia;
        if (sendBtn) sendBtn.disabled = !g.canSendMessages || dmState.sendingMedia;
      } else if (t) {
        const peer = t.otherUser;
        if (peerRing) {
          peerRing.classList.remove('is-group-ring');
          const curImg = peerRing.querySelector('img');
          const desiredSrc = peer.avatarUrl || '/assets/brand/app-icon.jpg';
          if (!curImg || curImg.getAttribute('src') !== desiredSrc) {
            peerRing.innerHTML = `<img src="${escapeHtml(desiredSrc)}" alt="${escapeHtml(peer.displayName)}" id="dm-peer-avatar">`;
          }
        }
        if (peerName) peerName.textContent = peer.displayName;
        if (peerSub) {
          peerSub.textContent = t.isPendingIncoming
            ? `@${peer.alias} · Solicitud de permiso`
            : t.isPendingOutgoing
            ? `@${peer.alias} · Esperando permiso`
            : `@${peer.alias} · Activo`;
        }
        if (btnBlockHeader) {
          btnBlockHeader.title = 'Bloquear usuario';
          btnBlockHeader.setAttribute('aria-label', 'Bloquear usuario');
        }
        if (popBlockLbl) popBlockLbl.textContent = 'Bloquear usuario';
        if (popArchiveLbl) popArchiveLbl.textContent = t.isArchived ? 'Sacar de archivados' : 'Archivar chat';
        if (outBanner) {
          outBanner.hidden = !(t.isPendingOutgoing && (t.messageCount > 0 || dmState.messages.length > 0));
          if (outText) {
            outText.textContent = `Solicitud enviada a @${peer.alias} · Esperando que acepte`;
          }
        }
        if (permCard) {
          permCard.hidden = !t.isPendingIncoming;
          if (permBadge) permBadge.textContent = 'Nueva solicitud de chat';
          if (permTitle) permTitle.textContent = `¿Permitir que @${peer.alias} chatee contigo?`;
          if (permDesc) {
            permDesc.textContent =
              'Si aceptas podrán enviarse mensajes, notas de voz, fotos, videos y archivos de 1 sola vista. El Escudo IA bloquea automáticamente fotos y videos explícitos.';
          }
          if (btnAccept) btnAccept.textContent = 'Aceptar permiso';
          if (btnDecline) btnDecline.textContent = 'Rechazar';
          if (btnBlockFromReq) btnBlockFromReq.hidden = false;
        }
        if (composer) composer.hidden = Boolean(t.isPendingIncoming || dmState.isRecording);
        if (textInput) {
          textInput.disabled = !t.canSendMessages;
          textInput.placeholder = !t.canSendMessages
            ? 'Esperando permiso...'
            : t.isPendingOutgoing
            ? `Saluda a @${peer.alias}...`
            : 'Mensaje...';
        }
        if (attachBtn) attachBtn.disabled = !t.canSendMedia || dmState.sendingMedia;
        if (camBtn) camBtn.disabled = !t.canSendMedia || dmState.sendingMedia;
        if (sendBtn) sendBtn.disabled = !t.canSendMessages || dmState.sendingMedia;
      }
      syncComposerActionButton();
      return true;
    }

    function renderDmThread() {
      const hasOpen = renderDmThreadHeaderAndComposer();
      if (!hasOpen) return;

      const g = dmState.openGroup;
      const t = dmState.openThread;
      const scroll = $('#dm-messages-scroll');
      if (!scroll) return;

      if (!dmState.messages.length) {
        if (g) {
          const memberAliases = (g.members || []).slice(0, 5).map((m) => `@${m.alias}`).join(' · ');
          const groupIcebreakers = [
            '🎉 ¡Bienvenidos al grupo!',
            '💖 ¡Vamos juntos por el Top Latidos!',
            '🔥 ¿Quién está activo hoy?',
          ];
          scroll.innerHTML = `
            <div class="dm-hero-intro">
              <div class="dm-hero-avatar-ring">
                <span class="dm-hero-group-emoji" aria-hidden="true">${escapeHtml(g.avatarEmoji || '💖')}</span>
                <span class="dm-hero-spark" aria-hidden="true">✦</span>
              </div>
              <strong class="dm-hero-name">${escapeHtml(g.name)}</strong>
              <span class="dm-hero-handle">${escapeHtml(memberAliases || `${g.memberCount || 1} participantes`)}</span>
              <div class="dm-hero-note">
                <strong>🛡️ Grupo con Escudo IA + Ver 1 vez</strong>
                <span>Fotos explícitas se bloquean automáticamente hasta que cada persona decida si desea verlas.</span>
              </div>
              ${
                g.canSendMessages
                  ? `<div class="dm-icebreaker-wrap">
                      <span class="dm-icebreaker-label">Rompe el hielo:</span>
                      <div class="dm-icebreaker-chips">
                        ${groupIcebreakers
                          .map(
                            (txt) =>
                              `<button type="button" class="dm-ice-chip" data-dm-icebreaker="${escapeHtml(txt)}">${escapeHtml(txt)}</button>`
                          )
                          .join('')}
                      </div>
                    </div>`
                  : ''
              }
            </div>`;
          return;
        }

        const peer = t.otherUser;
        const icebreakers = [
          '👋 ¡Hola! Me encantó tu perfil',
          '💖 Te vi en Lati2, ¿hablamos?',
          '✨ ¡Mucho éxito en Top Latidos!',
        ];
        scroll.innerHTML = `
          <div class="dm-hero-intro">
            <div class="dm-hero-avatar-ring">
              <img src="${escapeHtml(peer.avatarUrl || '/assets/brand/app-icon.jpg')}" alt="${escapeHtml(peer.displayName)}">
              <span class="dm-hero-spark" aria-hidden="true">✦</span>
            </div>
            <strong class="dm-hero-name">${escapeHtml(peer.displayName)}</strong>
            <span class="dm-hero-handle">@${escapeHtml(peer.alias)}${peer.city ? ` · ${escapeHtml(peer.city)}` : ''}</span>
            <button type="button" class="dm-hero-profile-pill" data-dm-visit-peer="${escapeHtml(peer.alias)}">Ver perfil</button>

            <div class="dm-hero-note">
              ${
                t.isPendingOutgoing
                  ? '<strong>✨ Pide permiso con tu primer mensaje</strong><span>Envía un saludo. Fotos, videos y Ver 1 vez se activan apenas acepte.</span>'
                  : '<strong>🛡️ Chat privado con Escudo IA</strong><span>Pueden enviarse fotos, videos y contenido de una sola vista con protección automática.</span>'
              }
            </div>

            ${
              t.canSendMessages
                ? `<div class="dm-icebreaker-wrap">
                    <span class="dm-icebreaker-label">Toca para romper el hielo:</span>
                    <div class="dm-icebreaker-chips">
                      ${icebreakers
                        .map(
                          (txt) =>
                            `<button type="button" class="dm-ice-chip" data-dm-icebreaker="${escapeHtml(txt)}">${escapeHtml(txt)}</button>`
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
          </div>`;
        return;
      }

      let lastDateLabel = '';
      const msgs = dmState.messages;
      scroll.innerHTML = msgs
        .map((m, idx) => {
          const dLabel = formatDmDatePill(m.createdAt);
          const dateChanged = Boolean(dLabel && dLabel !== lastDateLabel);
          const dateHtml = dateChanged ? `<div class="dm-date-pill">${escapeHtml(dLabel)}</div>` : '';
          if (dLabel) lastDateLabel = dLabel;

          const prev = idx > 0 ? msgs[idx - 1] : null;
          const next = idx < msgs.length - 1 ? msgs[idx + 1] : null;
          const sameSenderPrev = Boolean(
            !dateChanged &&
              prev &&
              Number(prev.senderId || (prev.isMine ? 1 : 2)) === Number(m.senderId || (m.isMine ? 1 : 2)) &&
              Math.abs(parseIsoMs(m.createdAt) - parseIsoMs(prev.createdAt)) < 180000
          );
          const nextDate = next ? formatDmDatePill(next.createdAt) : '';
          const sameSenderNext = Boolean(
            next &&
              (!nextDate || nextDate === dLabel) &&
              Number(next.senderId || (next.isMine ? 1 : 2)) === Number(m.senderId || (m.isMine ? 1 : 2)) &&
              Math.abs(parseIsoMs(next.createdAt) - parseIsoMs(m.createdAt)) < 180000
          );
          return `${dateHtml}${buildDmMessageHtml(m, g, t, {
            isGrouped: sameSenderPrev,
            showAvatar: !sameSenderNext,
          })}`;
        })
        .join('');
      scrollDmToBottom(false);
      scroll.querySelectorAll('img.dm-media-img').forEach((img) => {
        if (!img.complete) {
          img.addEventListener('load', () => scrollDmToBottom(false), { once: true });
        }
      });
    }

    // Incremental thread sync for real-time incoming messages (ZERO flicker / ZERO scroll jump!)
    function syncIncomingMessagesIncrementally(newMessages) {
      const incoming = Array.isArray(newMessages) ? newMessages : [];
      const scroll = $('#dm-messages-scroll');
      if (!scroll || !dmState.messages.length || scroll.querySelector('.dm-hero-intro')) {
        dmState.messages = incoming;
        renderDmThread();
        return;
      }
      const existingById = new Map(dmState.messages.map((m) => [String(m.id), m]));
      const pendingLocals = dmState.messages.filter((m) => m.isPending);
      const merged = [...incoming, ...pendingLocals];
      dmState.messages = merged;
      renderDmThreadHeaderAndComposer();

      for (const m of incoming) {
        const key = String(m.id);
        const prev = existingById.get(key);
        if (!prev) {
          appendDmMessageRow(m);
        } else if (
          prev.viewedOnce !== m.viewedOnce ||
          prev.shouldBlurForViewer !== m.shouldBlurForViewer ||
          prev.canOpenOnce !== m.canOpenOnce ||
          prev.isRead !== m.isRead
        ) {
          patchDmMessageRow(m.id, m);
        }
      }
    }

    function renderQuickPeopleRail() {
      const rail = $('#dm-quick-people');
      const wrap = $('#dm-quick-rail-wrap');
      if (!rail) return;
      const items = dmState.quickPeople || [];
      if (wrap) wrap.hidden = !items.length;
      rail.innerHTML = items
        .map(
          (u) => `
          <button type="button" class="dm-quick-bubble" data-dm-start-alias="${escapeHtml(u.alias)}" title="Chatear con @${escapeHtml(u.alias)}">
            <span class="dm-quick-ring">
              <img src="${escapeHtml(u.avatarUrl)}" alt="${escapeHtml(u.displayName)}" loading="lazy">
              <span class="dm-quick-online" aria-hidden="true"></span>
            </span>
            <span class="dm-quick-name">${escapeHtml(String(u.displayName || u.alias).split(' ')[0])}</span>
          </button>`
        )
        .join('');
    }

    async function loadDmQuickPeople() {
      if (!state.me) return;
      if (dmState.quickPeopleLoaded) renderQuickPeopleRail();
      try {
        const res = await api('/api/chat/search?q=');
        dmState.quickPeople = Array.isArray(res.items) ? res.items.slice(0, 12) : [];
        dmState.quickPeopleLoaded = true;
        renderQuickPeopleRail();
      } catch {
        if (!dmState.quickPeopleLoaded) {
          const wrap = $('#dm-quick-rail-wrap');
          if (wrap) wrap.hidden = true;
        }
      }
    }

    async function loadDmInbox({ keepOpenThread = false } = {}) {
      if (!state.me) {
        const list = $('#dm-threads-list');
        if (list) {
          list.innerHTML = `<div class="dm-empty-state">
            <div class="dm-empty-ico"><span class="svg-ico">${ICONS.ui('shield')}</span></div>
            <strong>Inicia sesión para ver tus mensajes</strong>
            <p>Tus conversaciones privadas y grupos aparecerán aquí al entrar a tu cuenta.</p>
            <div class="dm-empty-quick-btns">
              <button type="button" class="dm-empty-cta is-primary" id="btn-dm-guest-login">Entrar a mi cuenta</button>
            </div>
          </div>`;
          $('#btn-dm-guest-login')?.addEventListener('click', () => openAuthDialog('login'));
        }
        return;
      }
      const reqSeq = ++dmState.inboxReqSeq;
      if (!keepOpenThread) {
        dmState.openThread = null;
        dmState.openGroup = null;
        clearPendingMedia();
        clearReplyQuote();
        try { renderDmThread(); } catch { /* safe */ }
      }
      if (dmState.inboxLoaded) {
        try { renderDmInbox(); } catch { /* safe */ }
      } else {
        const list = $('#dm-threads-list');
        if (list) {
          list.innerHTML = `<div class="dm-loading-state"><span class="dm-loading-spinner" aria-hidden="true"></span><span>Cargando tus mensajes…</span></div>`;
        }
      }
      loadDmQuickPeople();
      try {
        const [threadsRes, groupsRes] = await Promise.all([
          api('/api/chat/threads', { timeoutMs: 7500 }),
          api('/api/chat/groups', { timeoutMs: 7500 }).catch(() => ({ active: [], invites: [], archived: [] })),
        ]);
        if (reqSeq !== dmState.inboxReqSeq) return;
        dmState.activeThreads = Array.isArray(threadsRes.active) ? threadsRes.active.filter((t) => t && t.otherUser) : [];
        dmState.requestThreads = Array.isArray(threadsRes.requests) ? threadsRes.requests.filter((t) => t && t.otherUser) : [];
        dmState.archivedThreads = Array.isArray(threadsRes.archived) ? threadsRes.archived.filter((t) => t && t.otherUser) : [];
        dmState.activeGroups = Array.isArray(groupsRes.active) ? groupsRes.active : [];
        dmState.inviteGroups = Array.isArray(groupsRes.invites) ? groupsRes.invites : [];
        dmState.archivedGroups = Array.isArray(groupsRes.archived) ? groupsRes.archived : [];
        dmState.inboxLoaded = true;
        updateDmBadge(threadsRes.totalUnread || 0);
        renderDmInbox();
        if (!keepOpenThread) renderDmThread();
      } catch (err) {
        if (reqSeq !== dmState.inboxReqSeq) return;
        if (err?.status === 401) {
          state.me = null;
          dmState.inboxLoaded = false;
          clearSessionToken();
          try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
          renderAuthChrome();
          const list = $('#dm-threads-list');
          if (list) {
            list.innerHTML = `<div class="dm-empty-state">
              <div class="dm-empty-ico"><span class="svg-ico">${ICONS.ui('shield')}</span></div>
              <strong>Tu sesión expiró</strong>
              <p>Inicia sesión de nuevo para abrir tus mensajes privados al instante.</p>
              <div class="dm-empty-quick-btns">
                <button type="button" class="dm-empty-cta is-primary" id="btn-dm-relogin">Iniciar sesión</button>
              </div>
            </div>`;
            $('#btn-dm-relogin')?.addEventListener('click', () => openAuthDialog('login'));
          }
          showToast('Tu sesión expiró. Inicia sesión de nuevo para abrir tus mensajes.');
          openAuthDialog('login');
          return;
        }
        showToast(err.message || 'No se pudieron cargar tus mensajes.');
        if (!dmState.inboxLoaded) {
          const list = $('#dm-threads-list');
          if (list) {
            list.innerHTML = `<div class="dm-empty-state">
              <div class="dm-empty-ico"><span class="svg-ico">${ICONS.ui('refresh')}</span></div>
              <strong>No se pudieron cargar tus chats</strong>
              <p>${escapeHtml(err.message || 'Revisa tu conexión e inténtalo nuevamente.')}</p>
              <div class="dm-empty-quick-btns">
                <button type="button" class="dm-empty-cta is-primary" data-dm-retry-inbox>↻ Reintentar</button>
              </div>
            </div>`;
          }
        }
      }
    }

    async function openDmThreadById(threadId, { incremental = false } = {}) {
      if (!state.me) {
        openAuthDialog('login');
        return;
      }
      if (!incremental && state.activeView !== 'chat') {
        setActiveView('chat');
      }
      const reqSeq = ++dmState.threadReqSeq;
      // Instant 0ms pane switch from cached thread metadata!
      if (!incremental) {
        const cached = [...dmState.activeThreads, ...dmState.requestThreads, ...dmState.archivedThreads].find(
          (x) => Number(x.id) === Number(threadId)
        );
        if (cached && (!dmState.openThread || Number(dmState.openThread.id) !== Number(threadId))) {
          dmState.openGroup = null;
          dmState.openThread = cached;
          dmState.messages = [];
          renderDmThreadHeaderAndComposer();
          const scroll = $('#dm-messages-scroll');
          if (scroll) {
            scroll.innerHTML =
              '<div class="dm-loading-state" style="margin:auto;"><div class="dm-loading-spinner" aria-hidden="true"></div><span>Cargando conversación…</span></div>';
          }
        }
      }
      try {
        const res = await api(`/api/chat/threads/${encodeURIComponent(threadId)}/messages`);
        if (reqSeq !== dmState.threadReqSeq) return;
        dmState.openGroup = null;
        dmState.openThread = res.thread;
        updateDmBadge(res.totalUnread || 0);
        if (typeof res.unreadNotifications === 'number') updateNotificationBadge(res.unreadNotifications);
        if (incremental) {
          syncIncomingMessagesIncrementally(res.messages);
        } else {
          dmState.messages = Array.isArray(res.messages) ? res.messages : [];
          renderDmThread();
        }
      } catch (err) {
        if (reqSeq !== dmState.threadReqSeq) return;
        if (err?.status === 401) {
          state.me = null;
          clearSessionToken();
          renderAuthChrome();
          openAuthDialog('login');
          return;
        }
        showToast(err.message || 'No se pudo cargar la conversación.');
        if (!incremental) {
          const scroll = $('#dm-messages-scroll');
          if (scroll) {
            scroll.innerHTML = `<div class="dm-empty-state" style="margin:auto;">
              <div class="dm-empty-ico"><span class="svg-ico">${ICONS.ui('refresh')}</span></div>
              <strong>No se pudo abrir esta conversación</strong>
              <p>${escapeHtml(err.message || 'Revisa tu conexión e inténtalo de nuevo.')}</p>
              <div class="dm-empty-quick-btns">
                <button type="button" class="dm-empty-cta is-primary" data-dm-retry-thread="${escapeHtml(String(threadId))}">↻ Reintentar</button>
              </div>
            </div>`;
          }
        }
      }
    }

    async function openDmGroupById(groupId, { incremental = false } = {}) {
      if (!state.me) {
        openAuthDialog('login');
        return;
      }
      if (!incremental && state.activeView !== 'chat') {
        setActiveView('chat');
      }
      const reqSeq = ++dmState.threadReqSeq;
      if (!incremental) {
        const cached = [...dmState.activeGroups, ...dmState.inviteGroups, ...dmState.archivedGroups].find(
          (x) => Number(x.id) === Number(groupId)
        );
        if (cached && (!dmState.openGroup || Number(dmState.openGroup.id) !== Number(groupId))) {
          dmState.openThread = null;
          dmState.openGroup = cached;
          dmState.messages = [];
          renderDmThreadHeaderAndComposer();
          const scroll = $('#dm-messages-scroll');
          if (scroll) {
            scroll.innerHTML =
              '<div class="dm-loading-state" style="margin:auto;"><div class="dm-loading-spinner" aria-hidden="true"></div><span>Cargando grupo…</span></div>';
          }
        }
      }
      try {
        const res = await api(`/api/chat/groups/${encodeURIComponent(groupId)}/messages`);
        if (reqSeq !== dmState.threadReqSeq) return;
        dmState.openThread = null;
        dmState.openGroup = res.group;
        updateDmBadge(res.totalUnread || 0);
        if (typeof res.unreadNotifications === 'number') updateNotificationBadge(res.unreadNotifications);
        if (incremental) {
          syncIncomingMessagesIncrementally(res.messages);
        } else {
          dmState.messages = Array.isArray(res.messages) ? res.messages : [];
          renderDmThread();
        }
      } catch (err) {
        if (reqSeq !== dmState.threadReqSeq) return;
        showToast(err.message || 'No se pudo cargar el grupo.');
        if (!incremental) {
          const scroll = $('#dm-messages-scroll');
          if (scroll) {
            scroll.innerHTML = `<div class="dm-empty-state" style="margin:auto;">
              <div class="dm-empty-ico"><span class="svg-ico">${ICONS.ui('refresh')}</span></div>
              <strong>No se pudo abrir el grupo</strong>
              <p>${escapeHtml(err.message || 'Revisa tu conexión e inténtalo de nuevo.')}</p>
              <div class="dm-empty-quick-btns">
                <button type="button" class="dm-empty-cta is-primary" data-dm-retry-group="${escapeHtml(String(groupId))}">↻ Reintentar</button>
              </div>
            </div>`;
          }
        }
      }
    }

    async function startDmWithAlias(alias) {
      if (!state.me) {
        showToast('Inicia sesión o crea tu cuenta gratis para enviar mensajes privados.');
        openAuthDialog('register');
        return;
      }
      const clean = String(alias || '').trim().toLowerCase();
      if (!clean || clean === String(state.me.alias || '').toLowerCase()) return;
      dmState.openingDirect = true;
      setActiveView('chat');
      const searchBox = $('#dm-user-search');
      const searchRes = $('#dm-search-results');
      if (searchBox) searchBox.value = '';
      if (searchRes) searchRes.hidden = true;

      // Instant optimistic header if user is already cached in quickPeople or activeThreads
      const knownThread = [...dmState.activeThreads, ...dmState.requestThreads].find(
        (x) => String(x.otherUser?.alias || '').toLowerCase() === clean
      );
      if (knownThread) {
        dmState.openGroup = null;
        dmState.openThread = knownThread;
        renderDmThreadHeaderAndComposer();
        const sc = $('#dm-messages-scroll');
        if (sc) sc.innerHTML = '<div class="dm-loading-state" style="margin:auto;"><div class="dm-loading-spinner" aria-hidden="true"></div><span>Abriendo chat…</span></div>';
      } else {
        const knownUser = dmState.quickPeople.find((u) => String(u.alias || '').toLowerCase() === clean);
        if (knownUser) {
          dmState.openGroup = null;
          dmState.openThread = {
            id: 0,
            otherUser: knownUser,
            isPendingIncoming: false,
            isPendingOutgoing: false,
            canSendMessages: true,
            canSendMedia: false,
            messageCount: 0,
          };
          dmState.messages = [];
          renderDmThreadHeaderAndComposer();
          const sc = $('#dm-messages-scroll');
          if (sc) sc.innerHTML = '<div class="dm-loading-state" style="margin:auto;"><div class="dm-loading-spinner" aria-hidden="true"></div><span>Abriendo chat…</span></div>';
        }
      }

      try {
        const res = await api('/api/chat/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recipientAlias: clean }),
        });
        dmState.openGroup = null;
        dmState.openThread = res.thread;
        dmState.messages = Array.isArray(res.messages) ? res.messages : [];
        if (typeof res.totalUnread === 'number') updateDmBadge(res.totalUnread);
        if (typeof res.unreadNotifications === 'number') updateNotificationBadge(res.unreadNotifications);
        renderDmThread();
        if (res.thread?.isPendingOutgoing && dmState.messages.length === 0) {
          showToast(`Envía un mensaje para pedirle permiso de chat a @${clean}.`);
        }
      } catch (err) {
        showToast(err.message);
        dmState.openThread = null;
        dmState.openGroup = null;
        renderDmThread();
        loadDmInbox({ keepOpenThread: false });
      } finally {
        dmState.openingDirect = false;
      }
    }

    window.__lati2OpenDmWith = (alias) => startDmWithAlias(alias);
    window.__lati2OpenDmRequests = () => {
      dmState.tab = 'requests';
      dmState.openThread = null;
      dmState.openGroup = null;
      setActiveView('chat');
      loadDmInbox({ keepOpenThread: false });
    };

    window.__lati2ResetDmThreadState = () => {
      dmState.openThread = null;
      dmState.openGroup = null;
      clearPendingMedia();
      clearReplyQuote();
      renderDmThreadHeaderAndComposer();
    };

    window.__lati2RefreshDm = () => {
      if (dmState.openingDirect) return;
      if (dmState.openGroup) {
        openDmGroupById(dmState.openGroup.id, { incremental: true });
      } else if (dmState.openThread) {
        openDmThreadById(dmState.openThread.id, { incremental: true });
      } else {
        loadDmInbox();
      }
    };

    window.__lati2OnDmRealtime = (evData) => {
      if (state.activeView !== 'chat' || dmState.openingDirect) return;
      if (evData.kind === 'viewed_once' && dmState.openThread && Number(dmState.openThread.id) === Number(evData.threadId)) {
        const targetId = Number(evData.messageId);
        let patched = null;
        dmState.messages = dmState.messages.map((m) => {
          if (Number(m.id) === targetId) {
            patched = { ...m, viewedOnce: true, canOpenOnce: false };
            return patched;
          }
          return m;
        });
        if (patched) patchDmMessageRow(targetId, patched);
        return;
      }
      if (evData.kind === 'group_message' || evData.kind === 'group_invite') {
        if (dmState.openGroup && Number(dmState.openGroup.id) === Number(evData.groupId)) {
          openDmGroupById(dmState.openGroup.id, { incremental: true });
        } else {
          loadDmInbox({ keepOpenThread: Boolean(dmState.openThread || dmState.openGroup) });
        }
        return;
      }
      if (dmState.openThread && Number(dmState.openThread.id) === Number(evData.threadId)) {
        if (evData.kind === 'declined') {
          showToast('La solicitud de chat fue rechazada.');
          loadDmInbox({ keepOpenThread: false });
        } else {
          openDmThreadById(dmState.openThread.id, { incremental: true });
        }
      } else {
        loadDmInbox({ keepOpenThread: Boolean(dmState.openThread || dmState.openGroup) });
      }
    };

    // View-Once Cinema Modal Helpers (wipes media from DOM immediately on close!)
    function closeViewOnceCinema() {
      const dlg = $('#dialog-view-once');
      const stage = $('#vo-media-stage');
      if (stage) stage.innerHTML = '';
      if (dlg?.open) dlg.close();
    }

    $('#btn-vo-close')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      closeViewOnceCinema();
    });
    $('#dialog-view-once')?.addEventListener('close', () => {
      const stage = $('#vo-media-stage');
      if (stage) stage.innerHTML = '';
    });

    // 1-Tap View-Once Toggle inside media preview bar
    $('#btn-dm-toggle-view-once')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      dmState.pendingViewOnce = !dmState.pendingViewOnce;
      syncViewOnceToggleUi();
    });

    // Multi-Recipient / Group Creation Modal Helpers
    function renderMultiUsersList(filterText = '') {
      const list = $('#dm-multi-users-list');
      const countEl = $('#dm-multi-count');
      if (countEl) {
        const n = dmState.multiSelected.size;
        countEl.textContent = `${n} ${n === 1 ? 'seleccionada' : 'seleccionadas'}`;
      }
      if (!list) return;
      const q = String(filterText || '').trim().toLowerCase();
      const filtered = dmState.multiUsers.filter((u) => {
        if (!q) return true;
        return (
          String(u.alias || '').toLowerCase().includes(q) ||
          String(u.displayName || '').toLowerCase().includes(q) ||
          String(u.city || '').toLowerCase().includes(q)
        );
      });
      if (!filtered.length) {
        list.innerHTML = '<div class="empty-note" style="padding:10px;">No encontramos personas con ese filtro.</div>';
        return;
      }
      list.innerHTML = filtered
        .map((u) => {
          const selected = dmState.multiSelected.has(u.alias);
          return `
            <button type="button" class="dm-multi-user-row ${selected ? 'is-selected' : ''}" data-multi-toggle-alias="${escapeHtml(u.alias)}">
              <span class="dm-multi-user-left">
                <img src="${escapeHtml(u.avatarUrl || '/assets/brand/app-icon.jpg')}" alt="${escapeHtml(u.displayName)}">
                <span class="dm-multi-user-text">
                  <strong>${escapeHtml(u.displayName)}</strong>
                  <span>@${escapeHtml(u.alias)}${u.city ? ` · ${escapeHtml(u.city)}` : ''}</span>
                </span>
              </span>
              <span class="dm-multi-check" aria-hidden="true">${selected ? '✓' : ''}</span>
            </button>`;
        })
        .join('');
    }

    async function openMultiChatModal(mode) {
      if (!state.me) {
        showToast('Inicia sesión o crea tu cuenta gratis para usar grupos y mensajes múltiples.');
        openAuthDialog('register');
        return;
      }
      dmState.multiMode = mode === 'broadcast' ? 'broadcast' : 'group';
      dmState.multiSelected = new Set();
      dmState.multiEmoji = '💖';
      const isGroup = dmState.multiMode === 'group';

      const dlg = $('#dialog-dm-multi');
      const titleEl = $('#dm-multi-title');
      const subEl = $('#dm-multi-sub');
      const groupFields = $('#dm-group-fields');
      const nameInput = $('#dm-group-name');
      const searchInput = $('#dm-multi-search');
      const msgLabel = $('#dm-multi-msg-label');
      const msgInput = $('#dm-multi-message');
      const feedback = $('#dm-multi-feedback');
      const submitBtn = $('#btn-dm-multi-submit');

      if (titleEl) titleEl.textContent = isGroup ? 'Crear grupo' : 'Enviar a varias personas';
      if (subEl) {
        subEl.textContent = isGroup
          ? 'Crea un grupo privado: cada invitado acepta o rechaza en Solicitudes.'
          : 'Envía el mismo mensaje en privado a varias personas al mismo tiempo.';
      }
      if (groupFields) groupFields.hidden = !isGroup;
      if (nameInput) nameInput.value = '';
      if (searchInput) searchInput.value = '';
      if (msgLabel) msgLabel.textContent = isGroup ? 'Mensaje inicial (opcional)' : 'Mensaje para enviar a todos';
      if (msgInput) {
        msgInput.value = '';
        msgInput.placeholder = isGroup
          ? 'Escribe un saludo de bienvenida para el grupo...'
          : 'Escribe el mensaje que llegará a cada persona...';
      }
      if (feedback) feedback.textContent = '';
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = isGroup ? 'Crear grupo' : 'Enviar a seleccionados';
      }
      $$('[data-group-emoji]').forEach((b) => b.classList.toggle('is-active', b.dataset.groupEmoji === '💖'));

      if (dlg && !dlg.open) dlg.showModal();
      const list = $('#dm-multi-users-list');
      if (list) list.innerHTML = '<div class="empty-note" style="padding:10px;">Cargando participantes...</div>';
      try {
        const res = await api('/api/chat/search?q=');
        dmState.multiUsers = Array.isArray(res.items) ? res.items : [];
        renderMultiUsersList('');
      } catch (err) {
        if (list) list.innerHTML = `<div class="empty-note" style="padding:10px;">${escapeHtml(err.message)}</div>`;
      }
    }

    $('#btn-dm-new-group')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      openMultiChatModal('group');
    });

    $('#btn-dm-broadcast')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      openMultiChatModal('broadcast');
    });

    let dmMultiSearchTimer = null;
    $('#dm-multi-search')?.addEventListener('input', (e) => {
      const q = (e.target.value || '').trim();
      renderMultiUsersList(q);
      clearTimeout(dmMultiSearchTimer);
      if (q.length >= 2) {
        dmMultiSearchTimer = setTimeout(async () => {
          try {
            const res = await api(`/api/chat/search?q=${encodeURIComponent(q)}`);
            const found = Array.isArray(res.items) ? res.items : [];
            const map = new Map(dmState.multiUsers.map((u) => [u.alias, u]));
            for (const u of found) map.set(u.alias, u);
            dmState.multiUsers = [...map.values()];
            renderMultiUsersList($('#dm-multi-search')?.value || '');
          } catch { /* ok */ }
        }, 220);
      }
    });

    $('#form-dm-multi')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (dmState.multiSubmitting) return;
      const feedback = $('#dm-multi-feedback');
      const submitBtn = $('#btn-dm-multi-submit');
      const selectedAliases = [...dmState.multiSelected];
      const msg = ($('#dm-multi-message')?.value || '').trim();

      if (!selectedAliases.length) {
        if (feedback) feedback.textContent = 'Selecciona al menos 1 persona de la lista.';
        return;
      }

      if (dmState.multiMode === 'group') {
        const name = ($('#dm-group-name')?.value || '').trim();
        if (name.length < 2) {
          if (feedback) feedback.textContent = 'Ponle un nombre al grupo (mínimo 2 caracteres).';
          return;
        }
        dmState.multiSubmitting = true;
        if (feedback) feedback.textContent = '';
        if (submitBtn) submitBtn.disabled = true;
        try {
          const res = await api('/api/chat/groups', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name,
              avatarEmoji: dmState.multiEmoji || '💖',
              memberAliases: selectedAliases,
              welcomeMessage: msg,
            }),
          });
          $('#dialog-dm-multi')?.close();
          dmState.openThread = null;
          dmState.openGroup = res.group;
          dmState.messages = Array.isArray(res.messages) ? res.messages : [];
          window.Lati2Sound?.success();
          showToast(res.message || `Grupo «${name}» creado.`);
          renderDmThread();
        } catch (err) {
          if (feedback) feedback.textContent = err.message;
          window.Lati2Sound?.error();
        } finally {
          dmState.multiSubmitting = false;
          if (submitBtn) submitBtn.disabled = false;
        }
        return;
      }

      // Broadcast mode (Enviar a varias personas a la vez)
      if (!msg) {
        if (feedback) feedback.textContent = 'Escribe el mensaje que deseas enviar a las personas seleccionadas.';
        return;
      }
      dmState.multiSubmitting = true;
      if (feedback) feedback.textContent = '';
      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await api('/api/chat/broadcast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipientAliases: selectedAliases,
            body: msg,
          }),
        });
        $('#dialog-dm-multi')?.close();
        window.Lati2Sound?.success();
        showToast(res.message || 'Mensaje enviado a las personas seleccionadas.');
        await loadDmInbox({ keepOpenThread: false });
      } catch (err) {
        if (feedback) feedback.textContent = err.message;
        window.Lati2Sound?.error();
      } finally {
        dmState.multiSubmitting = false;
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    // Entry point buttons: Header DM, Profile DM, Feed DM
    $('#btn-open-dm')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (!state.me) {
        showToast('Inicia sesión o crea tu cuenta gratis para usar Mensajes privados.');
        openAuthDialog('register');
        return;
      }
      dmState.openingDirect = false;
      dmState.openThread = null;
      dmState.openGroup = null;
      setActiveView('chat');
    });

    $('#btn-dm-profile')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const alias = $('#btn-dm-profile')?.dataset.dmAlias || state.featured?.alias;
      if (alias) startDmWithAlias(alias);
    });

    $('#btn-dm-refresh')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      loadDmInbox({ keepOpenThread: false });
    });

    $('#btn-dm-back')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      dmState.openThread = null;
      dmState.openGroup = null;
      clearPendingMedia();
      loadDmInbox({ keepOpenThread: false });
    });

    $('#btn-dm-peer-profile')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (dmState.openGroup) {
        const names = (dmState.openGroup.members || [])
          .map((m) => `@${m.alias}${m.status === 'invited' ? ' (invitado)' : ''}`)
          .join(', ');
        showToast(`👥 ${dmState.openGroup.name}: ${names || 'Sin miembros'}`);
        return;
      }
      const alias = dmState.openThread?.otherUser?.alias;
      if (alias) loadProfileByAlias(alias, true);
    });

    // Block peer by alias (1-to-1 DM or sender inside Group)
    async function blockAliasFromDm(targetAlias, targetName) {
      if (!targetAlias) return;
      const confirmed = window.confirm(
        `¿Bloquear a ${targetName || targetAlias} (@${targetAlias})?\n\nYa no podrá chatear contigo ni ver tu perfil, fotos o corazón.`
      );
      if (!confirmed) return;
      try {
        const res = await api(`/api/blocks/${encodeURIComponent(targetAlias)}`, { method: 'POST' });
        try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
        state.blockedUsersCount = Number(res.blockedCount ?? (state.blockedUsersCount || 0) + 1);
        const countEl = $('#opt-blocked-count');
        if (countEl) countEl.textContent = String(state.blockedUsersCount);
        window.Lati2Sound?.success();
        showToast(res.message || `Bloqueaste a @${targetAlias}.`);
        if (dmState.openGroup) {
          await openDmGroupById(dmState.openGroup.id);
        } else {
          dmState.openThread = null;
          clearPendingMedia();
          await loadDmInbox({ keepOpenThread: false });
        }
      } catch (err) {
        window.Lati2Sound?.error();
        showToast(err.message);
      }
    }

    async function blockCurrentDmPeer() {
      if (dmState.openGroup) {
        const g = dmState.openGroup;
        const confirmed = window.confirm(`¿Salir del grupo «${g.name}»?`);
        if (!confirmed) return;
        try {
          const res = await api(`/api/chat/groups/${g.id}/respond`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'leave' }),
          });
          updateDmBadge(res.totalUnread || 0);
          dmState.openGroup = null;
          clearPendingMedia();
          showToast(res.message || 'Saliste del grupo.');
          await loadDmInbox({ keepOpenThread: false });
        } catch (err) {
          showToast(err.message);
        }
        return;
      }
      const peer = dmState.openThread?.otherUser;
      if (!peer) return;
      await blockAliasFromDm(peer.alias, peer.displayName);
    }

    $('#btn-dm-block-peer')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      blockCurrentDmPeer();
    });
    $('#btn-dm-block-from-req')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      blockCurrentDmPeer();
    });

    // Accept / Decline permission request (1-to-1 DM or Group Invitation)
    $('#btn-dm-accept')?.addEventListener('click', async () => {
      window.Lati2Sound?.tap();
      if (dmState.openGroup) {
        const g = dmState.openGroup;
        try {
          const res = await api(`/api/chat/groups/${g.id}/respond`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'accept' }),
          });
          dmState.openGroup = res.group;
          updateDmBadge(res.totalUnread || 0);
          if (typeof res.unreadNotifications === 'number') updateNotificationBadge(res.unreadNotifications);
          window.Lati2Sound?.success();
          showToast(res.message || `Te uniste a «${g.name}».`);
          await openDmGroupById(g.id);
        } catch (err) {
          window.Lati2Sound?.error();
          showToast(err.message);
        }
        return;
      }
      const t = dmState.openThread;
      if (!t) return;
      try {
        const res = await api(`/api/chat/threads/${t.id}/respond`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'accept' }),
        });
        dmState.openThread = res.thread;
        updateDmBadge(res.totalUnread || 0);
        if (typeof res.unreadNotifications === 'number') updateNotificationBadge(res.unreadNotifications);
        window.Lati2Sound?.success();
        showToast(res.message || 'Permiso aceptado. ¡Ya pueden chatear!');
        renderDmThreadHeaderAndComposer();
      } catch (err) {
        window.Lati2Sound?.error();
        showToast(err.message);
      }
    });

    $('#btn-dm-decline')?.addEventListener('click', async () => {
      window.Lati2Sound?.tap();
      if (dmState.openGroup) {
        const g = dmState.openGroup;
        try {
          const res = await api(`/api/chat/groups/${g.id}/respond`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'decline' }),
          });
          updateDmBadge(res.totalUnread || 0);
          if (typeof res.unreadNotifications === 'number') updateNotificationBadge(res.unreadNotifications);
          dmState.openGroup = null;
          showToast(res.message || 'Invitación al grupo rechazada.');
          await loadDmInbox({ keepOpenThread: false });
        } catch (err) {
          window.Lati2Sound?.error();
          showToast(err.message);
        }
        return;
      }
      const t = dmState.openThread;
      if (!t) return;
      try {
        const res = await api(`/api/chat/threads/${t.id}/respond`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'decline' }),
        });
        updateDmBadge(res.totalUnread || 0);
        if (typeof res.unreadNotifications === 'number') updateNotificationBadge(res.unreadNotifications);
        dmState.openThread = null;
        showToast(res.message || 'Solicitud rechazada.');
        await loadDmInbox({ keepOpenThread: false });
      } catch (err) {
        window.Lati2Sound?.error();
        showToast(err.message);
      }
    });

    // Search users to start a new DM
    let dmSearchTimer = null;
    const dmSearchInput = $('#dm-user-search');
    const dmSearchResults = $('#dm-search-results');
    dmSearchInput?.addEventListener('input', () => {
      clearTimeout(dmSearchTimer);
      const q = (dmSearchInput.value || '').trim();
      if (!q) {
        if (dmSearchResults) dmSearchResults.hidden = true;
        return;
      }
      dmSearchTimer = setTimeout(async () => {
        try {
          const res = await api(`/api/chat/search?q=${encodeURIComponent(q)}`);
          const items = Array.isArray(res.items) ? res.items : [];
          if (!dmSearchResults) return;
          dmSearchResults.hidden = false;
          if (!items.length) {
            dmSearchResults.innerHTML = '<div class="empty-note" style="padding:10px;">No encontramos usuarios con ese nombre o @alias.</div>';
            return;
          }
          dmSearchResults.innerHTML = items
            .map(
              (u) => `
              <button type="button" class="dm-search-row" data-dm-start-alias="${escapeHtml(u.alias)}">
                <span class="dm-search-row-left">
                  <img src="${escapeHtml(u.avatarUrl)}" alt="${escapeHtml(u.displayName)}">
                  <span>
                    <strong>${escapeHtml(u.displayName)}</strong>
                    <span>@${escapeHtml(u.alias)}${u.city ? ` · ${escapeHtml(u.city)}` : ''}</span>
                  </span>
                </span>
                <span class="dm-search-cta">Chatear</span>
              </button>`
            )
            .join('');
        } catch {
          if (dmSearchResults) dmSearchResults.hidden = true;
        }
      }, 180);
    });

    function stageDmMediaFile(file, { viewOnce = false, autoSend = false } = {}) {
      if (!file) return;
      if (file.size > 50 * 1024 * 1024) {
        showToast('El archivo supera el límite máximo de 50 MB.');
        clearPendingMedia();
        return;
      }
      clearPendingMedia();
      dmState.pendingFile = file;
      dmState.pendingViewOnce = Boolean(viewOnce);
      const previewUrl = URL.createObjectURL(file);
      dmState.pendingPreviewUrl = previewUrl;
      const isVideo = String(file.type || '').startsWith('video/');

      const wrap = $('#dm-preview-thumb-wrap');
      const nameEl = $('#dm-preview-filename');
      const bar = $('#dm-media-preview-bar');
      if (wrap) {
        wrap.innerHTML = isVideo
          ? `<video src="${previewUrl}" muted playsinline></video>`
          : `<img src="${previewUrl}" alt="Vista previa">`;
      }
      if (nameEl) nameEl.textContent = `${isVideo ? '🎥 ' : '📷 '}${file.name}`;
      if (bar) bar.hidden = false;
      syncViewOnceToggleUi();
      syncComposerActionButton();

      // For videos, grab a quick frame too (server ALSO inspects 5 timeline keyframes via FFmpeg!)
      if (isVideo) {
        extractVideoFrameForNeuralNet(previewUrl).then((frame) => {
          if (dmState.pendingFile === file) dmState.pendingVideoFrame = frame;
        });
      }

      if (autoSend) {
        setTimeout(() => {
          const form = $('#dm-composer');
          if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        }, 60);
      }
    }

    // Photo & Video gallery attachment picker (server AI Explicit Shield scans every photo & video!)
    $('#btn-dm-attach')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const canMedia = dmState.openGroup ? dmState.openGroup.canSendMedia : dmState.openThread?.canSendMedia;
      if (!canMedia) {
        showToast('Primero se necesita permiso aceptado para enviar fotos o videos.');
        return;
      }
      $('#dm-media-input')?.click();
    });

    $('#dm-media-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      stageDmMediaFile(file);
    });

    // Native mobile camera fallback inputs (work even if WebRTC camera permissions are denied)
    $('#dm-native-cam-photo')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      closeDialog('dialog-dm-camera');
      stageDmMediaFile(file);
    });
    $('#dm-native-cam-video')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      closeDialog('dialog-dm-camera');
      stageDmMediaFile(file);
    });

    // ---- DIALOG 18: REAL-TIME LIVE CAMERA FOR DM PHOTOS & VIDEOS ----
    const dmCam = {
      stream: null,
      mode: 'photo', // 'photo' | 'video'
      facingMode: 'user', // 'user' | 'environment'
      viewOnce: false,
      recorder: null,
      chunks: [],
      isRecording: false,
      recTimerId: null,
      recStartAt: 0,
      capturedFile: null,
      capturedUrl: '',
    };

    function pickSupportedVideoMime() {
      if (typeof MediaRecorder === 'undefined') return '';
      const list = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
      for (const m of list) {
        try {
          if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m)) return m;
        } catch { /* ok */ }
      }
      return '';
    }

    function stopDmCamStream() {
      clearInterval(dmCam.recTimerId);
      dmCam.recTimerId = null;
      if (dmCam.recorder && dmCam.isRecording) {
        try { dmCam.recorder.stop(); } catch { /* ok */ }
      }
      dmCam.isRecording = false;
      dmCam.recorder = null;
      if (dmCam.stream) {
        try { dmCam.stream.getTracks().forEach((tr) => tr.stop()); } catch { /* ok */ }
        dmCam.stream = null;
      }
      const liveVid = $('#dm-cam-live-video');
      if (liveVid) liveVid.srcObject = null;
      const recPill = $('#dm-cam-rec-pill');
      if (recPill) recPill.hidden = true;
      const shutter = $('#btn-dm-cam-shutter');
      if (shutter) shutter.classList.remove('is-recording');
    }

    function clearDmCamCaptured() {
      if (dmCam.capturedUrl) {
        try { URL.revokeObjectURL(dmCam.capturedUrl); } catch { /* ok */ }
        dmCam.capturedUrl = '';
      }
      dmCam.capturedFile = null;
      const capImg = $('#dm-cam-captured-img');
      const capVid = $('#dm-cam-captured-video');
      if (capImg) { capImg.hidden = true; capImg.removeAttribute('src'); }
      if (capVid) {
        try { capVid.pause(); } catch { /* ok */ }
        capVid.hidden = true;
        capVid.removeAttribute('src');
      }
      const liveVid = $('#dm-cam-live-video');
      if (liveVid) liveVid.hidden = false;
      const captureBar = $('#dm-cam-capture-bar');
      const reviewBar = $('#dm-cam-review-bar');
      if (captureBar) captureBar.hidden = false;
      if (reviewBar) reviewBar.hidden = true;
    }

    function syncDmCamModeUi() {
      $$('[data-cam-mode]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.camMode === dmCam.mode);
      });
      const shutter = $('#btn-dm-cam-shutter');
      if (shutter) {
        shutter.classList.toggle('is-video', dmCam.mode === 'video');
        shutter.classList.toggle('is-recording', dmCam.isRecording);
      }
      const voBtn = $('#btn-dm-cam-vo');
      if (voBtn) voBtn.setAttribute('aria-pressed', String(dmCam.viewOnce));
    }

    async function startDmCamStream() {
      stopDmCamStream();
      clearDmCamCaptured();
      const fb = $('#dm-cam-fallback');
      const fbMsg = $('#dm-cam-fallback-msg');
      const liveVid = $('#dm-cam-live-video');
      if (fb) fb.hidden = true;

      if (!navigator.mediaDevices?.getUserMedia) {
        if (fb) fb.hidden = false;
        if (fbMsg) fbMsg.textContent = 'Usa la cámara nativa de tu teléfono para tomar una foto o grabar un video al instante:';
        return;
      }

      try {
        const constraints = {
          video: {
            facingMode: { ideal: dmCam.facingMode },
            width: { ideal: 1080 },
            height: { ideal: 1440 },
          },
          audio: dmCam.mode === 'video',
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        dmCam.stream = stream;
        if (liveVid) {
          liveVid.hidden = false;
          liveVid.srcObject = stream;
          liveVid.style.transform = dmCam.facingMode === 'user' ? 'scaleX(-1)' : 'none';
          await liveVid.play().catch(() => {});
        }
      } catch {
        // Fallback: retry video-only if audio permission failed in video mode, else show native buttons
        if (dmCam.mode === 'video') {
          try {
            const videoOnly = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: dmCam.facingMode } }, audio: false });
            dmCam.stream = videoOnly;
            if (liveVid) {
              liveVid.hidden = false;
              liveVid.srcObject = videoOnly;
              liveVid.style.transform = dmCam.facingMode === 'user' ? 'scaleX(-1)' : 'none';
              await liveVid.play().catch(() => {});
            }
            return;
          } catch { /* fall through */ }
        }
        if (fb) fb.hidden = false;
        if (fbMsg) fbMsg.textContent = 'No pudimos acceder a la cámara en vivo aquí. Permite el acceso o usa tu cámara nativa:';
      }
    }

    function showDmCamReview(file, isVideo) {
      dmCam.capturedFile = file;
      dmCam.capturedUrl = URL.createObjectURL(file);
      const liveVid = $('#dm-cam-live-video');
      const capImg = $('#dm-cam-captured-img');
      const capVid = $('#dm-cam-captured-video');
      const captureBar = $('#dm-cam-capture-bar');
      const reviewBar = $('#dm-cam-review-bar');

      if (liveVid) liveVid.hidden = true;
      if (isVideo) {
        if (capImg) capImg.hidden = true;
        if (capVid) {
          capVid.hidden = false;
          capVid.src = dmCam.capturedUrl;
          capVid.play().catch(() => {});
        }
      } else {
        if (capVid) capVid.hidden = true;
        if (capImg) {
          capImg.hidden = false;
          capImg.src = dmCam.capturedUrl;
        }
      }
      if (captureBar) captureBar.hidden = true;
      if (reviewBar) reviewBar.hidden = false;
      stopDmCamStream();
    }

    async function captureLivePhotoFromStream() {
      const liveVid = $('#dm-cam-live-video');
      if (!liveVid || !liveVid.videoWidth || !liveVid.videoHeight) {
        $('#dm-native-cam-photo')?.click();
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = liveVid.videoWidth;
      canvas.height = liveVid.videoHeight;
      const ctx = canvas.getContext('2d');
      if (dmCam.facingMode === 'user') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(liveVid, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
      if (!blob) return;
      window.Lati2Sound?.success?.();
      const file = new File([blob], `lati2-cam-${Date.now()}.jpg`, { type: 'image/jpeg' });
      showDmCamReview(file, false);
    }

    function toggleLiveVideoRecording() {
      if (!dmCam.stream || typeof MediaRecorder === 'undefined') {
        $('#dm-native-cam-video')?.click();
        return;
      }
      if (dmCam.isRecording && dmCam.recorder) {
        try { dmCam.recorder.stop(); } catch { /* ok */ }
        return;
      }
      const mimeType = pickSupportedVideoMime();
      try {
        const mr = mimeType ? new MediaRecorder(dmCam.stream, { mimeType }) : new MediaRecorder(dmCam.stream);
        dmCam.recorder = mr;
        dmCam.chunks = [];
        dmCam.isRecording = true;
        dmCam.recStartAt = Date.now();
        mr.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) dmCam.chunks.push(ev.data);
        };
        mr.onstop = () => {
          clearInterval(dmCam.recTimerId);
          dmCam.recTimerId = null;
          dmCam.isRecording = false;
          syncDmCamModeUi();
          const recPill = $('#dm-cam-rec-pill');
          if (recPill) recPill.hidden = true;
          const outMime = String(mr.mimeType || mimeType || 'video/webm').split(';')[0];
          const ext = outMime.includes('mp4') ? '.mp4' : '.webm';
          const blob = new Blob(dmCam.chunks, { type: outMime });
          if (blob.size > 200) {
            const file = new File([blob], `lati2-video-${Date.now()}${ext}`, { type: outMime });
            showDmCamReview(file, true);
          }
        };
        mr.start(250);
        window.Lati2Sound?.voiceStart?.();
        syncDmCamModeUi();
        const recPill = $('#dm-cam-rec-pill');
        const recTimer = $('#dm-cam-rec-timer');
        if (recPill) recPill.hidden = false;
        if (recTimer) recTimer.textContent = '0:00';
        dmCam.recTimerId = setInterval(() => {
          const sec = Math.floor((Date.now() - dmCam.recStartAt) / 1000);
          if (recTimer) recTimer.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
          if (sec >= 45 && dmCam.isRecording) {
            try { dmCam.recorder?.stop(); } catch { /* ok */ }
          }
        }, 250);
      } catch {
        $('#dm-native-cam-video')?.click();
      }
    }

    $('#btn-dm-camera')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const canMedia = dmState.openGroup ? dmState.openGroup.canSendMedia : dmState.openThread?.canSendMedia;
      if (!canMedia) {
        showToast('Primero se necesita permiso aceptado para usar la cámara en este chat.');
        return;
      }
      dmCam.mode = 'photo';
      dmCam.viewOnce = false;
      syncDmCamModeUi();
      openDialog('dialog-dm-camera');
      startDmCamStream();
    });

    $$('[data-cam-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (dmCam.isRecording) return;
        window.Lati2Sound?.tap();
        dmCam.mode = btn.dataset.camMode === 'video' ? 'video' : 'photo';
        syncDmCamModeUi();
        startDmCamStream();
      });
    });

    $('#btn-dm-cam-flip')?.addEventListener('click', () => {
      if (dmCam.isRecording) return;
      window.Lati2Sound?.tap();
      dmCam.facingMode = dmCam.facingMode === 'user' ? 'environment' : 'user';
      startDmCamStream();
    });

    $('#btn-dm-cam-vo')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      dmCam.viewOnce = !dmCam.viewOnce;
      syncDmCamModeUi();
      showToast(dmCam.viewOnce ? '① Ver una sola vez activado.' : 'Modo normal.');
    });

    $('#btn-dm-cam-shutter')?.addEventListener('click', () => {
      if (dmCam.mode === 'video') toggleLiveVideoRecording();
      else captureLivePhotoFromStream();
    });

    $('#btn-dm-cam-retake')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      startDmCamStream();
    });

    $('#btn-dm-cam-send')?.addEventListener('click', () => {
      const file = dmCam.capturedFile;
      const vo = dmCam.viewOnce;
      if (!file) return;
      window.Lati2Sound?.tap();
      closeDialog('dialog-dm-camera');
      stageDmMediaFile(file, { viewOnce: vo, autoSend: true });
    });

    $('#btn-dm-cam-close')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      closeDialog('dialog-dm-camera');
    });

    $('#btn-dm-cam-native-alt')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (dmCam.mode === 'video') $('#dm-native-cam-video')?.click();
      else $('#dm-native-cam-photo')?.click();
    });
    $('#btn-dm-native-photo')?.addEventListener('click', () => $('#dm-native-cam-photo')?.click());
    $('#btn-dm-native-video')?.addEventListener('click', () => $('#dm-native-cam-video')?.click());

    $('#dialog-dm-camera')?.addEventListener('close', () => {
      stopDmCamStream();
      clearDmCamCaptured();
    });

    $('#dm-text-input')?.addEventListener('input', syncComposerActionButton);
    $('#dm-text-input')?.addEventListener('focus', () => {
      setTimeout(() => {
        syncDmVisualViewport();
        scrollDmToBottom(false);
      }, 120);
    });

    $('#btn-dm-clear-media')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      clearPendingMedia();
    });
    $('#btn-dm-clear-reply')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      clearReplyQuote();
    });

    // Thread header customize & overflow menu popover
    $('#btn-dm-customize')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      closeThreadPopover();
      openChatCustomizeModal();
    });
    $('#btn-dm-customize-inbox')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      openChatCustomizeModal();
    });
    $('#btn-opt-chat-theme')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      openChatCustomizeModal();
    });
    $('#btn-notif-sound-test')?.addEventListener('click', () => {
      window.Lati2Sound?.notification?.();
    });
    $('#btn-notif-sound-change')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      const outbox = $('#dialog-outbox');
      if (outbox?.open) outbox.close();
      openChatCustomizeModal();
    });
    $('#btn-dm-thread-menu')?.addEventListener('click', (e) => {
      e.stopPropagation();
      window.Lati2Sound?.tap();
      const pop = $('#dm-thread-popover');
      const btn = $('#btn-dm-thread-menu');
      if (!pop) return;
      const nextOpen = pop.hidden;
      pop.hidden = !nextOpen;
      if (btn) btn.setAttribute('aria-expanded', String(nextOpen));
    });
    $('#btn-dm-pop-customize')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      closeThreadPopover();
      openChatCustomizeModal();
    });
    $('#btn-dm-pop-archive')?.addEventListener('click', () => {
      closeThreadPopover();
      if (dmState.openGroup) {
        archiveDmChat('group', dmState.openGroup.id, !dmState.openGroup.isArchived);
      } else if (dmState.openThread) {
        archiveDmChat('dm', dmState.openThread.id, !dmState.openThread.isArchived);
      }
    });
    $('#btn-dm-pop-delete')?.addEventListener('click', () => {
      closeThreadPopover();
      if (dmState.openGroup) {
        deleteDmChat('group', dmState.openGroup.id, dmState.openGroup.name);
      } else if (dmState.openThread) {
        deleteDmChat('dm', dmState.openThread.id, dmState.openThread.otherUser?.displayName || '');
      }
    });

    // ---- VOICE NOTES RECORDER (iOS Safari MP4 + Android/Chrome WebM/Opus) ----
    function pickSupportedVoiceMime() {
      if (typeof MediaRecorder === 'undefined') return '';
      const candidates = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg'];
      for (const m of candidates) {
        try {
          if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m)) return m;
        } catch { /* ok */ }
      }
      return '';
    }

    function cleanupVoiceRecorderUi() {
      dmState.isRecording = false;
      clearInterval(dmState.recTimerId);
      dmState.recTimerId = null;
      if (dmState.recStream) {
        try { dmState.recStream.getTracks().forEach((tr) => tr.stop()); } catch { /* ok */ }
        dmState.recStream = null;
      }
      dmState.mediaRecorder = null;
      const recBar = $('#dm-voice-rec-bar');
      if (recBar) recBar.hidden = true;
      const voBtn = $('#btn-dm-voice-vo');
      if (voBtn) voBtn.setAttribute('aria-pressed', 'false');
      dmState.recViewOnce = false;
      renderDmThreadHeaderAndComposer();
    }

    async function sendVoiceNoteBlob(blob, durationSec, isViewOnce) {
      const g = dmState.openGroup;
      const t = dmState.openThread;
      if (!t && !g) return;
      if (!blob || blob.size < 120) {
        showToast('La nota de voz fue muy corta. Intenta grabar un poco más.');
        return;
      }
      const endpoint = g ? `/api/chat/groups/${g.id}/messages` : `/api/chat/threads/${t.id}/messages`;
      const mime = String(blob.type || 'audio/webm').split(';')[0] || 'audio/webm';
      const ext = mime.includes('mp4') || mime.includes('m4a') ? '.m4a' : mime.includes('ogg') ? '.ogg' : '.webm';
      const file = new File([blob], `voice-${Date.now()}${ext}`, { type: mime });
      const dur = Math.max(1, Math.round(durationSec || 1));

      dmState.sendingMedia = true;
      const tempId = `tmp_voice_${Date.now()}`;
      const localObjUrl = URL.createObjectURL(blob);
      const optimisticVoice = {
        id: tempId,
        isMine: true,
        isPending: true,
        body: '',
        mediaUrl: isViewOnce ? '' : localObjUrl,
        mediaType: 'audio',
        audioDuration: dur,
        viewOnce: Boolean(isViewOnce),
        viewedOnce: false,
        createdAt: new Date().toISOString(),
      };
      dmState.messages.push(optimisticVoice);
      appendDmMessageRow(optimisticVoice);
      window.Lati2Sound?.voiceSend?.();

      try {
        const fd = new FormData();
        fd.append('media', file);
        fd.append('audioDuration', String(dur));
        if (isViewOnce) fd.append('viewOnce', 'true');
        const res = await api(endpoint, { method: 'POST', body: fd, timeoutMs: 35000 });
        if (g && res.group) dmState.openGroup = res.group;
        if (!g && res.thread) dmState.openThread = res.thread;
        if (res.message) {
          dmState.messages = dmState.messages.map((m) => (m.id === tempId ? res.message : m));
          patchDmMessageRow(tempId, res.message);
        }
      } catch (err) {
        dmState.messages = dmState.messages.filter((m) => m.id !== tempId);
        removeDmMessageRow(tempId);
        window.Lati2Sound?.error?.();
        showToast(err.message || 'No se pudo enviar la nota de voz.');
      } finally {
        try { URL.revokeObjectURL(localObjUrl); } catch { /* ok */ }
        dmState.sendingMedia = false;
        renderDmThreadHeaderAndComposer();
      }
    }

    async function startVoiceRecording() {
      const canMedia = dmState.openGroup ? dmState.openGroup.canSendMedia : dmState.openThread?.canSendMedia;
      if (!canMedia) {
        showToast('Primero se necesita permiso aceptado para enviar notas de voz.');
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        showToast('Tu navegador no permite grabar notas de voz aquí. Usa Safari o Chrome actualizado.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = pickSupportedVoiceMime();
        const mr = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
        dmState.recStream = stream;
        dmState.mediaRecorder = mr;
        dmState.recChunks = [];
        dmState.recStartAt = Date.now();
        dmState.recShouldSend = false;
        dmState.recViewOnce = false;
        dmState.isRecording = true;

        mr.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) dmState.recChunks.push(ev.data);
        };
        mr.onstop = () => {
          const shouldSend = dmState.recShouldSend;
          const isVO = dmState.recViewOnce;
          const durSec = Math.max(1, Math.round((Date.now() - dmState.recStartAt) / 1000));
          const blob = new Blob(dmState.recChunks, { type: mr.mimeType || mimeType || 'audio/webm' });
          cleanupVoiceRecorderUi();
          if (shouldSend) sendVoiceNoteBlob(blob, durSec, isVO);
        };

        mr.start(200);
        window.Lati2Sound?.voiceStart?.();
        if (navigator.vibrate) try { navigator.vibrate(15); } catch { /* ok */ }

        const recBar = $('#dm-voice-rec-bar');
        const composer = $('#dm-composer');
        const timerEl = $('#dm-voice-rec-timer');
        if (composer) composer.hidden = true;
        if (recBar) recBar.hidden = false;
        if (timerEl) timerEl.textContent = '0:00';

        clearInterval(dmState.recTimerId);
        dmState.recTimerId = setInterval(() => {
          const elapsed = Math.floor((Date.now() - dmState.recStartAt) / 1000);
          if (timerEl) timerEl.textContent = formatDurationSec(elapsed);
          if (elapsed >= 180) stopVoiceRecording(true);
        }, 250);
      } catch (err) {
        cleanupVoiceRecorderUi();
        showToast(
          err?.name === 'NotAllowedError'
            ? 'Activa el permiso de micrófono en tu navegador para grabar notas de voz.'
            : 'No pudimos acceder al micrófono de tu dispositivo.'
        );
      }
    }

    function stopVoiceRecording(send) {
      if (!dmState.isRecording || !dmState.mediaRecorder) return;
      dmState.recShouldSend = Boolean(send);
      try {
        if (dmState.mediaRecorder.state !== 'inactive') {
          dmState.mediaRecorder.stop();
        } else {
          cleanupVoiceRecorderUi();
        }
      } catch {
        cleanupVoiceRecorderUi();
      }
    }

    $('#btn-dm-voice')?.addEventListener('click', () => startVoiceRecording());
    $('#btn-dm-voice-cancel')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      stopVoiceRecording(false);
    });
    $('#btn-dm-voice-send')?.addEventListener('click', () => stopVoiceRecording(true));
    $('#btn-dm-voice-vo')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      dmState.recViewOnce = !dmState.recViewOnce;
      const btn = $('#btn-dm-voice-vo');
      if (btn) btn.setAttribute('aria-pressed', String(dmState.recViewOnce));
      showToast(dmState.recViewOnce ? '① Nota de voz de una sola escucha activada.' : 'Nota de voz normal.');
    });

    // ---- VOICE NOTE WAVEFORM PLAYER ----
    function stopActiveVoiceAudio() {
      if (dmState.activeAudio) {
        try { dmState.activeAudio.pause(); } catch { /* ok */ }
        dmState.activeAudio = null;
      }
      if (dmState.activeVoiceMsgId) {
        const prevBtn = document.querySelector(`[data-voice-toggle="${CSS.escape(String(dmState.activeVoiceMsgId))}"]`);
        if (prevBtn) {
          prevBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><polygon points="7 4 20 12 7 20 7 4"/></svg>';
        }
        dmState.activeVoiceMsgId = null;
      }
    }

    function updateVoicePlayerProgress(msgId, currentTime, duration) {
      const box = document.querySelector(`.dm-voice-player[data-voice-msg-id="${CSS.escape(String(msgId))}"]`);
      if (!box) return;
      const ratio = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;
      const bars = box.querySelectorAll('.dm-voice-bar');
      const litCount = Math.round(ratio * bars.length);
      bars.forEach((b, i) => b.classList.toggle('is-played', i < litCount));
      const lbl = box.querySelector('.dm-voice-time-lbl');
      if (lbl) lbl.textContent = formatDurationSec(currentTime > 0 ? currentTime : duration);
    }

    function toggleVoicePlayback(msgId) {
      const box = document.querySelector(`.dm-voice-player[data-voice-msg-id="${CSS.escape(String(msgId))}"]`);
      if (!box) return;
      const url = box.dataset.voiceUrl;
      if (!url) return;

      if (dmState.activeVoiceMsgId === String(msgId) && dmState.activeAudio) {
        if (dmState.activeAudio.paused) {
          dmState.activeAudio.play().catch(() => {});
          const btn = box.querySelector('.dm-voice-play-btn');
          if (btn) btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
        } else {
          dmState.activeAudio.pause();
          const btn = box.querySelector('.dm-voice-play-btn');
          if (btn) btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><polygon points="7 4 20 12 7 20 7 4"/></svg>';
        }
        return;
      }

      stopActiveVoiceAudio();
      const audio = new Audio(url);
      audio.playbackRate = dmState.voiceSpeed || 1;
      dmState.activeAudio = audio;
      dmState.activeVoiceMsgId = String(msgId);
      const btn = box.querySelector('.dm-voice-play-btn');
      if (btn) btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';

      const fallbackDur = Number(box.dataset.voiceDur || 0);
      audio.addEventListener('timeupdate', () => {
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : fallbackDur;
        updateVoicePlayerProgress(msgId, audio.currentTime, dur);
      });
      audio.addEventListener('ended', () => {
        updateVoicePlayerProgress(msgId, 0, Number.isFinite(audio.duration) ? audio.duration : fallbackDur);
        stopActiveVoiceAudio();
      });
      audio.addEventListener('error', () => {
        stopActiveVoiceAudio();
        showToast('No se pudo reproducir esta nota de voz.');
      });
      audio.play().catch(() => {
        stopActiveVoiceAudio();
      });
    }

    // Ultra-Fluid 0ms Optimistic Text Send + Fast Compressed Photo/Video Send (1-to-1 DM OR Group)
    $('#dm-composer')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const g = dmState.openGroup;
      const t = dmState.openThread;
      if (!t && !g) return;
      const input = $('#dm-text-input');
      let text = (input?.value || '').trim();
      const file = dmState.pendingFile;
      if (!text && !file) return;

      if (text && dmState.replyTo) {
        text = `↩ ${dmState.replyTo.senderName}: ${dmState.replyTo.snippet}\n${text}`.slice(0, 1500);
        clearReplyQuote();
      }

      const endpoint = g ? `/api/chat/groups/${g.id}/messages` : `/api/chat/threads/${t.id}/messages`;

      // CASE A: Text-only message -> 0ms Optimistic Bubble (zero lag, keep typing freely!)
      if (!file) {
        const tempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const optimisticMsg = {
          id: tempId,
          isMine: true,
          isPending: true,
          body: text,
          mediaUrl: '',
          viewOnce: false,
          createdAt: new Date().toISOString(),
        };
        if (input) input.value = '';
        syncComposerActionButton();
        dmState.messages.push(optimisticMsg);
        appendDmMessageRow(optimisticMsg);
        window.Lati2Sound?.tap();

        try {
          const res = await api(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ body: text }),
          });
          if (g && res.group) dmState.openGroup = res.group;
          if (!g && res.thread) dmState.openThread = res.thread;
          if (res.message) {
            dmState.messages = dmState.messages.map((m) => (m.id === tempId ? res.message : m));
            patchDmMessageRow(tempId, res.message);
          }
          renderDmThreadHeaderAndComposer();
        } catch (err) {
          dmState.messages = dmState.messages.filter((m) => m.id !== tempId);
          removeDmMessageRow(tempId);
          if (input && !input.value) input.value = text;
          syncComposerActionButton();
          window.Lati2Sound?.error();
          showToast(err.message);
        }
        return;
      }

      // CASE B: Photo / Video upload -> Client-side compression + View-Once + Autonomous Server Neural Shield
      if (dmState.sendingMedia) return;
      dmState.sendingMedia = true;
      const isViewOnce = Boolean(dmState.pendingViewOnce);
      const isVideo = String(file.type || '').startsWith('video/');
      const videoFrame = dmState.pendingVideoFrame || '';
      const sendBtn = $('#btn-dm-send');
      if (sendBtn) sendBtn.disabled = true;

      const tempId = `tmp_media_${Date.now()}`;
      const optimisticMedia = {
        id: tempId,
        isMine: true,
        isPending: true,
        body: text || (isViewOnce ? '' : isVideo ? 'Subiendo video…' : 'Enviando foto…'),
        mediaUrl: '',
        mediaType: isVideo ? 'video' : 'image',
        viewOnce: isViewOnce,
        viewedOnce: false,
        createdAt: new Date().toISOString(),
      };
      if (input) input.value = '';
      clearPendingMedia();
      dmState.messages.push(optimisticMedia);
      appendDmMessageRow(optimisticMedia);
      window.Lati2Sound?.tap();

      try {
        const readyFile = isVideo ? file : await compressChatPhoto(file, { maxDim: 1280, quality: 0.82 });
        const fd = new FormData();
        fd.append('media', readyFile);
        if (text) fd.append('body', text);
        if (isViewOnce) fd.append('viewOnce', 'true');
        if (isVideo && videoFrame) fd.append('previewFrame', videoFrame);

        const res = await api(endpoint, {
          method: 'POST',
          body: fd,
          timeoutMs: 35000,
        });
        if (g && res.group) dmState.openGroup = res.group;
        if (!g && res.thread) dmState.openThread = res.thread;
        if (res.message) {
          dmState.messages = dmState.messages.map((m) => (m.id === tempId ? res.message : m));
          patchDmMessageRow(tempId, res.message);
        }
        renderDmThreadHeaderAndComposer();
      } catch (err) {
        dmState.messages = dmState.messages.filter((m) => m.id !== tempId);
        removeDmMessageRow(tempId);
        window.Lati2Sound?.error();
        showToast(err.message);
      } finally {
        dmState.sendingMedia = false;
        renderDmThreadHeaderAndComposer();
      }
    });

    // ---- CHAT TOUCH GESTURES: SWIPE-LEFT ARCHIVE/DELETE IN INBOX, SWIPE-RIGHT REPLY & DOUBLE-TAP ❤️ IN MESSAGES ----
    (function bindChatTouchInteractions() {
      // 1) Inbox swipe-left to reveal Archive / Delete buttons
      const inboxList = $('#dm-threads-list');
      let swipeItem = null;
      let sStartX = 0;
      let sStartY = 0;
      let sDragging = false;
      let sBaseOffset = 0;

      inboxList?.addEventListener(
        'touchstart',
        (ev) => {
          if (ev.target.closest('.dm-swipe-actions-tray, [data-dm-toggle-tray]')) return;
          const item = ev.target.closest('.dm-swipe-item');
          if (!item || ev.touches.length !== 1) return;
          swipeItem = item;
          sStartX = ev.touches[0].clientX;
          sStartY = ev.touches[0].clientY;
          sDragging = false;
          sBaseOffset = item.classList.contains('is-tray-open') ? -148 : 0;
        },
        { passive: true }
      );
      inboxList?.addEventListener(
        'touchmove',
        (ev) => {
          if (!swipeItem || ev.touches.length !== 1) return;
          const dx = ev.touches[0].clientX - sStartX;
          const dy = ev.touches[0].clientY - sStartY;
          if (!sDragging) {
            if (Math.abs(dx) < 12) return;
            if (Math.abs(dy) > Math.abs(dx)) {
              swipeItem = null;
              return;
            }
            sDragging = true;
            closeAllSwipeTrays(swipeItem);
            swipeItem.classList.add('is-swiping');
          }
          const fg = swipeItem.querySelector('.dm-swipe-foreground');
          const nextX = Math.max(-154, Math.min(0, sBaseOffset + dx));
          if (fg) fg.style.transform = `translate3d(${nextX}px, 0, 0)`;
        },
        { passive: true }
      );
      inboxList?.addEventListener('touchend', () => {
        if (!swipeItem) return;
        const item = swipeItem;
        swipeItem = null;
        item.classList.remove('is-swiping');
        if (!sDragging) return;
        const fg = item.querySelector('.dm-swipe-foreground');
        const cur = fg ? parseFloat((fg.style.transform.match(/-?\d+(\.\d+)?/) || ['0'])[0]) : 0;
        if (cur < -54) {
          item.classList.add('is-tray-open');
          if (fg) fg.style.transform = 'translate3d(-148px, 0, 0)';
          window.Lati2Sound?.swipe?.();
        } else {
          item.classList.remove('is-tray-open');
          if (fg) fg.style.transform = '';
        }
      });

      // 2) Message stream: Swipe-Right to Reply + Double-Tap to ❤️ React
      const scrollEl = $('#dm-messages-scroll');
      let msgRow = null;
      let mStartX = 0;
      let mStartY = 0;
      let mSwiped = false;
      let lastTapId = '';
      let lastTapAt = 0;

      scrollEl?.addEventListener(
        'touchstart',
        (ev) => {
          const row = ev.target.closest('.dm-msg-row');
          if (!row || ev.touches.length !== 1) return;
          if (ev.touches[0].clientX <= 34) return; // Leave left screen edge for iOS/Android swipe-back!
          msgRow = row;
          mStartX = ev.touches[0].clientX;
          mStartY = ev.touches[0].clientY;
          mSwiped = false;
        },
        { passive: true }
      );
      scrollEl?.addEventListener(
        'touchmove',
        (ev) => {
          if (!msgRow || ev.touches.length !== 1) return;
          const dx = ev.touches[0].clientX - mStartX;
          const dy = ev.touches[0].clientY - mStartY;
          if (Math.abs(dy) > 22 && !mSwiped) {
            msgRow = null;
            return;
          }
          if (dx > 14 && dx > Math.abs(dy) * 1.3) {
            mSwiped = true;
            const bubble = msgRow.querySelector('.dm-bubble');
            if (bubble) bubble.style.transform = `translate3d(${Math.min(54, dx * 0.65)}px, 0, 0)`;
          }
        },
        { passive: true }
      );
      scrollEl?.addEventListener('touchend', () => {
        if (!msgRow) return;
        const row = msgRow;
        msgRow = null;
        const bubble = row.querySelector('.dm-bubble');
        const dist = bubble ? parseFloat((bubble.style.transform.match(/-?\d+(\.\d+)?/) || ['0'])[0]) : 0;
        if (bubble) bubble.style.transform = '';
        if (mSwiped && dist >= 34) {
          setReplyQuote(row.dataset.dmReplySender, row.dataset.dmReplySnippet);
          if (navigator.vibrate) try { navigator.vibrate(12); } catch { /* ok */ }
        }
      });

      // Double-tap / double-click any bubble to toggle ❤️ reaction
      scrollEl?.addEventListener('click', (ev) => {
        const bubble = ev.target.closest('.dm-bubble');
        if (!bubble || ev.target.closest('button, video, audio, img[data-dm-zoom-img]')) return;
        const row = bubble.closest('.dm-msg-row');
        const id = row?.dataset.dmMsgId;
        if (!id) return;
        const now = Date.now();
        if (lastTapId === id && now - lastTapAt < 340) {
          lastTapId = '';
          lastTapAt = 0;
          if (dmState.reactions.get(id) === '❤️') dmState.reactions.delete(id);
          else {
            dmState.reactions.set(id, '❤️');
            window.Lati2Sound?.heartbeat?.();
            if (navigator.vibrate) try { navigator.vibrate(14); } catch { /* ok */ }
          }
          const msgObj = dmState.messages.find((m) => String(m.id) === String(id));
          if (msgObj) patchDmMessageRow(id, msgObj);
        } else {
          lastTapId = id;
          lastTapAt = now;
        }
      });
    })();

    // Delegated clicks inside DM, Groups, View-Once, Personalization, Voice Player, Archive/Delete & Feed DM buttons
    document.addEventListener('click', async (e) => {
      if (!e.target.closest('#dm-thread-popover') && !e.target.closest('#btn-dm-thread-menu')) {
        closeThreadPopover();
      }
      if (!e.target.closest('.dm-swipe-item')) {
        closeAllSwipeTrays();
      }

      // Chat Personalization Pickers
      const bgPick = e.target.closest('[data-set-chat-bg]');
      if (bgPick) {
        window.Lati2Sound?.tap();
        chatPrefs.bg = bgPick.dataset.setChatBg || 'seda';
        applyChatPrefs();
        return;
      }
      const bubPick = e.target.closest('[data-set-chat-bubble]');
      if (bubPick) {
        window.Lati2Sound?.tap();
        chatPrefs.bubble = bubPick.dataset.setChatBubble || 'auto';
        applyChatPrefs();
        return;
      }
      const fontPick = e.target.closest('[data-set-chat-font]');
      if (fontPick) {
        window.Lati2Sound?.tap();
        chatPrefs.font = fontPick.dataset.setChatFont || 'md';
        applyChatPrefs();
        return;
      }
      const soundPick = e.target.closest('[data-set-notif-sound]');
      if (soundPick) {
        window.Lati2Sound?.setNotifSound?.(soundPick.dataset.setNotifSound, true);
        applyChatPrefs();
        return;
      }

      // Voice Note Play / Speed / Seek
      const voiceToggle = e.target.closest('[data-voice-toggle]');
      if (voiceToggle) {
        e.stopPropagation();
        toggleVoicePlayback(voiceToggle.dataset.voiceToggle);
        return;
      }
      const voiceSpeedBtn = e.target.closest('[data-voice-speed]');
      if (voiceSpeedBtn) {
        e.stopPropagation();
        window.Lati2Sound?.tap();
        const speeds = [1, 1.5, 2];
        const nextIdx = (speeds.indexOf(dmState.voiceSpeed) + 1) % speeds.length;
        dmState.voiceSpeed = speeds[nextIdx];
        if (dmState.activeAudio) dmState.activeAudio.playbackRate = dmState.voiceSpeed;
        $$('.dm-voice-speed-btn').forEach((b) => { b.textContent = `${dmState.voiceSpeed}×`; });
        return;
      }
      const voiceWave = e.target.closest('[data-voice-seek]');
      if (voiceWave) {
        const msgId = voiceWave.dataset.voiceSeek;
        if (dmState.activeVoiceMsgId === String(msgId) && dmState.activeAudio && Number.isFinite(dmState.activeAudio.duration)) {
          const rect = voiceWave.getBoundingClientRect();
          const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
          dmState.activeAudio.currentTime = pct * dmState.activeAudio.duration;
        } else {
          toggleVoicePlayback(msgId);
        }
        return;
      }

      // Inbox row "⋯" opens native iOS-style bottom Action Sheet (Archive / Delete / Open)
      const trayToggle = e.target.closest('[data-dm-toggle-tray]');
      if (trayToggle) {
        e.stopPropagation();
        window.Lati2Sound?.tap();
        closeAllSwipeTrays();
        openDmRowActionSheet({
          kind: trayToggle.dataset.dmRowKind || 'dm',
          id: Number(trayToggle.dataset.dmRowId),
          label: trayToggle.dataset.dmRowLabel || '',
          isArchived: trayToggle.dataset.dmRowArchived === '1',
        });
        return;
      }

      // Inbox Archive / Unarchive action
      const archiveBtn = e.target.closest('[data-dm-archive-id]');
      if (archiveBtn) {
        e.stopPropagation();
        closeAllSwipeTrays();
        archiveDmChat(
          archiveBtn.dataset.dmArchiveKind || 'dm',
          Number(archiveBtn.dataset.dmArchiveId),
          archiveBtn.dataset.dmArchiveVal !== '0'
        );
        return;
      }

      // Inbox Delete action
      const deleteBtn = e.target.closest('[data-dm-delete-id]');
      if (deleteBtn) {
        e.stopPropagation();
        closeAllSwipeTrays();
        deleteDmChat(
          deleteBtn.dataset.dmDeleteKind || 'dm',
          Number(deleteBtn.dataset.dmDeleteId),
          deleteBtn.dataset.dmDeleteLabel || ''
        );
        return;
      }

      const feedDmBtn = e.target.closest('[data-feed-dm]');
      if (feedDmBtn) {
        window.Lati2Sound?.tap();
        const alias = feedDmBtn.dataset.feedDm;
        if (alias) startDmWithAlias(alias);
        return;
      }

      const startBtn = e.target.closest('[data-dm-start-alias]');
      if (startBtn) {
        window.Lati2Sound?.tap();
        startDmWithAlias(startBtn.dataset.dmStartAlias);
        return;
      }

      const dmTabBtn = e.target.closest('[data-dm-tab]');
      if (dmTabBtn) {
        window.Lati2Sound?.tap();
        const nextTab = dmTabBtn.dataset.dmTab;
        dmState.tab = nextTab === 'requests' ? 'requests' : nextTab === 'archived' ? 'archived' : 'active';
        renderDmInbox();
        return;
      }

      const threadRow = e.target.closest('[data-open-dm-thread]');
      if (threadRow) {
        const swipeWrap = threadRow.closest('.dm-swipe-item');
        if (swipeWrap?.classList.contains('is-tray-open')) {
          closeAllSwipeTrays();
          return;
        }
        window.Lati2Sound?.tap();
        openDmThreadById(Number(threadRow.dataset.openDmThread));
        return;
      }

      const groupRow = e.target.closest('[data-open-dm-group]');
      if (groupRow) {
        const swipeWrap = groupRow.closest('.dm-swipe-item');
        if (swipeWrap?.classList.contains('is-tray-open')) {
          closeAllSwipeTrays();
          return;
        }
        window.Lati2Sound?.tap();
        openDmGroupById(Number(groupRow.dataset.openDmGroup));
        return;
      }

      // Group Emoji Picker inside #dialog-dm-multi
      const emoBtn = e.target.closest('[data-group-emoji]');
      if (emoBtn) {
        window.Lati2Sound?.tap();
        dmState.multiEmoji = emoBtn.dataset.groupEmoji || '💖';
        $$('[data-group-emoji]').forEach((b) => b.classList.toggle('is-active', b === emoBtn));
        return;
      }

      // Multi-Select User Row inside #dialog-dm-multi
      const multiRow = e.target.closest('[data-multi-toggle-alias]');
      if (multiRow) {
        window.Lati2Sound?.tap();
        const alias = multiRow.dataset.multiToggleAlias;
        if (alias) {
          if (dmState.multiSelected.has(alias)) dmState.multiSelected.delete(alias);
          else dmState.multiSelected.add(alias);
          renderMultiUsersList($('#dm-multi-search')?.value || '');
        }
        return;
      }

      // Open View-Once ("Ver una sola vez") disappearing photo/video/voice note in full-screen cinema modal
      const openOnceBtn = e.target.closest('[data-dm-open-once-id]');
      if (openOnceBtn) {
        window.Lati2Sound?.tap();
        const msgId = Number(openOnceBtn.dataset.dmOpenOnceId);
        const url = dmState.openGroup
          ? `/api/chat/group-messages/${msgId}/open-once`
          : `/api/chat/messages/${msgId}/open-once`;
        openOnceBtn.disabled = true;
        const origLabel = openOnceBtn.textContent;
        openOnceBtn.textContent = 'Abriendo…';
        try {
          const res = await api(url, { method: 'POST' });
          if (res.message) {
            dmState.messages = dmState.messages.map((m) => (Number(m.id) === msgId ? res.message : m));
            patchDmMessageRow(msgId, res.message);
          }
          const dlg = $('#dialog-view-once');
          const titleEl = $('#vo-cinema-title');
          const subEl = $('#vo-cinema-sub');
          const stage = $('#vo-media-stage');
          const foot = dlg?.querySelector('.vo-cinema-foot');
          if (titleEl) {
            titleEl.textContent =
              res.mediaType === 'audio'
                ? 'Nota de voz · Escuchar 1 vez'
                : res.mediaType === 'video'
                ? 'Video · Ver 1 sola vez'
                : 'Foto · Ver 1 sola vez';
          }
          if (subEl) subEl.textContent = 'Se eliminó del servidor · Desaparece al cerrar';
          if (foot) foot.textContent = '🛡️ Contenido de una sola vez · No se puede volver a abrir';
          if (stage) {
            stage.innerHTML =
              res.mediaType === 'audio'
                ? `<div style="display:flex;flex-direction:column;align-items:center;gap:18px;width:100%;max-width:340px;">
                    <div style="width:92px;height:92px;border-radius:50%;background:linear-gradient(135deg,#FF4D8D,#8B5CF6);display:flex;align-items:center;justify-content:center;font-size:38px;box-shadow:0 16px 40px rgba(255,77,141,0.35);">🎤</div>
                    <audio src="${escapeHtml(res.dataUrl)}" controls autoplay style="width:100%;"></audio>
                   </div>`
                : res.mediaType === 'video'
                ? `<video src="${escapeHtml(res.dataUrl)}" controls autoplay playsinline controlsList="nodownload"></video>`
                : `<img src="${escapeHtml(res.dataUrl)}" alt="Foto de una sola vista" draggable="false">`;
          }
          if (dlg && !dlg.open) dlg.showModal();
        } catch (err) {
          showToast(err.message);
          openOnceBtn.disabled = false;
          openOnceBtn.textContent = origLabel;
          if (/expir|abierto/i.test(String(err.message || ''))) {
            const expiredMsg = dmState.messages.find((m) => Number(m.id) === msgId);
            if (expiredMsg) {
              const updated = { ...expiredMsg, viewedOnce: true, canOpenOnce: false };
              dmState.messages = dmState.messages.map((m) => (Number(m.id) === msgId ? updated : m));
              patchDmMessageRow(msgId, updated);
            }
          }
        }
        return;
      }

      // Reveal sensitive photo/video after answering "Sí, aceptar y ver" (DM or Group)
      const revealBtn = e.target.closest('[data-dm-reveal-id]');
      if (revealBtn) {
        window.Lati2Sound?.tap();
        const msgId = Number(revealBtn.dataset.dmRevealId);
        const url = dmState.openGroup
          ? `/api/chat/group-messages/${msgId}/reveal`
          : `/api/chat/messages/${msgId}/reveal`;
        revealBtn.disabled = true;
        try {
          const res = await api(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reveal: true }),
          });
          dmState.messages = dmState.messages.map((m) => (Number(m.id) === msgId ? res.message : m));
          patchDmMessageRow(msgId, res.message);
        } catch (err) {
          showToast(err.message);
          revealBtn.disabled = false;
        }
        return;
      }

      // Re-hide revealed sensitive photo/video (DM or Group)
      const hideBtn = e.target.closest('[data-dm-hide-id]');
      if (hideBtn) {
        window.Lati2Sound?.tap();
        const msgId = Number(hideBtn.dataset.dmHideId);
        const url = dmState.openGroup
          ? `/api/chat/group-messages/${msgId}/reveal`
          : `/api/chat/messages/${msgId}/reveal`;
        try {
          const res = await api(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reveal: false }),
          });
          dmState.messages = dmState.messages.map((m) => (Number(m.id) === msgId ? res.message : m));
          patchDmMessageRow(msgId, res.message);
        } catch (err) {
          showToast(err.message);
        }
        return;
      }

      // Keep hidden & block sender right from sensitive shield card (DM or Group)
      const blockSenderBtn = e.target.closest('[data-dm-block-sender]');
      if (blockSenderBtn) {
        window.Lati2Sound?.tap();
        const targetAlias = blockSenderBtn.dataset.dmBlockSender;
        const targetName = blockSenderBtn.dataset.dmBlockName;
        if (targetAlias) blockAliasFromDm(targetAlias, targetName);
        else blockCurrentDmPeer();
        return;
      }

      // Retry button if inbox, thread, or group failed to load due to transient connection error
      const retryInboxBtn = e.target.closest('[data-dm-retry-inbox]');
      if (retryInboxBtn) {
        window.Lati2Sound?.tap();
        loadDmInbox({ keepOpenThread: false });
        return;
      }
      const retryThreadBtn = e.target.closest('[data-dm-retry-thread]');
      if (retryThreadBtn) {
        window.Lati2Sound?.tap();
        openDmThreadById(Number(retryThreadBtn.dataset.dmRetryThread));
        return;
      }
      const retryGroupBtn = e.target.closest('[data-dm-retry-group]');
      if (retryGroupBtn) {
        window.Lati2Sound?.tap();
        openDmGroupById(Number(retryGroupBtn.dataset.dmRetryGroup));
        return;
      }

      // Quick action pills inside empty inbox state (Crear grupo / Enviar a varios)
      const emptyAct = e.target.closest('[data-dm-empty-action]');
      if (emptyAct) {
        window.Lati2Sound?.tap();
        openMultiChatModal(emptyAct.dataset.dmEmptyAction === 'broadcast' ? 'broadcast' : 'group');
        return;
      }

      // Click revealed DM photo to open sleek in-app full-screen cinema lightbox
      const zoomImg = e.target.closest('[data-dm-zoom-img]');
      if (zoomImg) {
        window.Lati2Sound?.tap();
        const src = zoomImg.dataset.dmZoomImg;
        const dlg = $('#dialog-view-once');
        const titleEl = $('#vo-cinema-title');
        const subEl = $('#vo-cinema-sub');
        const stage = $('#vo-media-stage');
        const foot = dlg?.querySelector('.vo-cinema-foot');
        if (src && dlg && stage) {
          if (titleEl) titleEl.textContent = 'Foto del chat';
          if (subEl) subEl.textContent = dmState.openGroup?.name || dmState.openThread?.otherUser?.displayName || 'Lati2';
          if (foot) foot.textContent = 'Desliza abajo o toca × para volver a la conversación';
          stage.innerHTML = `<img src="${escapeHtml(src)}" alt="Foto ampliada">`;
          if (!dlg.open) dlg.showModal();
        }
        return;
      }

      // 1-Tap Fun Icebreaker Greeting Chip -> fills input and focuses ready to send
      const iceBtn = e.target.closest('[data-dm-icebreaker]');
      if (iceBtn) {
        window.Lati2Sound?.tap();
        const input = $('#dm-text-input');
        if (input && !input.disabled) {
          input.value = iceBtn.dataset.dmIcebreaker || '';
          syncComposerActionButton();
          input.focus();
        }
        return;
      }

      // Visit peer profile from inside intro hero card
      const visitPeerBtn = e.target.closest('[data-dm-visit-peer]');
      if (visitPeerBtn) {
        window.Lati2Sound?.tap();
        const alias = visitPeerBtn.dataset.dmVisitPeer;
        if (alias) loadProfileByAlias(alias, true);
        return;
      }

      // Escudo IA info item in thread menu
      if (e.target.closest('#btn-dm-shield-info')) {
        closeThreadPopover();
        window.Lati2Sound?.tap();
        showToast('🛡️ Escudo IA neuronal activo: detecta automáticamente fotos explícitas y las bloquea parcialmente hasta que decidas si verlas. También soporta ① Ver una sola vez.');
      }
    });

    // Expose back helper for the iOS / Android interactive swipe-back gesture
    window.__lati2CloseOpenDmThread = () => {
      if (!dmState.openThread && !dmState.openGroup) return false;
      stopActiveVoiceAudio();
      if (dmState.isRecording) stopVoiceRecording(false);
      dmState.openThread = null;
      dmState.openGroup = null;
      clearPendingMedia();
      clearReplyQuote();
      closeThreadPopover();
      renderDmThread();
      loadDmInbox({ keepOpenThread: false });
      return true;
    };
  }

  // ============================================================================
  // NATIVE iOS & ANDROID GESTURE ENGINE (Edge Swipe-Back, Swipe-Down Dismiss,
  // Horizontal Tab Swipe, Pull-to-Refresh + Tactile Haptic Feedback)
  // ============================================================================
  function initNativeGestures() {
    const GESTURE_KEY = 'lati2_gestures_enabled';
    let gesturesEnabled = true;
    try {
      if (localStorage.getItem(GESTURE_KEY) === '0') gesturesEnabled = false;
    } catch { /* ok */ }

    const toggleBtn = $('#btn-opt-gestures');
    function syncGestureToggleUi() {
      if (!toggleBtn) return;
      toggleBtn.classList.toggle('is-on', gesturesEnabled);
      toggleBtn.setAttribute('aria-checked', String(gesturesEnabled));
    }
    syncGestureToggleUi();
    toggleBtn?.addEventListener('click', () => {
      gesturesEnabled = !gesturesEnabled;
      try { localStorage.setItem(GESTURE_KEY, gesturesEnabled ? '1' : '0'); } catch { /* ok */ }
      syncGestureToggleUi();
      window.Lati2Sound?.tap?.();
      showToast(gesturesEnabled ? '✨ Gestos tipo iPhone y Android activados.' : 'Gestos táctiles desactivados.');
    });

    const edgePill = $('#gesture-edge-pill');
    const pullPill = $('#pull-refresh-pill');
    const pullLabel = pullPill?.querySelector('.pull-refresh-label');
    const pullIco = pullPill?.querySelector('.pull-refresh-ico');
    const TAB_ORDER = ['heart', 'feed', 'ranking', 'store', 'profile'];

    let mode = ''; // 'edge-back' | 'modal-down' | 'tab-swipe' | 'pull-refresh'
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let activeDialog = null;
    let pullReady = false;
    let isRefreshing = false;

    function getTopOpenDialog() {
      const openDialogs = $$('dialog[open]');
      return openDialogs.length ? openDialogs[openDialogs.length - 1] : null;
    }

    function hasHorizontalScrollAncestor(el) {
      let node = el;
      while (node && node !== document.body) {
        if (
          node.classList?.contains('dm-quick-rail') ||
          node.classList?.contains('dm-swipe-item') ||
          node.classList?.contains('store-cat-bar') ||
          node.classList?.contains('heart-stage') ||
          node.classList?.contains('heart-zoom-stage')
        ) {
          return true;
        }
        const style = window.getComputedStyle(node);
        if ((style.overflowX === 'auto' || style.overflowX === 'scroll') && node.scrollWidth > node.clientWidth + 8) {
          return true;
        }
        node = node.parentElement;
      }
      return false;
    }

    document.addEventListener(
      'touchstart',
      (ev) => {
        if (!gesturesEnabled || ev.touches.length !== 1) return;
        if (ev.target?.closest?.('#pv-media-stage')) return;
        const touch = ev.touches[0];
        startX = touch.clientX;
        startY = touch.clientY;
        startTime = Date.now();
        mode = '';
        pullReady = false;
        activeDialog = getTopOpenDialog();

        // 1. Left-Edge Interactive Back Gesture (iOS / Android 15 Predictive Back!)
        if (startX <= 34) {
          const canBack = Boolean(
            activeDialog ||
              document.body.classList.contains('dm-thread-open') ||
              state.activeView === 'chat' ||
              (state.activeView === 'heart' && state.me && state.featured && state.featured.alias !== state.me.alias)
          );
          if (canBack) {
            mode = 'edge-back';
            const pane = $('#dm-thread-pane');
            if (document.body.classList.contains('dm-thread-open') && pane) {
              pane.classList.add('is-gesture-dragging');
            }
            return;
          }
        }

        // 2. Swipe-Down to Dismiss open Modal / Lightbox
        if (activeDialog) {
          const scrollable = activeDialog.querySelector('.dm-custom-body, .legal-modal-body, .notif-list, .dialog-form');
          const atTop = !scrollable || scrollable.scrollTop <= 2;
          if (atTop) {
            mode = 'modal-down';
          }
          return;
        }

        if (document.body.classList.contains('dm-thread-open')) return;
        if (ev.target.closest('input, textarea, select, [contenteditable="true"]')) return;
        if (ev.target.closest('.dm-swipe-item, .dm-swipe-actions-tray, .dm-thread-popover')) return;

        // 3. Pull-to-Refresh when at top of window OR horizontal tab swipe
        if (window.scrollY <= 2 && !isRefreshing) {
          mode = 'pull-or-tab';
        } else if (!hasHorizontalScrollAncestor(ev.target)) {
          mode = 'tab-swipe';
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'touchmove',
      (ev) => {
        if (!mode || !gesturesEnabled || ev.touches.length !== 1) return;
        const dx = ev.touches[0].clientX - startX;
        const dy = ev.touches[0].clientY - startY;

        if (mode === 'edge-back') {
          if (dx <= 6 || Math.abs(dy) > dx * 1.4) return;
          const progress = Math.min(1, dx / 110);
          if (edgePill) {
            edgePill.classList.add('is-active');
            edgePill.style.transform = `translate3d(${Math.min(46, dx * 0.55)}px, -50%, 0) scale(${0.85 + progress * 0.22})`;
          }
          if (document.body.classList.contains('dm-thread-open')) {
            const pane = $('#dm-thread-pane');
            if (pane) {
              const clampedDx = Math.min(window.innerWidth, dx);
              pane.style.transform =
                window.innerWidth < 640
                  ? `translate3d(${clampedDx}px, 0, 0)`
                  : `translate3d(calc(-50% + ${clampedDx}px), 0, 0)`;
            }
          }
          return;
        }

        if (mode === 'modal-down' && activeDialog) {
          if (dy > 16 && dy > Math.abs(dx) * 1.35) {
            activeDialog.style.transform = `translate3d(0, ${Math.min(200, dy * 0.72)}px, 0)`;
            activeDialog.style.opacity = String(Math.max(0.55, 1 - dy / 460));
          }
          return;
        }

        if (mode === 'pull-or-tab') {
          if (Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.35 && !hasHorizontalScrollAncestor(ev.target)) {
            mode = 'tab-swipe';
            return;
          }
          if (dy > 18 && dy > Math.abs(dx) * 1.4 && window.scrollY <= 2) {
            mode = 'pull-refresh';
          }
        }

        if (mode === 'pull-refresh' && pullPill) {
          if (dy <= 0) return;
          const pullY = Math.min(82, dy * 0.48);
          pullReady = pullY >= 54;
          pullPill.classList.add('is-visible');
          pullPill.classList.remove('is-refreshing');
          pullPill.style.transform = `translate3d(-50%, ${pullY - 12}px, 0)`;
          if (pullIco) pullIco.textContent = pullReady ? '↑' : '↓';
          if (pullLabel) pullLabel.textContent = pullReady ? 'Suelta para actualizar' : 'Desliza para actualizar';
        }
      },
      { passive: true }
    );

    document.addEventListener('touchend', async (ev) => {
      if (!mode || !gesturesEnabled) return;
      const curMode = mode;
      mode = '';
      const endTouch = ev.changedTouches?.[0];
      const dx = endTouch ? endTouch.clientX - startX : 0;
      const dy = endTouch ? endTouch.clientY - startY : 0;
      const elapsed = Math.max(1, Date.now() - startTime);
      const velocityX = dx / elapsed;

      if (curMode === 'edge-back') {
        if (edgePill) {
          edgePill.classList.remove('is-active');
          edgePill.style.transform = '';
        }
        const pane = $('#dm-thread-pane');
        const shouldBack = dx >= 84 || (dx >= 44 && velocityX > 0.35);

        if (document.body.classList.contains('dm-thread-open') && pane) {
          pane.classList.remove('is-gesture-dragging');
          pane.classList.add('is-gesture-animating');
          if (shouldBack) {
            pane.style.transform =
              window.innerWidth < 640
                ? 'translate3d(100vw, 0, 0)'
                : 'translate3d(calc(-50% + 100vw), 0, 0)';
            window.Lati2Sound?.swipe?.();
            if (navigator.vibrate) try { navigator.vibrate(10); } catch { /* ok */ }
            setTimeout(() => {
              pane.classList.remove('is-gesture-animating');
              pane.style.transform = '';
              window.__lati2CloseOpenDmThread?.();
            }, 200);
          } else {
            pane.style.transform = '';
            setTimeout(() => pane.classList.remove('is-gesture-animating'), 240);
          }
          return;
        }

        if (shouldBack) {
          window.Lati2Sound?.swipe?.();
          if (navigator.vibrate) try { navigator.vibrate(10); } catch { /* ok */ }
          if (activeDialog?.open) {
            activeDialog.close();
          } else if (state.activeView === 'chat') {
            setActiveView('heart');
          } else if (state.activeView === 'heart' && state.me && state.featured && state.featured.alias !== state.me.alias) {
            loadProfileByAlias(state.me.alias, true);
          }
        }
        return;
      }

      if (curMode === 'modal-down' && activeDialog) {
        const dlg = activeDialog;
        activeDialog = null;
        if (dy >= 92 || (dy >= 48 && dy / elapsed > 0.38)) {
          window.Lati2Sound?.swipe?.();
          if (navigator.vibrate) try { navigator.vibrate(10); } catch { /* ok */ }
          dlg.style.transform = '';
          dlg.style.opacity = '';
          if (dlg.open) dlg.close();
        } else {
          dlg.style.transform = '';
          dlg.style.opacity = '';
        }
        return;
      }

      if (curMode === 'tab-swipe') {
        const curIdx = TAB_ORDER.indexOf(state.activeView);
        if (curIdx >= 0 && Math.abs(dx) >= 78 && Math.abs(dx) > Math.abs(dy) * 1.55) {
          const nextIdx = dx < 0 ? curIdx + 1 : curIdx - 1;
          if (nextIdx >= 0 && nextIdx < TAB_ORDER.length) {
            window.Lati2Sound?.swipe?.();
            if (navigator.vibrate) try { navigator.vibrate(8); } catch { /* ok */ }
            setActiveView(TAB_ORDER[nextIdx]);
          }
        }
        return;
      }

      if (curMode === 'pull-refresh' && pullPill) {
        if (pullReady && !isRefreshing) {
          isRefreshing = true;
          pullPill.classList.add('is-refreshing');
          pullPill.style.transform = 'translate3d(-50%, 10px, 0)';
          if (pullIco) pullIco.textContent = '↻';
          if (pullLabel) pullLabel.textContent = 'Actualizando…';
          window.Lati2Sound?.swipe?.();
          if (navigator.vibrate) try { navigator.vibrate(12); } catch { /* ok */ }
          try {
            if (state.activeView === 'chat') {
              window.__lati2RefreshDm?.();
            } else if (state.activeView === 'feed') {
              await loadFeed?.(true);
            } else if (state.activeView === 'ranking') {
              await loadRanking?.();
            } else if (state.featured?.alias) {
              await loadProfileByAlias(state.featured.alias, false);
            }
          } catch { /* ok */ }
          setTimeout(() => {
            pullPill.classList.remove('is-visible', 'is-refreshing');
            pullPill.style.transform = '';
            isRefreshing = false;
          }, 420);
        } else {
          pullPill.classList.remove('is-visible');
          pullPill.style.transform = '';
        }
      }
    });
  }

  function initLiveRealtimeSync() {
    // Pause SSE when app goes to background on iOS/Android so sockets NEVER stall fetch()!
    document.addEventListener('visibilitychange', async () => {
      if (document.visibilityState === 'hidden') {
        closeLiveEventSource();
        return;
      }
      connectLiveEventSource();
      if (liveKnownBuildId) {
        try {
          const h = await api('/api/health', { timeoutMs: 5000 });
          if (h?.buildId && h.buildId !== liveKnownBuildId) {
            applyLiveAppUpdate();
          }
        } catch { /* ok */ }
      }
    });

    window.addEventListener('pagehide', closeLiveEventSource);
    window.addEventListener('beforeunload', closeLiveEventSource);

    connectLiveEventSource();
  }

  // Global broken-image safety net: never display broken image icons anywhere
  document.addEventListener(
    'error',
    (ev) => {
      const el = ev.target;
      if (el && el.tagName === 'IMG' && !el.dataset.lati2FallbackApplied) {
        el.dataset.lati2FallbackApplied = '1';
        el.src = '/assets/brand/app-icon.jpg';
      }
    },
    true
  );

  // ---- DIALOG 17: ESTUDIO DE PUBLICACIÓN ESTILO INSTAGRAM (POST 1080×1200 + REEL 9:16) ----
  const STUDIO_FILTER_CSS = {
    normal: 'none',
    clarendon: 'contrast(1.22) saturate(1.28) brightness(1.04)',
    juno: 'sepia(0.14) contrast(1.14) brightness(1.06) saturate(1.32)',
    lark: 'brightness(1.1) contrast(0.95) saturate(1.12)',
    warm: 'sepia(0.28) saturate(1.26) brightness(1.03)',
    vivid: 'saturate(1.52) contrast(1.12)',
    vintage: 'sepia(0.42) contrast(1.06) brightness(0.96) saturate(0.88)',
    noir: 'grayscale(1) contrast(1.28) brightness(0.98)',
  };

  const mediaStudio = {
    mode: 'photo', // 'photo' | 'reel' (9:16) | 'video_horizontal' (16:9 1920x1080)
    file: null,
    previewUrl: '',
    filterName: 'normal',
    cropPosition: 'centre',
    uploading: false,
  };

  function isStudioVideoMode(mode) {
    return mode === 'reel' || mode === 'video_horizontal';
  }

  function resetMediaStudioFile() {
    if (mediaStudio.previewUrl) {
      try { URL.revokeObjectURL(mediaStudio.previewUrl); } catch { /* ok */ }
      mediaStudio.previewUrl = '';
    }
    mediaStudio.file = null;
    mediaStudio.filterName = 'normal';
    mediaStudio.cropPosition = 'centre';
    const img = $('#ig-studio-preview-img');
    const vid = $('#ig-studio-preview-video');
    if (img) { img.hidden = true; img.removeAttribute('src'); img.className = 'ig-fx-normal'; img.style.objectPosition = 'center center'; }
    if (vid) {
      try { vid.pause(); } catch { /* ok */ }
      vid.hidden = true;
      vid.removeAttribute('src');
      vid.className = 'ig-fx-normal';
    }
    const empty = $('#ig-studio-empty');
    if (empty) empty.hidden = false;
    const rechoose = $('#ig-studio-rechoose');
    if (rechoose) rechoose.hidden = true;
    const filtersWrap = $('#ig-studio-filters-wrap');
    if (filtersWrap) filtersWrap.hidden = true;
    const pubBtn = $('#btn-studio-publish');
    if (pubBtn) {
      pubBtn.disabled = true;
      pubBtn.textContent = 'Publicar en mi perfil';
    }
    const fb = $('#studio-feedback');
    if (fb) fb.textContent = '';
    $$('[data-studio-filter]').forEach((b) => b.classList.toggle('is-active', b.dataset.studioFilter === 'normal'));
    $$('[data-studio-crop]').forEach((b) => b.classList.toggle('is-active', b.dataset.studioCrop === 'centre'));
  }

  function syncMediaStudioMode(mode) {
    const cleanMode = mode === 'reel' || mode === 'video_horizontal' ? mode : 'photo';
    mediaStudio.mode = cleanMode;
    const isVert = cleanMode === 'reel';
    const isHoriz = cleanMode === 'video_horizontal';
    const isVid = isVert || isHoriz;

    $$('[data-studio-mode]').forEach((tab) => {
      const act = tab.dataset.studioMode === cleanMode;
      tab.classList.toggle('is-active', act);
      tab.setAttribute('aria-selected', String(act));
    });
    const stage = $('#ig-studio-stage');
    if (stage) {
      stage.classList.toggle('is-reel', isVert);
      stage.classList.toggle('is-video-horizontal', isHoriz);
      stage.classList.toggle('is-photo', !isVid);
    }
    const emptyTitle = $('#ig-studio-empty-title');
    if (emptyTitle) {
      emptyTitle.textContent = isHoriz
        ? 'Elige un video horizontal (1920×1080)'
        : isVert
        ? 'Elige un video vertical (9:16)'
        : 'Elige una foto para tu perfil';
    }
    const badge = $('#ig-studio-ratio-badge');
    if (badge) {
      badge.textContent = isHoriz ? '1920 × 1080 · 16:9' : isVert ? '9:16 · VERTICAL' : 'FOTO';
    }
    const cropPills = $('#ig-studio-crop-pills');
    if (cropPills) cropPills.hidden = isVid;
    const pubBtn = $('#btn-studio-publish');
    if (pubBtn && mediaStudio.file) {
      pubBtn.textContent = isVid ? 'Publicar video' : 'Publicar foto';
    }
  }

  function openMediaComposer(initialMode = 'photo') {
    if (!state.me) {
      openAuthDialog('register');
      return;
    }
    resetMediaStudioFile();
    const cap = $('#studio-caption');
    const loc = $('#studio-location');
    const allowC = $('#studio-allow-comments');
    if (cap) cap.value = '';
    if (loc) loc.value = state.me.city || '';
    if (allowC) allowC.checked = true;
    syncMediaStudioMode(initialMode);
    openDialog('dialog-media-composer');
  }

  async function bakePost1080x1200WithFilter(file, filterName, cropPos) {
    if (!file || file.type === 'image/gif') return { file, bakedFilter: false };
    try {
      const objUrl = URL.createObjectURL(file);
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = objUrl;
      });
      const W = 1080;
      const H = 1200;
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      URL.revokeObjectURL(objUrl);
      if (!iw || !ih) return { file, bakedFilter: false };

      const scale = Math.max(W / iw, H / ih);
      const drawW = iw * scale;
      const drawH = ih * scale;
      const dx = (W - drawW) / 2;
      let dy = (H - drawH) / 2;
      if (cropPos === 'top') dy = 0;
      else if (cropPos === 'bottom') dy = H - drawH;

      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, W, H);
      const cssFilter = STUDIO_FILTER_CSS[filterName] || 'none';
      const supportsFilter = typeof ctx.filter === 'string';
      if (supportsFilter && cssFilter !== 'none') {
        ctx.filter = cssFilter;
      }
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.filter = 'none';

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.91));
      if (!blob || blob.size === 0) return { file, bakedFilter: false };
      const base = String(file.name || 'post').replace(/\.[^.]+$/, '');
      return {
        file: new File([blob], `${base}-1080x1200.jpg`, { type: 'image/jpeg' }),
        bakedFilter: supportsFilter && cssFilter !== 'none',
      };
    } catch {
      return { file, bakedFilter: false };
    }
  }

  function bindMediaComposer() {
    const dlg = $('#dialog-media-composer');
    if (!dlg) return;

    const loadSelectedStudioFile = (file) => {
      if (!file) return;
      if (file.size > 50 * 1024 * 1024) {
        showToast('El archivo supera el límite máximo de 50 MB.');
        return;
      }
      const isVid = String(file.type || '').startsWith('video/') || /\.(mp4|webm|mov|m4v|3gp)$/i.test(file.name || '');
      if (isVid) {
        syncMediaStudioMode(mediaStudio.mode === 'video_horizontal' ? 'video_horizontal' : 'reel');
      } else {
        syncMediaStudioMode('photo');
      }
      if (mediaStudio.previewUrl) {
        try { URL.revokeObjectURL(mediaStudio.previewUrl); } catch { /* ok */ }
      }
      mediaStudio.file = file;
      mediaStudio.previewUrl = URL.createObjectURL(file);

      const empty = $('#ig-studio-empty');
      const img = $('#ig-studio-preview-img');
      const vid = $('#ig-studio-preview-video');
      const rechoose = $('#ig-studio-rechoose');
      const filtersWrap = $('#ig-studio-filters-wrap');
      const pubBtn = $('#btn-studio-publish');

      if (empty) empty.hidden = true;
      if (isVid) {
        if (img) { img.hidden = true; img.removeAttribute('src'); }
        if (vid) {
          vid.hidden = false;
          vid.src = mediaStudio.previewUrl;
          vid.className = getFilterCssClass(mediaStudio.filterName);
          vid.onloadedmetadata = () => {
            if (vid.videoWidth && vid.videoHeight) {
              syncMediaStudioMode(vid.videoWidth > vid.videoHeight ? 'video_horizontal' : 'reel');
            }
          };
          vid.play().catch(() => {});
        }
      } else {
        if (vid) {
          try { vid.pause(); } catch { /* ok */ }
          vid.hidden = true;
          vid.removeAttribute('src');
        }
        if (img) {
          img.hidden = false;
          img.src = mediaStudio.previewUrl;
          img.className = getFilterCssClass(mediaStudio.filterName);
          img.style.objectPosition = mediaStudio.cropPosition === 'top' ? 'center top' : mediaStudio.cropPosition === 'bottom' ? 'center bottom' : 'center center';
        }
      }
      if (rechoose) rechoose.hidden = false;
      if (filtersWrap) filtersWrap.hidden = false;
      if (pubBtn) {
        pubBtn.disabled = false;
        pubBtn.textContent = isVid ? 'Publicar video' : 'Publicar foto';
      }
    };

    $$('[data-studio-mode]').forEach((tab) => {
      tab.addEventListener('click', () => {
        window.Lati2Sound?.tap();
        const nextMode = tab.dataset.studioMode;
        if (nextMode !== mediaStudio.mode) {
          // If switching between vertical 9:16 and horizontal 1920x1080 with a video already loaded, keep the video!
          const keepVideo = mediaStudio.file && isStudioVideoMode(mediaStudio.mode) && isStudioVideoMode(nextMode);
          if (!keepVideo) resetMediaStudioFile();
          syncMediaStudioMode(nextMode);
        }
      });
    });

    $('#btn-studio-pick-gallery')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (isStudioVideoMode(mediaStudio.mode)) $('#studio-file-reel')?.click();
      else $('#studio-file-photo')?.click();
    });

    $('#btn-studio-pick-camera')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (isStudioVideoMode(mediaStudio.mode)) $('#studio-file-reel-cam')?.click();
      else $('#studio-file-photo-cam')?.click();
    });

    $('#btn-studio-change-file')?.addEventListener('click', () => {
      window.Lati2Sound?.tap();
      if (isStudioVideoMode(mediaStudio.mode)) $('#studio-file-reel')?.click();
      else $('#studio-file-photo')?.click();
    });

    ['#studio-file-photo', '#studio-file-photo-cam', '#studio-file-reel', '#studio-file-reel-cam'].forEach((sel) => {
      $(sel)?.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (f) loadSelectedStudioFile(f);
      });
    });

    $$('[data-studio-crop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.Lati2Sound?.tap();
        mediaStudio.cropPosition = btn.dataset.studioCrop || 'centre';
        $$('[data-studio-crop]').forEach((b) => b.classList.toggle('is-active', b === btn));
        const img = $('#ig-studio-preview-img');
        if (img) {
          img.style.objectPosition =
            mediaStudio.cropPosition === 'top'
              ? 'center top'
              : mediaStudio.cropPosition === 'bottom'
              ? 'center bottom'
              : 'center center';
        }
      });
    });

    $$('[data-studio-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.Lati2Sound?.tap();
        mediaStudio.filterName = btn.dataset.studioFilter || 'normal';
        $$('[data-studio-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
        const fxClass = getFilterCssClass(mediaStudio.filterName);
        const img = $('#ig-studio-preview-img');
        const vid = $('#ig-studio-preview-video');
        if (img && !img.hidden) img.className = fxClass;
        if (vid && !vid.hidden) vid.className = fxClass;
      });
    });

    $('#form-media-composer')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (mediaStudio.uploading || !mediaStudio.file) return;
      mediaStudio.uploading = true;
      const isVid = isStudioVideoMode(mediaStudio.mode);
      const isHoriz = mediaStudio.mode === 'video_horizontal';
      const pubBtn = $('#btn-studio-publish');
      const fb = $('#studio-feedback');
      if (pubBtn) {
        pubBtn.disabled = true;
        pubBtn.textContent = isVid ? 'Subiendo video...' : 'Publicando foto...';
      }
      if (fb) fb.textContent = '';

      try {
        let uploadFile = mediaStudio.file;
        let sendFilterName = mediaStudio.filterName;
        if (!isVid) {
          const baked = await bakePost1080x1200WithFilter(mediaStudio.file, mediaStudio.filterName, mediaStudio.cropPosition);
          uploadFile = baked.file;
          if (baked.bakedFilter) sendFilterName = 'normal';
        }

        const fd = new FormData();
        fd.append('photo', uploadFile, uploadFile.name || (isVid ? 'video.mp4' : 'foto.jpg'));
        fd.append('caption', ($('#studio-caption')?.value || '').trim());
        fd.append('location', ($('#studio-location')?.value || '').trim());
        fd.append('filterName', sendFilterName);
        fd.append('cropPosition', mediaStudio.cropPosition);
        fd.append('allowComments', $('#studio-allow-comments')?.checked ? '1' : '0');
        if (isVid) {
          fd.append('videoFormat', isHoriz ? 'horizontal' : 'vertical');
        }

        const res = await api('/api/profile/gallery', { method: 'POST', body: fd, timeoutMs: 90000 });
        state.me = res.user;
        try { localStorage.removeItem(BOOT_CACHE_KEY); } catch { /* ok */ }
        if (state.featured?.alias === state.me.alias) {
          state.featured.gallery = res.gallery;
          if (res.photoMeta) state.photoMeta = res.photoMeta;
          renderHeartProfile();
          fetchPhotoMetaForFeatured();
        }
        renderAuthChrome();
        window.Lati2Sound?.success();
        closeDialog('dialog-media-composer');
        showToast(isVid ? '🎬 ¡Video publicado en tu perfil!' : '🖼️ ¡Foto publicada en tu perfil!');
      } catch (err) {
        window.Lati2Sound?.error();
        if (fb) fb.textContent = err.message || 'No se pudo publicar el contenido.';
        if (pubBtn) {
          pubBtn.disabled = false;
          pubBtn.textContent = isVid ? 'Publicar video' : 'Publicar foto';
        }
      } finally {
        mediaStudio.uploading = false;
      }
    });

    dlg.addEventListener('close', () => {
      resetMediaStudioFile();
    });
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      if ('caches' in window) {
        caches
          .keys()
          .then((keys) =>
            Promise.all(keys.filter((k) => k !== 'lati2-v56-ios-dm-inflow').map((k) => caches.delete(k)))
          )
          .catch(() => {});
      }
      navigator.serviceWorker
        .register('/sw.js?v=56')
        .then((reg) => {
          reg.update().catch(() => {});
        })
        .catch(() => {});
    });
  }

  // Apply persisted theme immediately before paint!
  try {
    const savedTheme = localStorage.getItem('lati2_theme');
    if (savedTheme) applyTheme(savedTheme, { persistRemote: false });
  } catch { /* ok */ }

  initMascotSplashIntro();
  initPwaInstallButton();
  hydrateIcons(document);
  initModernWebProgressiveEnhancements();
  bindEvents();
  bindMediaComposer();
  bindV6Controls();
  bindV20FeedAndOptions();
  bindV25DmAndBioLinks();
  initNativeGestures();
  bootstrap()
    .then(() => {
      checkStripeReturn();
      // Defer long-lived SSE socket briefly so initial mobile images & assets get 100% bandwidth
      setTimeout(() => { initLiveRealtimeSync(); }, 1200);
    })
    .catch((err) => showToast(err.message));
})();
