// Lesson 07: data that must be UNIQUE (sign-ups, emails, order numbers).
//
//   k6 run lessons/07-test-data/unique-data.ts
//
// Registering "testuser" from 20 VUs gives 1 success and 19 x "409 username
// already taken": a test data bug, not a performance problem. Build values from
// the VU id and the iteration number, which are unique across the whole test.
import http from 'k6/http';
import { check } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL, SHOW_FAILURE } from '../../lib/config.ts';
import { uniqueId } from '../../lib/helpers.ts';

export const options: Options = {
  vus: 20,
  iterations: 100,
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

// The run id keeps names unique across test runs too (the demo API remembers users).
const RUN_ID = Date.now().toString(36);

export default function (): void {
  // SHOW_FAILURE=1 uses the same username every time, to see the 409s
  const username = SHOW_FAILURE ? 'testuser' : uniqueId(`signup-${RUN_ID}`);
  const res = http.post(
    `${BASE_URL}/api/users`,
    JSON.stringify({ username, email: `${username}@grow.test`, password: 'secret123' }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(res, { 'sign-up: 201 created': (r) => r.status === 201 });
}
