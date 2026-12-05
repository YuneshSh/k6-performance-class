// Lesson 05: SPIKE test.
// Question: what happens when traffic jumps suddenly (a sale starts, a TV ad,
// a push notification)? Does it survive the jump, and recover after?
//
//   k6 run lessons/05-test-types/spike.ts
//
// Shape: a very short ramp to a very high number, then straight back down.
import type { Options } from 'k6/options';
import { browse } from '../../lib/journeys.ts';

export const options: Options = {
  stages: [
    { duration: '10s', target: 5 },    // quiet
    { duration: '5s', target: 150 },   // the spike: 30x in 5 seconds
    { duration: '20s', target: 150 },
    { duration: '5s', target: 5 },     // back to quiet
    { duration: '15s', target: 5 },    // did it recover? p95 here should match the start
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<1500'],
  },
};

export default function (): void {
  browse(); // spikes are usually visitors, not buyers
}
