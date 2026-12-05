// Service level objectives (SLOs) as k6 thresholds, defined ONCE and reused by
// every test that needs them (lessons 14 and 15). When the product owner changes
// a goal, you change one file.
import type { Options } from 'k6/options';

type Thresholds = NonNullable<Options['thresholds']>;

/** Goals every test must meet, whatever the load. */
export const baseSlo: Thresholds = {
  http_req_failed: ['rate<0.02'],
  checks: ['rate>0.98'],
};

/** Response-time goals for the shop's main endpoints. */
export function latencySlo(p95Ms = 300): Thresholds {
  return {
    http_req_duration: [`p(95)<${p95Ms}`, `p(99)<${p95Ms * 3}`],
    'http_req_duration{name:GET /api/products}': [`p(95)<${p95Ms}`],
    'http_req_duration{name:GET /api/products/:id}': [`p(95)<${p95Ms}`],
  };
}
