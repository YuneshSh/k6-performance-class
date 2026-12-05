// Lesson 05: SMOKE test. Minimal load: does the script work, does the system work?
// Run it after every change to a script, and before every bigger test.
//
//   k6 run lessons/05-test-types/smoke.ts
//
// All six test types in this folder run the SAME journeys (lib/journeys.ts).
// Only the load shape changes:
//
//   VUs
//    ^          stress            spike             breakpoint
//    |        ___               |\                 /
//    |   load/   \             | \               /
//    |  ___/      \  soak____  |  \            /
//    | /  smoke    \  (hours)  |   \         /
//    +-------------------------------------------> time
import type { Options } from 'k6/options';
import { shopperMix } from '../../lib/journeys.ts';

export const options: Options = {
  vus: 2,
  duration: '20s',
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.05'],          // checkout fails ~2% on purpose
    http_req_duration: ['p(95)<500'],
  },
};

export default function (): void {
  shopperMix();
}
