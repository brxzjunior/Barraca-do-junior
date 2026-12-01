import { BUSINESS_CONFIG } from './config.js';
import { DEFAULT_LANGUAGE, getCurrentLanguage, t } from './i18n/index.js';

/**
 * Product catalog store.
 * Intentionally empty in Stage 1 so no fictitious items or prices are displayed.
 * Stage 2 schema per item:
 * {
 *   id: string,
 *   category: string,
 *   price: number,
 *   image: string,
 *   available: boolean,
 *   translations: {
 *     'pt-BR': { name, description, ingredients, commercialInfo },
 *     en: { name, description, ingredients, commercialInfo },
 *     es: { name, description, ingredients, commercialInfo },
 *   }
 * }
 */
export const CATALOG_ITEMS = [];

/**
 * Formats currency cleanly using Intl.NumberFormat for the active locale.
 */
export function formatProductPrice(amount, lang = getCurrentLanguage()) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return '';
  }
  return new Intl.NumberFormat(lang, {
    style: 'currency',
    currency: BUSINESS_CONFIG.currency,
  }).format(amount);
}

/**
 * Extracts locale-specific product text fields with safe fallback to pt-BR.
 */
export function getLocalizedProductFields(product, lang = getCurrentLanguage()) {
  const translations = product?.translations || {};
  const localized = translations[lang] || translations[DEFAULT_LANGUAGE] || {};
  return {
    name: localized.name || '',
    description: localized.description || '',
    ingredients: Array.isArray(localized.ingredients) ? localized.ingredients.join(', ') : (localized.ingredients || ''),
    commercialInfo: localized.commercialInfo || '',
  };
}

/**
 * Clones the declarative <template id="product-card-template"> and populates
 * its semantic slots with localized product attributes.
 */
export function buildProductCard(product, template, lang = getCurrentLanguage()) {
  const fragment = template.content.cloneNode(true);
  const fields = getLocalizedProductFields(product, lang);

  const img = fragment.querySelector('[data-product-image]');
  const nameEl = fragment.querySelector('[data-product-name]');
  const priceEl = fragment.querySelector('[data-product-price]');
  const descEl = fragment.querySelector('[data-product-description]');
  const ingEl = fragment.querySelector('[data-product-ingredients]');
  const infoEl = fragment.querySelector('[data-product-commercial-info]');

  if (img && product.image) {
    img.src = product.image;
    img.alt = fields.name;
  }
  if (nameEl) nameEl.textContent = fields.name;
  if (priceEl) priceEl.textContent = formatProductPrice(product.price, lang);
  if (descEl) descEl.textContent = fields.description;
  if (ingEl) {
    ingEl.textContent = fields.ingredients
      ? `${t('catalog.ingredientsLabel', lang)}: ${fields.ingredients}`
      : '';
    ingEl.hidden = !fields.ingredients;
  }
  if (infoEl) {
    infoEl.textContent = fields.commercialInfo;
    infoEl.hidden = !fields.commercialInfo;
  }

  return fragment;
}

/**
 * Renders either the active product grid or the structured Stage 1 empty state.
 */
export function renderCatalog(containerSelector = '#catalog-mount') {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  const emptyState = document.querySelector('#catalog-empty-state');
  const template = document.querySelector('#product-card-template');
  const lang = getCurrentLanguage();

  container.innerHTML = '';

  if (!CATALOG_ITEMS.length || !template) {
    container.hidden = true;
    if (emptyState) emptyState.hidden = false;
    return;
  }

  if (emptyState) emptyState.hidden = true;
  container.hidden = false;

  const docFrag = document.createDocumentFragment();
  CATALOG_ITEMS.forEach((product) => {
    docFrag.appendChild(buildProductCard(product, template, lang));
  });
  container.appendChild(docFrag);
}

export function initCatalog() {
  renderCatalog();
  document.addEventListener('languagechange', () => {
    renderCatalog();
  });
}
