(() => {
  let deferredPrompt = null;
  const btn = document.getElementById('btn-dl-install');
  const toastHost = document.getElementById('toast-host');

  function toast(msg) {
    if (!toastHost) return;
    const el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = msg;
    toastHost.append(el);
    setTimeout(() => el.remove(), 3400);
  }

  try {
    const saved = localStorage.getItem('lati2_theme');
    if (saved) document.documentElement.dataset.theme = saved;
  } catch { /* ok */ }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
  });

  btn?.addEventListener('click', async () => {
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        toast('Instalando Lati2 en tu teléfono...');
      }
      deferredPrompt = null;
    } else if (isIos) {
      toast('En iPhone: toca Compartir (↑) abajo y selecciona "Agregar a inicio".');
    } else {
      toast('En Android: toca el menú (⋮) del navegador y elige "Instalar app".');
    }
  });
})();
