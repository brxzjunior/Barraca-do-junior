import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

async function readText(relPath) {
  return fs.readFile(path.join(ROOT, relPath), 'utf8');
}

async function exists(relPath) {
  try {
    await fs.access(path.join(ROOT, relPath));
    return true;
  } catch {
    return false;
  }
}

function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [key, val] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      keys.push(...flattenKeys(val, full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

function extractHtmlI18nKeys(html) {
  const keys = new Set();
  for (const match of html.matchAll(/data-i18n="([^"]+)"/g)) {
    keys.add(match[1]);
  }
  for (const match of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
    for (const pair of match[1].split(',')) {
      const parts = pair.split(':');
      if (parts[1]) keys.add(parts[1].trim());
    }
  }
  return [...keys];
}

async function runEvals() {
  const results = [];
  const check = async (name, fn) => {
    await fn();
    results.push(`PASS: ${name}`);
  };

  // 1. Required files
  const requiredFiles = [
    'README.md',
    'index.html',
    'catalogo.html',
    'manifest.json',
    'service-worker.js',
    'vercel.json',
    'assets/css/tokens.css',
    'assets/css/tailwind.css',
    'assets/css/main.css',
    'assets/js/config.js',
    'assets/js/main.js',
    'assets/js/catalog.js',
    'assets/js/pwa.js',
    'assets/js/animations.js',
    'assets/js/i18n/index.js',
    'assets/js/i18n/pt-BR.js',
    'assets/js/i18n/en.js',
    'assets/js/i18n/es.js',
    'assets/icons/favicon.svg',
    'assets/icons/icon-192.png',
    'assets/icons/icon-512.png',
    'assets/icons/icon-maskable-512.png',
    'assets/icons/apple-touch-icon.png',
    'assets/images/hero-pastel.webp',
    'assets/images/hero-pastel-800.webp',
    'assets/images/hero-pastel.jpg',
    'tests/harness.mjs',
    '.github/workflows/ci.yml',
  ];

  await check('Required project files exist', async () => {
    for (const file of requiredFiles) {
      assert.equal(await exists(file), true, `Missing required file: ${file}`);
    }
  });

  // 2. Multilingual structure & key completeness
  const locales = ['pt-BR', 'en', 'es'];
  const dicts = {};
  for (const locale of locales) {
    const mod = await import(pathToFileURL(path.join(ROOT, `assets/js/i18n/${locale}.js`)).href);
    dicts[locale] = mod.default;
  }

  await check('All supported locales have identical complete key sets', async () => {
    const baseKeys = flattenKeys(dicts['pt-BR']).sort();
    assert.ok(baseKeys.length > 20, 'Expected rich translation dictionary');

    for (const locale of locales) {
      const localeKeys = flattenKeys(dicts[locale]).sort();
      assert.deepEqual(localeKeys, baseKeys, `Translation keys mismatch in locale: ${locale}`);
      for (const k of localeKeys) {
        const val = k.split('.').reduce((acc, part) => acc[part], dicts[locale]);
        assert.equal(typeof val, 'string', `Expected string value for ${locale}.${k}`);
        assert.ok(val.trim().length > 0, `Empty translation value for ${locale}.${k}`);
      }
    }
  });

  const indexHtml = await readText('index.html');
  const catalogHtml = await readText('catalogo.html');

  await check('Every HTML data-i18n key exists in all locales', async () => {
    const usedKeys = new Set([
      ...extractHtmlI18nKeys(indexHtml),
      ...extractHtmlI18nKeys(catalogHtml),
    ]);
    const validKeys = new Set(flattenKeys(dicts['pt-BR']));
    for (const key of usedKeys) {
      assert.ok(validKeys.has(key), `HTML references undefined i18n key: ${key}`);
    }
  });

  // 3. Validate manifest.json & icons
  await check('manifest.json is valid and references existing icons', async () => {
    const manifest = JSON.parse(await readText('manifest.json'));
    assert.ok(manifest.name && manifest.name.includes('Barraca do Junior'));
    assert.ok(manifest.short_name);
    assert.equal(manifest.display, 'standalone');
    assert.ok(manifest.theme_color);
    assert.ok(manifest.background_color);
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
    for (const icon of manifest.icons) {
      const rel = icon.src.replace(/^\//, '');
      assert.equal(await exists(rel), true, `Manifest icon missing on disk: ${rel}`);
    }
  });

  // 4. Validate Vercel configuration
  await check('vercel.json configures cleanUrls and security headers', async () => {
    const vercel = JSON.parse(await readText('vercel.json'));
    assert.equal(vercel.cleanUrls, true);
    const headerRules = JSON.stringify(vercel.headers || []);
    assert.ok(headerRules.includes('X-Content-Type-Options'));
    assert.ok(headerRules.includes('X-Frame-Options'));
    assert.ok(headerRules.includes('Referrer-Policy'));
  });

  // 5. Validate CSS :root color tokens (60-30-10) & accessibility rules
  const tokensCss = await readText('assets/css/tokens.css');
  const mainCss = await readText('assets/css/main.css');

  await check('CSS :root tokens define 60-30-10 palette and fonts', async () => {
    assert.ok(tokensCss.includes(':root'));
    for (const varName of [
      '--color-bg-primary',
      '--color-bg-secondary',
      '--color-brand',
      '--color-accent',
      '--font-heading',
      '--font-body',
    ]) {
      assert.ok(tokensCss.includes(varName), `Missing CSS token: ${varName}`);
    }
  });

  await check('Accessibility & responsive CSS/HTML rules are respected', async () => {
    assert.ok(!/user-scalable\s*=\s*no/i.test(indexHtml), 'Viewport must not disable zoom');
    assert.ok(!/maximum-scale\s*=\s*1(\.0)?/i.test(indexHtml), 'Viewport must not lock zoom');
    assert.ok(indexHtml.includes('skip-link'), 'Missing skip-link in index.html');
    assert.ok(catalogHtml.includes('skip-link'), 'Missing skip-link in catalogo.html');
    assert.ok(mainCss.includes('prefers-reduced-motion'), 'Missing reduced-motion support');
    assert.ok(mainCss.includes('min-height: 44px'), 'Missing 44px minimum touch target rule');
    assert.ok(!/transition\s*:\s*all/i.test(mainCss), 'Avoid transition: all');
    assert.ok(indexHtml.includes('width="1280"') && indexHtml.includes('height="720"'), 'Hero image needs explicit dimensions');
  });

  // 6. Verify absence of fictitious commercial info (prices, phones, fake addresses)
  await check('No fictitious products, prices, phones, or contact info in Stage 1', async () => {
    const { BUSINESS_CONFIG } = await import(pathToFileURL(path.join(ROOT, 'assets/js/config.js')).href);
    const { CATALOG_ITEMS } = await import(pathToFileURL(path.join(ROOT, 'assets/js/catalog.js')).href);
    assert.equal(BUSINESS_CONFIG.brandName, 'Barraca do Junior');
    assert.equal(BUSINESS_CONFIG.contact, null, 'contact must remain null until real data is provided');
    assert.equal(BUSINESS_CONFIG.location, null, 'location must remain null until real data is provided');
    assert.equal(CATALOG_ITEMS.length, 0, 'CATALOG_ITEMS must remain empty in Stage 1');

    const textSources = [
      indexHtml,
      catalogHtml,
      JSON.stringify(dicts),
    ].join('\n');

    assert.ok(!/R\$\s*\d+/i.test(textSources), 'Found unexpected currency/price figure');
    assert.ok(!/wa\.me\/\d+/i.test(textSources), 'Found unexpected WhatsApp link');
    assert.ok(!/\(\d{2}\)\s*\d{4,5}-?\d{4}/.test(textSources), 'Found unexpected phone number');
    assert.ok(!/contato@|@gmail\.com|@hotmail\.com/i.test(textSources), 'Found unexpected email address');
  });

  await check('README.md describes the site without installation tutorials', async () => {
    const readme = await readText('README.md');
    assert.ok(readme.includes('Barraca do Junior'), 'README.md must describe Barraca do Junior');
    assert.ok(!/npm\s+(install|ci|i)\b|git\s+clone\b/i.test(readme), 'README.md must not contain installation commands');
  });

  for (const line of results) {
    console.log(line);
  }
  console.log(`\nAll ${results.length} Stage 1 evals passed.`);
}

runEvals().catch((err) => {
  console.error('EVAL FAILED:', err);
  process.exit(1);
});
