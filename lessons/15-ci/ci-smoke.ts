// Lesson 15: the performance gate that runs in CI on every push and pull request.
//
//   k6 run lessons/15-ci/ci-smoke.ts
//   EXTRA_LATENCY_MS=400 npm run api      then run it again: a "slow release" fails the build
//
// See .github/workflows/k6.yml. The rules of a good CI performance test:
//   - SHORT: a minute or two. Long load, stress and soak tests run nightly or
//     before a release, against a production-like environment, not on every push.
//   - STABLE: low, fixed load and goals with some headroom, so it does not fail
//     because a shared CI runner was busy. Flaky gates get ignored.
//   - CLEAR: thresholds are the pass/fail. k6 exits with 99 when one fails,
//     which fails the CI step. abortOnFail stops early if it is clearly broken.
//   - KEEP THE EVIDENCE: save the summary (and an HTML report) as artifacts.
import type { Options } from 'k6/options';
import { browse, buy } from '../../lib/journeys.ts';
import { baseSlo, latencySlo } from '../../lib/slo.ts';

export const options: Options = {
  scenarios: {
    browsing: { executor: 'constant-vus', vus: 5, duration: '30s', exec: 'browsing' },
    buying: { executor: 'constant-vus', vus: 2, duration: '30s', exec: 'buying' },
  },
  thresholds: {
    ...baseSlo,
    ...latencySlo(300),
    // fail fast: no point waiting 30 s if the release is clearly broken
    http_req_failed: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '10s' }],
  },
};

export function browsing(): void {
  browse();
}

export function buying(): void {
  buy();
}

export function handleSummary(data: { metrics: Record<string, { values: Record<string, number>; thresholds?: Record<string, { ok: boolean }> }> }): Record<string, string> {
  const lines = ['## k6 performance gate', '', '| | Threshold | |', '|---|---|---|'];
  let allOk = true;
  for (const [metric, m] of Object.entries(data.metrics)) {
    for (const [rule, r] of Object.entries(m.thresholds || {})) {
      allOk &&= r.ok;
      lines.push(`| ${r.ok ? '✅' : '❌'} | \`${metric}\` | \`${rule}\` |`);
    }
  }
  const d = data.metrics.http_req_duration.values;
  lines.unshift(`**${allOk ? 'PASSED' : 'FAILED'}**: p95 ${d['p(95)'].toFixed(0)} ms, ` +
    `${data.metrics.http_reqs.values.count} requests, ${(data.metrics.http_req_failed.values.rate * 100).toFixed(2)}% failed`, '');
  const md = lines.join('\n') + '\n';
  const out: Record<string, string> = {
    stdout: md,
    'reports/ci-summary.md': md,
    'reports/ci-summary.json': JSON.stringify(data, null, 2),
  };
  // In GitHub Actions, also show the table on the run's summary page
  if (__ENV.GITHUB_STEP_SUMMARY) out[__ENV.GITHUB_STEP_SUMMARY] = md;
  return out;
}
