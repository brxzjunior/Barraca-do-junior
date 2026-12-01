import ptBR from './pt-BR.js';
import en from './en.js';
import es from './es.js';

export const DEFAULT_LANGUAGE = 'pt-BR';
export const STORAGE_KEY = 'barraca_junior_lang';
export const SUGGESTION_DISMISSED_KEY = 'barraca_junior_lang_hint_dismissed';

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'pt-BR', shortLabel: 'PT', nativeName: 'Português (BR)' },
  { code: 'en', shortLabel: 'EN', nativeName: 'English' },
  { code: 'es', shortLabel: 'ES', nativeName: 'Español' },
]);

export const TRANSLATIONS = {
  'pt-BR': ptBR,
  en,
  es,
};

let currentLanguage = DEFAULT_LANGUAGE;

/**
 * Resolves a dot-separated translation key against a locale dictionary.
 */
function resolveKey(dictionary, key) {
  return key.split('.').reduce((acc, part) => {
    if (acc && Object.prototype.hasOwnProperty.call(acc, part)) {
      return acc[part];
    }
    return undefined;
  }, dictionary);
}

/**
 * Checks whether a language code is supported.
 */
export function isSupportedLanguage(lang) {
  return typeof lang === 'string' && Object.prototype.hasOwnProperty.call(TRANSLATIONS, lang);
}

/**
 * Returns a translated string for the active or specified language,
 * falling back cleanly to the default locale.
 */
export function t(key, lang = currentLanguage) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS[DEFAULT_LANGUAGE];
  const value = resolveKey(dict, key);
  if (typeof value === 'string') {
    return value;
  }
  const fallback = resolveKey(TRANSLATIONS[DEFAULT_LANGUAGE], key);
  return typeof fallback === 'string' ? fallback : key;
}

export function getCurrentLanguage() {
  return currentLanguage;
}

/**
 * Reads persisted language preference without failing in restricted storage environments.
 */
export function getStoredLanguage() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isSupportedLanguage(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function saveLanguage(lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage quota or private mode restrictions.
  }
}

/**
 * Detects if the visitor's browser prefers a supported non-default language
 * on their first visit, so a gentle suggestion banner can be offered.
 */
export function detectSuggestedLanguage() {
  if (getStoredLanguage()) {
    return null;
  }
  try {
    if (window.localStorage.getItem(SUGGESTION_DISMISSED_KEY) === '1') {
      return null;
    }
  } catch {
    // Continue safely.
  }

  const browserLangs = Array.isArray(navigator.languages) && navigator.languages.length
    ? navigator.languages
    : [navigator.language || ''];

  for (const raw of browserLangs) {
    const normalized = String(raw).toLowerCase();
    if (normalized.startsWith('pt')) {
      return null;
    }
    if (normalized.startsWith('en')) {
      return 'en';
    }
    if (normalized.startsWith('es')) {
      return 'es';
    }
  }
  return null;
}

export function dismissLanguageSuggestion() {
  try {
    window.localStorage.setItem(SUGGESTION_DISMISSED_KEY, '1');
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Updates all elements annotated with data-i18n or data-i18n-attr
 * and updates <html lang> without reloading the page.
 */
export function applyTranslations(lang) {
  const targetLang = isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;
  currentLanguage = targetLang;
  document.documentElement.lang = targetLang;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (!key) return;
    el.textContent = t(key, targetLang);
  });

  document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    const pairs = el.getAttribute('data-i18n-attr');
    if (!pairs) return;
    pairs.split(',').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) {
        el.setAttribute(attr, t(key, targetLang));
      }
    });
  });

  document.querySelectorAll('[data-lang-option]').forEach((btn) => {
    const optionLang = btn.getAttribute('data-lang-option');
    const isActive = optionLang === targetLang;
    btn.setAttribute('aria-pressed', String(isActive));
  });

  document.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: targetLang } }));
  return targetLang;
}

export function setLanguage(lang) {
  const normalized = isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;
  saveLanguage(normalized);
  dismissLanguageSuggestion();
  return applyTranslations(normalized);
}

/**
 * Initializes the multilingual system from localStorage or default pt-BR,
 * and binds click handlers for all language selector controls.
 */
export function initI18n() {
  const initialLang = getStoredLanguage() || DEFAULT_LANGUAGE;
  applyTranslations(initialLang);

  document.querySelectorAll('[data-lang-option]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = btn.getAttribute('data-lang-option');
      if (nextLang && nextLang !== currentLanguage) {
        setLanguage(nextLang);
      }
    });
  });

  return initialLang;
}
