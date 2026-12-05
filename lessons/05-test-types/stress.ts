// Lesson 05: STRESS test.
// Question: how does the system behave ABOVE normal load? Does it slow down
// gracefully, or fall over? Does it recover when the load drops?
//
//   k6 run lessons/05-test-types/stress.ts
//
// Shape: like a load test, but higher (often 1.5x to 5x normal) and in STEPS,
// so you can see at which step response times start to climb.
// Here each user logs in and searches: both cost CPU on the server (password
// hashing, search scoring). Compare the p95 per step in Grafana (lesson 12),
// or run it with --vus 20 --duration 30s and then --vus 100 and compare.
import http from 'k6/http';
import { check, sleep } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import { listProducts, login, search } from '../../lib/api.ts';
import { randomIntBetween, randomItem } from '../../lib/helpers.ts';

export const options: Options = {
  stages: [
    { duration: '10s', target: 20 },  // normal load
    { duration: '15s', target: 20 },
    { duration: '10s', target: 60 },  // 3x normal
    { duration: '15s', target: 60 },
    { duration: '10s', target: 120 }, // 6x normal
    { duration: '15s', target: 120 },
    { duration: '10s', target: 0 },   // recovery: does it get fast again?
  ],
  thresholds: {
    // looser goals than the load test: under stress we accept slower, not broken
    http_req_duration: ['p(95)<1500'],
    http_req_failed: ['rate<0.05'],
  },
};

export default function (): void {
  listProducts();
  search(randomItem(['book', 'mug', 'usb', 'lamp']));
  const token = login(`user${randomIntBetween(1, 100)}`);
  const me = http.get(`${BASE_URL}/api/me`, { headers: { Authorization: `Bearer ${token}` }, tags: { name: 'GET /api/me' } });
  check(me, { 'me: 200': (r) => r.status === 200 });
  sleep(0.5);
}
