// Lesson 11: find the bottleneck. Which endpoint breaks first, and why?
//
//   k6 run lessons/11-bottlenecks/find-the-bottleneck.ts
//
// Load grows from 5 to 60 VUs. Every request has a `name` tag, so the summary
// (and Grafana) shows p95 PER ENDPOINT. Read the thresholds block at the end:
//
//   GET /api/products         stays fast: in-memory, async          -> scales
//   GET /api/reports/sales    climbs with load: only 2 "DB connections",
//                              the rest wait in a queue             -> pool too small
//   POST /api/login           ~15 ms of CPU per call: fine at THIS load. In the
//                              stress test (lesson 05) it climbs first, and drags
//                              the fast endpoints with it            -> CPU bound
//
// Notice the closed-model effect (lesson 06): VUs stuck waiting for reports send
// fewer logins, so one bottleneck can HIDE another. Fix one, then test again.
//
// How to read it like a performance engineer:
//   1. Response time flat while throughput grows   = healthy
//   2. Throughput stops growing, response time climbs = saturated (a queue formed)
//   3. Errors appear                                 = past the breaking point
// Then confirm on the SERVER side (lesson 12's Grafana shows the API's own
// metrics: shop_report_queue_length). Client numbers say WHERE, server metrics say WHY.
import http from 'k6/http';
import { check, sleep } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL, SHOW_FAILURE } from '../../lib/config.ts';
import { randomIntBetween } from '../../lib/helpers.ts';

export const options: Options = {
  stages: [
    { duration: '10s', target: 5 },
    { duration: '10s', target: 20 },
    { duration: '10s', target: 40 },
    { duration: '10s', target: 60 },
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    'http_req_duration{name:GET /api/products}': ['p(95)<100'],
    // the expected bottlenecks have relaxed goals so the class run passes;
    // SHOW_FAILURE=1 applies the same strict goal to every endpoint
    'http_req_duration{name:GET /api/reports/sales}': [SHOW_FAILURE ? 'p(95)<100' : 'p(95)<5000'],
    'http_req_duration{name:POST /api/login}': [SHOW_FAILURE ? 'p(95)<10' : 'p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function (): void {
  const list = http.get(`${BASE_URL}/api/products`, { tags: { name: 'GET /api/products' } });
  check(list, { 'products 200': (r) => r.status === 200 });

  const report = http.get(`${BASE_URL}/api/reports/sales`, { tags: { name: 'GET /api/reports/sales' } });
  check(report, { 'report 200': (r) => r.status === 200 });

  const login = http.post(`${BASE_URL}/api/login`,
    JSON.stringify({ username: `user${randomIntBetween(1, 100)}`, password: 'secret123' }),
    { headers: { 'Content-Type': 'application/json' }, tags: { name: 'POST /api/login' } });
  check(login, { 'login 200': (r) => r.status === 200 });

  sleep(1);
}
