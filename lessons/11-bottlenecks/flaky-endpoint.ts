// Lesson 11: errors under load. A flaky endpoint and an error budget.
//
//   k6 run lessons/11-bottlenecks/flaky-endpoint.ts
//
// POST /api/orders fails about 2% of the time ("payment provider timeout").
// Questions a performance tester answers:
//   - What is the error RATE, and does it grow with load? (2% at 5 VUs and 15%
//     at 50 VUs means the load causes it; 2% everywhere means it does not)
//   - Which status codes? 500 (our bug), 502/503/504 (a proxy or dependency gave
//     up), 429 (limit), 0 (no response at all: timeout or connection refused)
//   - Is it within the error budget (the SLO allows, say, 5%)?
import http from 'k6/http';
import { check } from 'k6';
import { Rate } from 'k6/metrics';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import { addToCart, authHeaders, login } from '../../lib/api.ts';
import { randomIntBetween } from '../../lib/helpers.ts';

const checkoutErrors = new Rate('checkout_errors');

export const options: Options = {
  stages: [
    { duration: '10s', target: 5 },
    { duration: '10s', target: 30 },
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    checkout_errors: ['rate<0.05'],                            // the error budget
    // http_req_failed split by status shows WHICH errors happened
    'http_req_failed{name:POST /api/orders}': ['rate<0.05'],
    'http_reqs{status:500}': [],
    'http_reqs{status:201}': [],
  },
};

let token = '';

export default function (): void {
  if (!token) token = login(`user${randomIntBetween(1, 100)}`);
  addToCart(token, randomIntBetween(1, 24));
  const res = http.post(`${BASE_URL}/api/orders`, null, {
    headers: authHeaders(token),
    tags: { name: 'POST /api/orders' },
    timeout: '5s',                                             // default is 60 s: too long for a user
  });
  checkoutErrors.add(res.status !== 201);
  check(res, { 'checkout 201': (r) => r.status === 201 });
  if (res.status >= 500 || res.status === 0) {
    // log a sample of failures with enough detail to reproduce them
    if (Math.random() < 0.2) console.warn(`checkout failed: status=${res.status} error=${res.error} body=${res.body}`);
  }
}
