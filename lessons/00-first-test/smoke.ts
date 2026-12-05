// Lesson 00: your first k6 test, a "smoke test".
//
// A smoke test runs the script with very little load (here 1 virtual user, a few
// iterations) to prove two things before you add real load:
//   1. the script works, and
//   2. the system works under minimal load.
//
// Run it (start the demo API first: `npm run api` or `docker compose up -d api`):
//   k6 run lessons/00-first-test/smoke.ts
import http from 'k6/http';
import { check, sleep } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';

// `options` tells k6 HOW to run: how many virtual users (VUs), for how long, ...
export const options: Options = {
  vus: 1,          // one virtual user: a loop that runs the default function
  iterations: 5,   // ... five times in total, then the test ends
};

// The default function is what each virtual user does, again and again.
export default function (): void {
  const res = http.get(`${BASE_URL}/health`);

  // A check is an assertion that does NOT stop the test. It is counted in the
  // summary as a pass rate ("checks_succeeded ... 100%").
  check(res, {
    'status is 200': (r) => r.status === 200,
    'says ok': (r) => (r.json('status') as string) === 'ok',
  });

  const products = http.get(`${BASE_URL}/api/products`);
  check(products, {
    'products status is 200': (r) => r.status === 200,
    'responds in under 500 ms': (r) => r.timings.duration < 500,
  });

  sleep(1); // pause like a real user would, and to be kind to the server
}
