// Lesson 11: rate limits (HTTP 429) and how to handle them in a test.
//
//   k6 run lessons/11-bottlenecks/rate-limits.ts
//
// /api/inventory/:id allows 10 requests per second per client, then answers
// 429 Too Many Requests with a Retry-After header. Two questions to ask:
//   1. Is the limit itself what we are testing? Then 429s are EXPECTED results:
//      count them, and check the limit kicks in at the right number.
//   2. Is the limit in the way of testing something else? Then respect it
//      (back off using Retry-After), or ask for the limit to be raised for the
//      test client. Never just ignore 429s: they hide real capacity problems.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import { login } from '../../lib/api.ts';

const rateLimited = new Counter('rate_limited_responses');
const retries = new Counter('retries_after_429');

export const options: Options = {
  scenarios: {
    // one client asking 30 times per second: about 2 out of 3 requests get 429
    hammer: {
      executor: 'constant-arrival-rate',
      rate: 30,
      timeUnit: '1s',
      duration: '10s',
      preAllocatedVUs: 5,
      exec: 'hammer',
    },
    // a polite client that backs off and retries
    polite: {
      executor: 'constant-vus',
      vus: 1,
      duration: '10s',
      startTime: '12s',
      exec: 'polite',
    },
  },
  thresholds: {
    // the limiter works: the hammering client was limited
    'rate_limited_responses{scenario:hammer}': ['count>100'],
    // the polite client always gets its answer in the end
    'checks{scenario:polite}': ['rate==1'],
  },
};

export function setup(): { token: string } {
  return { token: login('user42') };  // limits are per client: the same token for all requests
}

export function hammer(data: { token: string }): void {
  const res = http.get(`${BASE_URL}/api/inventory/1`, {
    headers: { Authorization: `Bearer ${data.token}` },
    tags: { name: 'GET /api/inventory/:id' },
    responseCallback: http.expectedStatuses(200, 429),   // 429 is expected: not a failed request
  });
  if (res.status === 429) rateLimited.add(1);
}

let cachedToken = ''; // per VU (lesson 08)

export function polite(): void {
  // its own token (and so its own limit) via a fresh login in the first iteration
  const token = cachedToken || (cachedToken = login('user43'));
  let res = http.get(`${BASE_URL}/api/inventory/2`, {
    headers: { Authorization: `Bearer ${token}` },
    responseCallback: http.expectedStatuses(200, 429),
  });
  for (let attempt = 1; res.status === 429 && attempt <= 3; attempt++) {
    retries.add(1);
    sleep(Number(res.headers['Retry-After'] || 1));       // do what the server asks
    res = http.get(`${BASE_URL}/api/inventory/2`, { headers: { Authorization: `Bearer ${token}` } });
  }
  check(res, { 'eventually 200': (r) => r.status === 200 });
  sleep(0.05);
}
