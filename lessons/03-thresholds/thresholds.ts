// Lesson 03: thresholds turn a load test into a PASS or FAIL.
//
//   k6 run lessons/03-thresholds/thresholds.ts
//   echo $?            # 0 = all thresholds passed, 99 = a threshold failed
//
//   SHOW_FAILURE=1 k6 run lessons/03-thresholds/thresholds.ts    (an impossible goal, to see a failure)
//
// Checks say "this one response was right". Thresholds say "the whole test met
// our goals" (an SLO): p95 under 200 ms, under 1 percent errors, and so on.
// When a threshold fails, k6 exits with code 99, so CI fails the build (lesson 15).
import http from 'k6/http';
import { check, sleep } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL, SHOW_FAILURE } from '../../lib/config.ts';

export const options: Options = {
  vus: 5,
  duration: '15s',
  thresholds: {
    // 95 percent of requests faster than 200 ms, 99 percent faster than 400 ms
    http_req_duration: ['p(95)<200', 'p(99)<400'],

    // fewer than 1 percent of requests failed (status >= 400 or a network error)
    http_req_failed: ['rate<0.01'],

    // more than 99 percent of checks passed
    checks: ['rate>0.99'],

    // a threshold on ONE endpoint only, using a tag (lesson 09)
    'http_req_duration{name:GET /api/products/:id}': ['p(95)<100'],

    // stop the test early if things go really wrong: no point running 30 more minutes
    'http_req_duration{name:GET /api/products}': [
      { threshold: 'p(99)<1000', abortOnFail: true, delayAbortEval: '5s' },
    ],

    // the throughput we expect: at least 4 requests per second
    http_reqs: ['rate>4'],

    // SHOW_FAILURE=1 adds a goal no system can meet, to show a failing threshold
    ...(SHOW_FAILURE ? { 'http_req_duration{name:GET /api/slow}': ['p(95)<100'] } : {}),
  },
};

export default function (): void {
  const list = http.get(`${BASE_URL}/api/products`, { tags: { name: 'GET /api/products' } });
  check(list, { 'list: 200': (r) => r.status === 200 });

  const id = Math.floor(Math.random() * 24) + 1;
  const one = http.get(`${BASE_URL}/api/products/${id}`, { tags: { name: 'GET /api/products/:id' } });
  check(one, { 'product: 200': (r) => r.status === 200 });

  if (SHOW_FAILURE) http.get(`${BASE_URL}/api/slow?ms=300`, { tags: { name: 'GET /api/slow' } });

  sleep(0.5);
}
