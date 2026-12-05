// Lesson 04: save the results to files with handleSummary().
//
//   k6 run lessons/04-reading-results/custom-summary.ts
//   cat reports/summary.json   (machine-readable, for CI or a dashboard)
//   cat reports/summary.md     (a short report for a pull request or Slack)
//
// More ways to keep results:
//   k6 run --out json=reports/raw.json ...           every single data point (big!)
//   k6 run --out csv=reports/raw.csv ...
//   K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/report.html k6 run ...   (lesson 12)
import http from 'k6/http';
import { check, sleep } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';

export const options: Options = {
  vus: 5,
  duration: '10s',
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function (): void {
  const res = http.get(`${BASE_URL}/api/products`);
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(0.5);
}

// The shape of the bits of `data` we read (k6 passes the full end-of-test data).
interface MetricData {
  type: string;
  values: Record<string, number>;
  thresholds?: Record<string, { ok: boolean }>;
}
interface SummaryData {
  metrics: Record<string, MetricData>;
  state: { testRunDurationMs: number };
}

// Runs once at the end. Return { fileName: content }; "stdout" prints to the terminal.
export function handleSummary(data: SummaryData): Record<string, string> {
  const d = data.metrics.http_req_duration.values;
  const failed = data.metrics.http_req_failed.values.rate;
  const reqs = data.metrics.http_reqs.values;

  const thresholdLines: string[] = [];
  for (const [name, metric] of Object.entries(data.metrics)) {
    for (const [rule, result] of Object.entries(metric.thresholds || {})) {
      thresholdLines.push(`| ${result.ok ? 'PASS' : 'FAIL'} | \`${name}\` | \`${rule}\` |`);
    }
  }

  const md = [
    '## Load test result',
    '',
    `Duration ${(data.state.testRunDurationMs / 1000).toFixed(1)} s, ${reqs.count} requests (${reqs.rate.toFixed(1)}/s), ${(failed * 100).toFixed(2)}% failed.`,
    '',
    `Response time: median ${d.med.toFixed(1)} ms, p95 ${d['p(95)'].toFixed(1)} ms, max ${d.max.toFixed(1)} ms.`,
    '',
    '| Result | Metric | Threshold |',
    '|---|---|---|',
    ...thresholdLines,
    '',
  ].join('\n');

  return {
    stdout: md,
    'reports/summary.md': md,
    'reports/summary.json': JSON.stringify(data, null, 2),
  };
}
