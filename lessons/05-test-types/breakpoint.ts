// Lesson 05: BREAKPOINT test (also called capacity test).
// Question: how much can it take? Keep increasing the load until it breaks,
// then you know the real capacity (and how far it is from your peak traffic).
//
//   k6 run lessons/05-test-types/breakpoint.ts
//
// Here we raise REQUESTS PER SECOND (an arrival-rate executor, lesson 06), not
// users, and let thresholds with abortOnFail stop the test at the breaking point.
// Read the last "iterations/s" before the abort: that is roughly the capacity.
// Never run this against production.
import http from 'k6/http';
import { check } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';

export const options: Options = {
  scenarios: {
    breakpoint: {
      executor: 'ramping-arrival-rate',
      startRate: 10,
      timeUnit: '1s',
      preAllocatedVUs: 20,
      maxVUs: 300,
      stages: [{ duration: '90s', target: 1500 }], // keep climbing: 10 -> 1500 searches per second
    },
  },
  thresholds: {
    // stop as soon as the system is "broken" by our definition
    http_req_duration: [{ threshold: 'p(95)<300', abortOnFail: true, delayAbortEval: '5s' }],
    http_req_failed: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '5s' }],
  },
};

export default function (): void {
  // search burns CPU on the server, so it has a clear limit
  const res = http.get(`${BASE_URL}/api/search?q=book`, { tags: { name: 'GET /api/search' } });
  check(res, { 'search: 200': (r) => r.status === 200 });
}
