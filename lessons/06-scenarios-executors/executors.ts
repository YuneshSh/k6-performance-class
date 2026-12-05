// Lesson 06: a tour of all seven executors (each runs a few seconds, one after the other).
//
//   k6 run lessons/06-scenarios-executors/executors.ts
//
// | Executor               | You set                                | Model  | Use it for                         |
// |------------------------|----------------------------------------|--------|------------------------------------|
// | shared-iterations      | N iterations shared by all VUs         | closed | "run this 100 times", fast         |
// | per-vu-iterations      | N iterations for EACH VU               | closed | each user does exactly N things    |
// | constant-vus           | VUs for a duration                     | closed | simple load                        |
// | ramping-vus            | stages of VUs                          | closed | load, stress, spike, soak          |
// | constant-arrival-rate  | iterations per second                  | open   | "the API gets 50 requests/s"       |
// | ramping-arrival-rate   | stages of iterations per second        | open   | breakpoint, realistic peaks        |
// | externally-controlled  | VUs changed while running (k6 scale)   | -      | exploring by hand                  |
import http from 'k6/http';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';

export const options: Options = {
  scenarios: {
    shared: {
      executor: 'shared-iterations',
      vus: 5,
      iterations: 50,              // 50 in total; a fast VU may do more than a slow one
      maxDuration: '5s',
    },
    perVu: {
      executor: 'per-vu-iterations',
      vus: 5,
      iterations: 10,              // 10 EACH = 50 in total
      maxDuration: '5s',
      startTime: '5s',
    },
    constantVus: {
      executor: 'constant-vus',
      vus: 5,
      duration: '5s',
      startTime: '10s',
    },
    rampingVus: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '3s', target: 10 },
        { duration: '2s', target: 0 },
      ],
      startTime: '15s',
    },
    constantRate: {
      executor: 'constant-arrival-rate',
      rate: 20,
      timeUnit: '1s',
      duration: '5s',
      preAllocatedVUs: 5,
      startTime: '20s',
    },
    rampingRate: {
      executor: 'ramping-arrival-rate',
      startRate: 5,
      timeUnit: '1s',
      preAllocatedVUs: 5,
      maxVUs: 20,
      stages: [
        { duration: '3s', target: 40 },
        { duration: '2s', target: 5 },
      ],
      startTime: '25s',
    },
  },
};

export default function (): void {
  http.get(`${BASE_URL}/api/products`);
}
