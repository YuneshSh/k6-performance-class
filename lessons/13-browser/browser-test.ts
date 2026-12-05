// Lesson 13: the browser module. Front-end performance with a real Chromium.
//
//   k6 run lessons/13-browser/browser-test.ts
//   K6_BROWSER_HEADLESS=false k6 run lessons/13-browser/browser-test.ts   (watch it)
//
// Needs Chrome or Chromium installed (k6 finds it; or set K6_BROWSER_EXECUTABLE_PATH).
// Chrome crashes at start on Linux CI ("signal: aborted")? Set K6_BROWSER_ARGS=no-sandbox.
// No Chrome? Use the image with a browser:
//   docker run --rm -i --network host grafana/k6:2.4.0-with-browser run - < lessons/13-browser/browser-test.ts
//
// API tests measure the server. Browser tests measure what the USER sees:
// Core Web Vitals (LCP, CLS, INP), time to first byte, and how long the page
// takes to show the products. The API looks similar to Playwright, but async.
//
// Browsers are heavy (each VU is a whole Chromium): run FEW browser VUs and
// put the real load on the API with HTTP scenarios (see hybrid.ts).
import { browser } from 'k6/browser';
import { check } from 'k6';
import { Trend } from 'k6/metrics';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';

const productsVisible = new Trend('products_visible', true);

export const options: Options = {
  scenarios: {
    ui: {
      executor: 'shared-iterations',
      vus: 1,
      iterations: 3,
      options: { browser: { type: 'chromium' } },   // this is what makes it a browser test
    },
  },
  thresholds: {
    // Google's "good" limits for Core Web Vitals
    browser_web_vital_lcp: ['p(75)<2500'],   // Largest Contentful Paint: main content shown
    browser_web_vital_cls: ['p(75)<0.1'],    // Cumulative Layout Shift: the page does not jump
    browser_web_vital_fcp: ['p(75)<1800'],   // First Contentful Paint
    products_visible: ['p(95)<2000'],
    checks: ['rate==1'],
  },
};

export default async function (): Promise<void> {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    const started = Date.now();
    await page.goto(`${BASE_URL}/`);
    await page.locator('#products li').first().waitFor();   // products are loaded by JavaScript
    productsVisible.add(Date.now() - started);

    // log in like a user
    await page.locator('#username').fill('user7');
    await page.locator('#password').fill('secret123');
    await page.locator('#login-button').click();
    await page.locator('#who').filter({ hasText: 'Hi, user7' }).waitFor();

    // add a product and check out. The list re-renders after login, so wait for
    // an ENABLED button (a locator for the old, disabled one would go stale)
    await page.locator('.add-to-cart:not([disabled])').first().click();
    await page.locator('#checkout:not([disabled])').waitFor();
    await page.locator('#checkout').click();
    const status = page.locator('#order-status');
    await status.filter({ hasText: /Order \d+ confirmed|Order failed/ }).waitFor();

    const text = (await status.textContent()) ?? '';
    check(text, { 'order placed (or the known 2% payment failure)': (t) => /confirmed|payment provider/.test(t) });
    await page.screenshot({ path: 'reports/browser-checkout.png' });
  } catch (err) {
    // a failed step must show up in the results, not only in the log
    check(null, { 'journey completed without errors': () => false });
    console.error(`browser journey failed: ${err}`);
    await page.screenshot({ path: `reports/browser-error-${Date.now()}.png` });
  } finally {
    await page.close();
    await context.close();
  }
}
