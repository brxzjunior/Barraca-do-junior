let deferredInstallPrompt = null;

function isIosDevice() {
  const ua = window.navigator.userAgent || '';
  return /iphone|ipad|ipod/i.test(ua) && !window.navigator.standalone;
}

function isStandaloneMode() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

/**
 * Registers the static asset & app-shell Service Worker cleanly.
 */
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register('/service-worker.js', { scope: '/' });
  } catch {
    return null;
  }
}

function toggleInstallButtons(visible) {
  document.querySelectorAll('[data-pwa-install]').forEach((btn) => {
    btn.hidden = !visible;
  });
}

function openIosModal(modal) {
  if (!modal) return;
  modal.hidden = false;
  const closeBtn = modal.querySelector('[data-ios-modal-close]');
  if (closeBtn) closeBtn.focus();
}

function closeIosModal(modal, triggerBtn) {
  if (!modal) return;
  modal.hidden = true;
  if (triggerBtn) triggerBtn.focus();
}

/**
 * Wires discrete Android/Chrome beforeinstallprompt & iOS Safari A2HS instructions.
 */
export function initPWA() {
  registerServiceWorker();

  if (isStandaloneMode()) {
    toggleInstallButtons(false);
    return;
  }

  const iosModal = document.querySelector('#ios-install-modal');
  let lastTrigger = null;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    toggleInstallButtons(true);
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    toggleInstallButtons(false);
  });

  if (isIosDevice()) {
    toggleInstallButtons(true);
  }

  document.querySelectorAll('[data-pwa-install]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      lastTrigger = btn;
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          deferredInstallPrompt = null;
          toggleInstallButtons(false);
        }
        return;
      }
      if (isIosDevice() && iosModal) {
        openIosModal(iosModal);
      }
    });
  });

  if (iosModal) {
    iosModal.querySelectorAll('[data-ios-modal-close]').forEach((el) => {
      el.addEventListener('click', () => closeIosModal(iosModal, lastTrigger));
    });

    iosModal.addEventListener('click', (event) => {
      if (event.target === iosModal) {
        closeIosModal(iosModal, lastTrigger);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !iosModal.hidden) {
        closeIosModal(iosModal, lastTrigger);
      }
    });
  }
}
