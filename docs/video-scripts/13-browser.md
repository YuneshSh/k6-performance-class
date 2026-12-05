# Browser module: front-end performance: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/13-browser/browser-test.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **The k6 browser module** | API tests measure the server. Users see a page. The browser module measures that. |
| 0:12 | browser-test.ts: options with browser type chromium | One option turns a scenario into a real Chromium browser. |
| 0:24 | Async code: page.goto, locator.fill, click | The API feels like Playwright, but it is async and built for performance. |
| 0:36 | Core Web Vitals card: LCP, INP, CLS | k6 reports Core Web Vitals: largest contentful paint, interaction to next paint, layout shift. |
| 0:48 | Thresholds on browser_web_vital_lcp | And they get thresholds, like any other metric. |
| 1:00 | hybrid.ts: 30 API VUs + 1 browser VU | Browsers are heavy. Put the load on the API with HTTP users, and add one browser to measure the experience. |
| 1:12 | Terminal: LCP alone vs under load | Compare the page alone and at peak traffic: that is what your users feel. |
| 1:24 | Closing card | HTTP for the load, browsers for the experience. Hybrid tests for both. |

## Interview soundbite

> A hybrid test puts load on the API with HTTP VUs while a few browser VUs measure Web Vitals.
