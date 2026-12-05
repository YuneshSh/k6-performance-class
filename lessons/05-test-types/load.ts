// Lesson 05: LOAD test (also called an "average load" test).
// Question it answers: does the system meet its goals under NORMAL, expected traffic?
//
//   k6 run lessons/05-test-types/load.ts
//
// Shape: ramp up, hold steady, ramp down. The ramp lets caches and connection
// pools warm up, like real morning traffic. Measure during the steady part.
// Real tests: ramp 5 to 10 min, hold 30 to 60 min. Here it is shortened.
import type { Options } from 'k6/options';
import { shopperMix } from '../../lib/journeys.ts';

export const options: Options = {
  stages: [
    { duration: '10s', target: 20 },  // ramp up to 20 users
    { duration: '30s', target: 20 },  // stay at 20 users
    { duration: '10s', target: 0 },   // ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<300', 'p(99)<600'],
    http_req_failed: ['rate<0.05'],
    checks: ['rate>0.95'],
  },
};

export default function (): void {
  shopperMix();
}
