// Lesson 12: watch a test LIVE, the way teams do in a real performance test.
//
// Option 1, the built-in web dashboard (nothing to install):
//   K6_WEB_DASHBOARD=true k6 run lessons/12-dashboards/live-dashboard.ts
//   -> open http://localhost:5665 while it runs
//   K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/report.html k6 run ...
//   -> also saves a single-file HTML report at the end (attach it to a ticket)
//
// Option 2, Grafana + Prometheus (docker compose):
//   docker compose up -d
//   ./scripts/k6-grafana.sh lessons/12-dashboards/live-dashboard.ts
//   -> open http://localhost:3000, dashboard "k6 load test + Grow Shop API"
//
// Grafana shows k6's numbers (what users feel) NEXT TO the API's own metrics
// (what the server feels): the report queue, server time per route, in-flight
// requests. That is how you go from "it is slow" to "it is slow BECAUSE...".
//
// The load: about 3 minutes of shoppers, plus back-office reports ramping up from
// minute 1, so you can watch the report queue build up in Grafana.
import http from 'k6/http';
import { check } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import { shopperMix } from '../../lib/journeys.ts';

const LENGTH = __ENV.LENGTH || '2m';

export const options: Options = {
  scenarios: {
    shoppers: {
      executor: 'ramping-vus',
      stages: [
        { duration: '20s', target: 30 },
        { duration: LENGTH, target: 30 },
        { duration: '20s', target: 0 },
      ],
      exec: 'shopper',
    },
    reports: {
      executor: 'ramping-arrival-rate',
      startTime: '40s',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 5,
      maxVUs: 60,
      stages: [
        { duration: '40s', target: 20 },  // 20 reports/s, but the pool serves ~13/s: a queue grows
        { duration: '20s', target: 1 },   // and drains again
      ],
      exec: 'salesReport',
    },
  },
  // a tag on every sample, so you can compare runs in Grafana
  tags: { testid: __ENV.TESTID || `live-${new Date().toISOString().slice(0, 16)}` },
  thresholds: {
    'http_req_duration{scenario:shoppers}': ['p(95)<500'],
    http_req_failed: ['rate<0.05'],
  },
};

export function shopper(): void {
  shopperMix();
}

export function salesReport(): void {
  const res = http.get(`${BASE_URL}/api/reports/sales`, { tags: { name: 'GET /api/reports/sales' } });
  check(res, { 'report 200': (r) => r.status === 200 });
}
