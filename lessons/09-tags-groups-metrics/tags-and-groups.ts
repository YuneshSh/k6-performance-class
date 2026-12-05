// Lesson 09: tags and groups, so you can tell WHICH request was slow.
//
//   k6 run lessons/09-tags-groups-metrics/tags-and-groups.ts
//   k6 run --summary-mode=full lessons/09-tags-groups-metrics/tags-and-groups.ts   (a block per group)
//
// Every metric sample carries tags. k6 adds some itself (method, status, url,
// name, group, scenario, expected_response); you add your own.
// Thresholds and dashboards filter on them: 'http_req_duration{name:...}'.
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import { randomIntBetween } from '../../lib/helpers.ts';

export const options: Options = {
  vus: 5,
  duration: '15s',
  // tags added to EVERY sample in this test (good for comparing runs in Grafana)
  tags: { testid: `tags-demo-${Date.now()}`, team: 'checkout' },
  thresholds: {
    // per URL "name": product pages must be fast, search may be slower
    'http_req_duration{name:GET /api/products/:id}': ['p(95)<100'],
    'http_req_duration{name:GET /api/search}': ['p(95)<300'],
    // per group: the whole "view product" step (group_duration is created by group())
    'group_duration{group:::view product}': ['p(95)<500'],
    // per custom tag
    'http_req_duration{kind:static}': ['p(95)<50'],
  },
};

export default function (): void {
  group('home page', () => {
    http.get(`${BASE_URL}/`, { tags: { kind: 'static' } });
    http.get(`${BASE_URL}/api/products`);
  });

  group('view product', () => {
    const id = randomIntBetween(1, 24);
    // URL GROUPING: without `name`, every id is a different URL in the results
    // (24 lines, 24 time series in Grafana). The name tag groups them.
    const res = http.get(`${BASE_URL}/api/products/${id}`, { tags: { name: 'GET /api/products/:id' } });
    check(res, { 'product 200': (r) => r.status === 200 });

    // the same with a tagged template literal: k6 sets name to "${}" for you
    http.get(http.url`${BASE_URL}/api/inventory/${id}`, {
      responseCallback: http.expectedStatuses(200, 429), // 429 is fine here (lesson 11)
    });
  });

  group('search', () => {
    http.get(`${BASE_URL}/api/search?q=lamp`, { tags: { name: 'GET /api/search' } });
  });

  sleep(1);
}
