import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createStaticServer } from '../scripts/serve.mjs';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

async function runHarness() {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const browser = await chromium.launch({ headless: true });

  try {
    for (const vp of VIEWPORTS) {
      console.log(`\nRunning E2E suite on ${vp.name} (${vp.width}x${vp.height})...`);
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
      });
      const page = await context.newPage();

      const consoleErrors = [];
      const pageErrors = [];
      const failedResponses = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });
      page.on('pageerror', (err) => {
        pageErrors.push(err.message);
      });
      page.on('response', (res) => {
        if (res.url().startsWith(baseUrl) && res.status() >= 400) {
          failedResponses.push(`${res.status()} ${res.url()}`);
        }
      });

      // 1. Load home page and verify default Portuguese state
      await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.locator('h1').waitFor({ state: 'visible' });

      const initialLang = await page.evaluate(() => document.documentElement.lang);
      assert.equal(initialLang, 'pt-BR', 'Default language on first visit must be pt-BR');

      // 2. Verify all visible images loaded properly
      const imageStats = await page.evaluate(() => {
        return [...document.querySelectorAll('img')].map((img) => ({
          src: img.currentSrc || img.getAttribute('src'),
          complete: img.complete,
          naturalWidth: img.naturalWidth,
        }));
      });
      for (const img of imageStats) {
        assert.ok(img.complete && img.naturalWidth > 0, `Image failed to load: ${img.src}`);
      }

      // 3. Verify zero horizontal overflow in pt-BR
      const overflowPt = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      assert.ok(
        overflowPt.scrollWidth <= overflowPt.innerWidth,
        `Horizontal overflow in pt-BR on ${vp.name}: ${overflowPt.scrollWidth} > ${overflowPt.innerWidth}`,
      );

      // 4. Verify touch targets >= 44x44px on mobile
      if (vp.name === 'mobile') {
        const smallTargets = await page.evaluate(() => {
          const els = [...document.querySelectorAll('header a, header button, nav a, .btn-primary, .btn-secondary')];
          return els
            .filter((el) => !el.hidden && el.offsetParent !== null)
            .map((el) => {
              const rect = el.getBoundingClientRect();
              return { text: el.textContent.trim(), width: rect.width, height: rect.height };
            })
            .filter((r) => r.width < 44 || r.height < 44);
        });
        assert.deepEqual(smallTargets, [], `Touch targets under 44x44px found: ${JSON.stringify(smallTargets)}`);
      }

      // 5. Verify secondary contact CTA remains hidden in Stage 1 (no fake contacts)
      const contactVisible = await page.locator('[data-contact-cta]').isVisible();
      assert.equal(contactVisible, false, 'Secondary contact CTA must stay hidden until real contact exists');

      // 6. Test multilingual switcher without page reload (pt-BR -> en -> es)
      await page.evaluate(() => {
        window.__noReloadMarker = 'alive';
      });

      await page.locator('header [data-lang-option="en"]').click();
      await page.waitForFunction(() => document.documentElement.lang === 'en');
      const h1En = await page.locator('h1').textContent();
      assert.ok(h1En.includes('pastéis'), `Expected English hero title, got: ${h1En}`);
      const markerAfterSwitch = await page.evaluate(() => window.__noReloadMarker);
      assert.equal(markerAfterSwitch, 'alive', 'Language switch must not reload the page');

      const overflowEn = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      assert.equal(overflowEn, true, `Horizontal overflow in en on ${vp.name}`);

      await page.locator('header [data-lang-option="es"]').click();
      await page.waitForFunction(() => document.documentElement.lang === 'es');
      const h1Es = await page.locator('h1').textContent();
      assert.ok(h1Es.includes('Pasteles'), `Expected Spanish hero title, got: ${h1Es}`);

      // 7. Verify localStorage persistence across page reload
      await page.reload({ waitUntil: 'domcontentloaded' });
      const langAfterReload = await page.evaluate(() => document.documentElement.lang);
      assert.equal(langAfterReload, 'es', 'Selected language must persist after page reload');
      const h1EsReloaded = await page.locator('h1').textContent();
      assert.ok(h1EsReloaded.includes('Pasteles'), 'Spanish translation must persist after reload');

      // 8. Verify navigation to catalogo.html preserves language and has zero overflow
      await page.locator('main a[href="/catalogo.html"]').first().click();
      await page.waitForURL('**/catalogo.html');
      await page.locator('h1').waitFor({ state: 'visible' });

      const catalogLang = await page.evaluate(() => document.documentElement.lang);
      assert.equal(catalogLang, 'es', 'Language must persist when navigating to catalogo.html');
      const catalogTitle = await page.locator('h1').textContent();
      assert.ok(catalogTitle.includes('Menú de Barraca do Junior'));

      const overflowCatalog = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      assert.equal(overflowCatalog, true, `Horizontal overflow on catalogo.html (${vp.name})`);

      // Navigate back to index.html via breadcrumb link
      await page.locator('a[data-i18n="nav.backHome"], main a[href="/index.html"]').first().click();
      await page.waitForURL('**/index.html');

      // 9. Verify PWA manifest & Service Worker registration
      const manifestCheck = await page.evaluate(async () => {
        const link = document.querySelector('link[rel="manifest"]');
        if (!link) return { ok: false, reason: 'No manifest link' };
        const res = await fetch(link.getAttribute('href'));
        const json = await res.json();
        return { ok: res.ok && Boolean(json.name) && Boolean(json.short_name), name: json.name };
      });
      assert.equal(manifestCheck.ok, true, `Manifest check failed: ${JSON.stringify(manifestCheck)}`);

      const swRegistered = await page.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return false;
        const reg = await navigator.serviceWorker.ready;
        return Boolean(reg && reg.active);
      });
      assert.equal(swRegistered, true, 'Service Worker must register and activate');

      // 10. Scroll and verify header glassmorphism + progress bar update
      await page.evaluate(() => window.scrollTo(0, 300));
      await page.waitForTimeout(150);
      const headerScrolled = await page.locator('[data-site-header]').evaluate((el) =>
        el.classList.contains('is-scrolled'),
      );
      assert.equal(headerScrolled, true, 'Sticky header must apply .is-scrolled glassmorphism class');

      assert.deepEqual(consoleErrors, [], `Console errors on ${vp.name}: ${consoleErrors.join(' | ')}`);
      assert.deepEqual(pageErrors, [], `Uncaught page errors on ${vp.name}: ${pageErrors.join(' | ')}`);
      assert.deepEqual(failedResponses, [], `Failed HTTP requests on ${vp.name}: ${failedResponses.join(' | ')}`);

      await context.close();
      console.log(`PASS: ${vp.name} (${vp.width}x${vp.height})`);
    }

    console.log('\nAll Playwright E2E harness checks passed!');
  } finally {
    await browser.close();
    server.close();
  }
}

runHarness().catch((err) => {
  console.error('HARNESS FAILED:', err);
  process.exit(1);
});
