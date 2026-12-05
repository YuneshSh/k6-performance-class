// Lesson 06: scenarios. Several kinds of traffic in ONE test, each with its own
// load shape, start time and function.
//
//   k6 run lessons/06-scenarios-executors/scenarios.ts
//   k6 run --scenario buyers lessons/06-scenarios-executors/scenarios.ts    (only one of them)
//
// Real traffic is a mix: many visitors browsing, fewer people buying, and a
// back-office report now and then. The summary (and Grafana) can split every
// metric by the `scenario` tag.
import http from 'k6/http';
import { check } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import { browse, buy } from '../../lib/journeys.ts';

export const options: Options = {
  scenarios: {
    // 1. visitors: a fixed number of users looping for a while
    visitors: {
      executor: 'constant-vus',
      vus: 10,
      duration: '30s',
      exec: 'visitor',                    // which exported function to run
    },
    // 2. buyers: start later and ramp up
    buyers: {
      executor: 'ramping-vus',
      startTime: '5s',                    // start 5 s after the test begins
      startVUs: 0,
      stages: [
        { duration: '10s', target: 5 },
        { duration: '10s', target: 5 },
        { duration: '5s', target: 0 },
      ],
      gracefulRampDown: '10s',            // let a buyer finish the checkout before stopping
      exec: 'buyer',
    },
    // 3. back office: exactly 2 report requests per second, however slow they get
    reports: {
      executor: 'constant-arrival-rate',
      rate: 2,
      timeUnit: '1s',
      duration: '30s',
      preAllocatedVUs: 2,
      maxVUs: 10,
      exec: 'salesReport',
      tags: { team: 'finance' },          // extra tag on every request of this scenario
    },
  },
  thresholds: {
    // a goal per scenario, using the automatic `scenario` tag
    'http_req_duration{scenario:visitors}': ['p(95)<300'],
    'http_req_duration{scenario:buyers}': ['p(95)<500'],
    'http_req_duration{scenario:reports}': ['p(95)<1000'],
    http_req_failed: ['rate<0.05'],
  },
};

export function visitor(): void {
  browse();
}

export function buyer(): void {
  buy();
}

export function salesReport(): void {
  const res = http.get(`${BASE_URL}/api/reports/sales`, { tags: { name: 'GET /api/reports/sales' } });
  check(res, { 'report: 200': (r) => r.status === 200 });
}
