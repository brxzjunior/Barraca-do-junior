import { BUSINESS_CONFIG } from './config.js';
import {
  detectSuggestedLanguage,
  dismissLanguageSuggestion,
  initI18n,
  setLanguage,
  t,
} from './i18n/index.js';
import { initCatalog } from './catalog.js';
import { initAnimations } from './animations.js';
import { initPWA } from './pwa.js';

/**
 * Renders the optional secondary contact CTA and contact/location slots
 * ONLY when real commercial data has been supplied in BUSINESS_CONFIG.
 */
function syncConfiguredContactSlots() {
  const contactCta = document.querySelector('[data-contact-cta]');
  if (contactCta) {
    if (BUSINESS_CONFIG.contact && BUSINESS_CONFIG.contact.href) {
      contactCta.href = BUSINESS_CONFIG.contact.href;
      contactCta.hidden = false;
    } else {
      contactCta.hidden = true;
    }
  }
}

/**
 * Offers a non-blocking language switch banner on first visit when the browser
 * indicates English or Spanish, while preserving Portuguese as the initial default.
 */
function initLanguageSuggestionBanner() {
  const banner = document.querySelector('#lang-suggestion-banner');
  if (!banner) return;

  const suggested = detectSuggestedLanguage();
  if (!suggested) {
    banner.hidden = true;
    return;
  }

  const promptEl = banner.querySelector('[data-lang-hint-text]');
  const acceptBtn = banner.querySelector('[data-lang-hint-accept]');
  const dismissBtn = banner.querySelector('[data-lang-hint-dismiss]');

  const isEs = suggested === 'es';
  if (promptEl) {
    promptEl.textContent = t(isEs ? 'langBanner.promptEs' : 'langBanner.promptEn', suggested);
  }
  if (acceptBtn) {
    acceptBtn.textContent = t(isEs ? 'langBanner.actionEs' : 'langBanner.actionEn', suggested);
    acceptBtn.addEventListener('click', () => {
      setLanguage(suggested);
      banner.hidden = true;
    });
  }
  if (dismissBtn) {
    dismissBtn.textContent = t('langBanner.dismiss', 'pt-BR');
    dismissBtn.addEventListener('click', () => {
      dismissLanguageSuggestion();
      banner.hidden = true;
    });
  }

  banner.hidden = false;
}

function bootstrap() {
  initI18n();
  syncConfiguredContactSlots();
  initLanguageSuggestionBanner();
  initCatalog();
  initAnimations();
  initPWA();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
