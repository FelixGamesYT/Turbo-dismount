export const NativeBridge = {
  isAndroidApp() {
    return typeof window.FelixNative !== 'undefined' && !!window.FelixNative.isAndroidApp?.();
  },
  enterImmersive() {
    try {
      if (this.isAndroidApp()) window.FelixNative.enterImmersive();
    } catch {}
  },
  setOrientation(mode) {
    try {
      if (this.isAndroidApp()) {
        window.FelixNative.setOrientation(mode);
      } else if (screen.orientation && screen.orientation.lock) {
        if (mode === 'landscape') {
          screen.orientation.lock('landscape').catch(() => {});
        } else if (mode === 'auto' && screen.orientation.unlock) {
          screen.orientation.unlock();
        }
      }
    } catch {}
  },
  vibrate(ms = 35) {
    try {
      if (this.isAndroidApp()) {
        window.FelixNative.vibrate(ms);
      } else if (navigator.vibrate) {
        navigator.vibrate(ms);
      }
    } catch {}
  },
  canExitApp() {
    return this.isAndroidApp();
  },
  exitApp() {
    try {
      if (this.isAndroidApp()) window.FelixNative.exitApp();
    } catch {}
  },
};

export function isFullscreenSupported() {
  if (NativeBridge.isAndroidApp()) return true;
  const el = document.documentElement;
  return !!(
    el.requestFullscreen ||
    el.webkitRequestFullscreen ||
    el.mozRequestFullScreen ||
    el.msRequestFullscreen
  );
}

export function isCurrentlyFullscreen() {
  if (NativeBridge.isAndroidApp()) return true;
  return !!(
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement
  );
}

export async function requestAppFullscreen() {
  if (NativeBridge.isAndroidApp()) {
    NativeBridge.enterImmersive();
    return { ok: true, native: true };
  }
  const el = document.documentElement;
  const fn =
    el.requestFullscreen ||
    el.webkitRequestFullscreen ||
    el.mozRequestFullScreen ||
    el.msRequestFullscreen;

  if (!fn) {
    return {
      ok: false,
      reason: 'unsupported',
      message: 'Seu navegador bloqueia a API Fullscreen; o layout responsivo continua adaptado.',
    };
  }
  try {
    await fn.call(el, { navigationUI: 'hide' });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: 'denied',
      message:
        'Não foi possível ativar tela cheia automática neste navegador. Toque no botão Tela Cheia novamente ou use o app Android.',
    };
  }
}

export async function exitAppFullscreen() {
  if (NativeBridge.isAndroidApp()) {
    return { ok: true, native: true };
  }
  const fn =
    document.exitFullscreen ||
    document.webkitExitFullscreen ||
    document.mozCancelFullScreen ||
    document.msExitFullscreen;
  if (fn && isCurrentlyFullscreen()) {
    try {
      await fn.call(document);
    } catch {}
  }
  return { ok: true };
}

export async function toggleAppFullscreen() {
  if (NativeBridge.isAndroidApp()) {
    NativeBridge.enterImmersive();
    return { ok: true, active: true, native: true };
  }
  if (isCurrentlyFullscreen()) {
    await exitAppFullscreen();
    return { ok: true, active: false };
  }
  const res = await requestAppFullscreen();
  return { ...res, active: !!res.ok };
}

export function showToast(message, duration = 3000) {
  let container = document.getElementById('felix-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'felix-toast-container';
    Object.assign(container.style, {
      position: 'fixed',
      bottom: 'calc(18px + env(safe-area-inset-bottom, 0px))',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: '99999',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      pointerEvents: 'none',
      maxWidth: '90vw',
    });
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  Object.assign(toast.style, {
    background: 'rgba(10, 16, 28, 0.94)',
    color: '#F1F5F9',
    border: '1px solid rgba(0, 229, 255, 0.35)',
    borderRadius: '10px',
    padding: '10px 16px',
    fontSize: '13px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
    textAlign: 'center',
    transition: 'opacity 0.25s ease',
  });
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 260);
  }, duration);
}

export function bindViewportResize(onResize) {
  const update = () => {
    const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
    document.documentElement.style.setProperty('--app-vw', `${vw}px`);
    document.documentElement.style.setProperty('--app-vh', `${vh}px`);
    if (onResize) onResize(vw, vh);
  };
  update();
  window.addEventListener('resize', update);
  window.addEventListener('orientationchange', () => setTimeout(update, 80));
  window.visualViewport?.addEventListener('resize', update);
  return () => window.removeEventListener('resize', update);
}

export function isTouchDevice() {
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches
  );
}
