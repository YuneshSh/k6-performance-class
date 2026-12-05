// Lesson 13: a HYBRID test. Load on the API with cheap HTTP VUs, and a couple
// of browser VUs measuring what a real user experiences DURING that load.
//
//   k6 run lessons/13-browser/hybrid.ts
//
// Compare browser_web_vital_lcp and products_visible here with browser-test.ts
// (no load): the difference is what your users feel at peak traffic.
import { browser } from 'k6/browser';
import { Trend } from 'k6/metrics';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import { browse } from '../../lib/journeys.ts';

const productsVisible = new Trend('products_visible', true);

export const options: Options = {
  scenarios: {
    apiLoad: {
      executor: 'constant-vus',
      vus: 30,
      duration: '30s',
      exec: 'apiUser',
    },
    realUser: {
      executor: 'constant-vus',
      vus: 1,
      duration: '30s',
      startTime: '5s',              // let the API load build up first
      exec: 'browserUser',
      options: { browser: { type: 'chromium' } },
    },
  },
  thresholds: {
    'http_req_duration{scenario:apiLoad}': ['p(95)<500'],
    browser_web_vital_lcp: ['p(75)<2500'],
    products_visible: ['p(95)<3000'],
  },
};

export function apiUser(): void {
  browse();
}

export async function browserUser(): Promise<void> {
  const page = await browser.newPage();
  try {
    const started = Date.now();
    await page.goto(`${BASE_URL}/`);
    await page.locator('#products li').first().waitFor();
    productsVisible.add(Date.now() - started);
    await page.locator('#search').fill('book');
    await page.locator('#products li').first().waitFor();
  } finally {
    await page.close();
  }
}
