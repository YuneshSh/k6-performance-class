// Lesson 06: the most important executor choice, CLOSED vs OPEN model.
//
//   k6 run lessons/06-scenarios-executors/open-vs-closed.ts
//
// CLOSED model (constant-vus, ramping-vus, per-vu-iterations ...):
//   a VU starts its next iteration only when the last one finished.
//   If the server slows down, VUs wait, and FEWER requests are sent.
//   The load test politely backs off exactly when the system struggles.
//
// OPEN model (constant-arrival-rate, ramping-arrival-rate):
//   new iterations START at a fixed rate, like real users arriving on a website,
//   whether or not the earlier ones finished. A slow server gets a queue,
//   just like in production.
//
// Both scenarios below call /api/slow, which takes 500 ms (then 1.5 s halfway).
// Compare in the summary:
//   - closed: iterations drop when the endpoint gets slower
//   - open:   iterations stay at 10/s; k6 adds VUs to keep up, and if maxVUs
//             is not enough it reports `dropped_iterations` (lost "users")
import http from 'k6/http';
import exec from 'k6/execution';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';

export const options: Options = {
  scenarios: {
    closed: {
      executor: 'constant-vus',
      vus: 5,
      duration: '20s',
      tags: { model: 'closed' },
    },
    open: {
      executor: 'constant-arrival-rate',
      rate: 10,                 // 10 iterations started...
      timeUnit: '1s',           // ...every second
      duration: '20s',
      preAllocatedVUs: 5,       // VUs ready at the start
      maxVUs: 12,               // k6 may add more, up to this. Too few -> dropped_iterations
      startTime: '25s',         // run after the closed one, so they don't disturb each other
      tags: { model: 'open' },
    },
  },
  thresholds: {
    // empty thresholds: only here so the summary shows a line per model
    'iterations{model:closed}': [],
    'iterations{model:open}': [],
    'http_req_duration{model:closed}': [],
    'http_req_duration{model:open}': [],
  },
};

export default function (): void {
  // the endpoint gets 3x slower halfway through each scenario (progress goes 0 -> 1)
  const secondHalf = exec.scenario.progress > 0.5;
  http.get(`${BASE_URL}/api/slow?ms=${secondHalf ? 1500 : 500}`);
}
