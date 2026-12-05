// Lesson 05: SOAK test (also called endurance).
// Question: does the system stay healthy over a LONG time at normal load?
// It finds problems that only appear with time: memory leaks, full disks,
// growing tables, connection leaks, log files, expiring tokens.
//
//   k6 run -e SOAK_DURATION=30s lessons/05-test-types/soak.ts  (passes: too short to see it)
//   k6 run lessons/05-test-types/soak.ts                       (3 minutes: FAILS, that is the finding)
//   k6 run -e SOAK_DURATION=2h lessons/05-test-types/soak.ts   (a real soak)
//
// The demo shop has a planted problem: GET /api/orders scans EVERY order ever
// placed (a missing database index, 0.2 ms per row). Each checkout makes it a
// little slower for everyone. A short load test never notices; a soak test does.
// Watch "orders_list_duration" climb live in Grafana (lesson 12).
// Then "add the index" (restart the API with ORDER_SCAN_MS=0) and soak again.
import http from 'k6/http';
import { Trend } from 'k6/metrics';
import type { Options } from 'k6/options';
import { addToCart, checkout, login, myOrders } from '../../lib/api.ts';
import { randomIntBetween, thinkTime } from '../../lib/helpers.ts';
import { BASE_URL } from '../../lib/config.ts';

const SOAK_DURATION = __ENV.SOAK_DURATION || '3m';
const ordersListDuration = new Trend('orders_list_duration', true);

export const options: Options = {
  stages: [
    { duration: '10s', target: 20 },
    { duration: SOAK_DURATION, target: 20 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    // the goal that a soak test eventually breaks
    orders_list_duration: ['p(95)<250'],
  },
};

// start from an empty order table, so every run is comparable
export function setup(): void {
  http.post(`${BASE_URL}/api/admin/reset`);
}

export default function (): void {
  const token = login(`user${randomIntBetween(1, 100)}`);
  addToCart(token, randomIntBetween(1, 24));
  checkout(token);
  ordersListDuration.add(myOrders(token).timings.duration);
  thinkTime(0.5, 1.5);
}
