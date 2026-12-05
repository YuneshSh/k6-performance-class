// Lesson 04: reading results. Why the average lies, and what p90, p95 and p99 mean.
//
//   k6 run lessons/04-reading-results/percentiles.ts
//   k6 run --summary-mode=full lessons/04-reading-results/percentiles.ts   (a section per group and scenario)
//   k6 run --summary-time-unit=ms lessons/04-reading-results/percentiles.ts (all times in ms)
//
// /api/slow?ms=50 answers in 50 ms. But here 2 requests in every 25 (8%) are
// "slow" ones (1 s). Look at http_req_duration in the summary:
//   avg  ~ 126 ms  -> looks fine, and describes NO real request
//   med  ~  51 ms  -> half the users wait less than this
//   p(90) ~  52 ms -> 90 percent of users wait less than this
//   p(95) ~ 1 s    -> 5 percent of users wait a second or more: the tail
//   max   ~ 1 s    -> the single worst request (noisy, one outlier)
//
// Report percentiles, not averages. A p95 of 1 s means 1 in 20 clicks is slow,
// and a user who clicks 20 times will almost surely hit one.
import http from 'k6/http';
import exec from 'k6/execution';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';

export const options: Options = {
  vus: 10,
  iterations: 200,
  // the columns shown for every response-time metric in the summary
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max', 'count'],
};

export default function (): void {
  // iterations 0 and 1 of every 25 are slow: always exactly 8%, so every run looks the same
  const slow = exec.scenario.iterationInTest % 25 < 2;
  http.get(`${BASE_URL}/api/slow?ms=${slow ? 1000 : 50}`);
}
