// Lesson 14: one script, many environments. Nothing environment-specific in code.
//
//   k6 run lessons/14-config-environments/environments.ts                  (ENV_NAME=local)
//   k6 run -e ENV_NAME=ci lessons/14-config-environments/environments.ts   (ci profile)
//   k6 run -e ENV_NAME=ci -e VUS=20 lessons/14-config-environments/environments.ts   (override one value)
//   ENV_NAME=docker docker compose run --rm k6 run lessons/14-config-environments/environments.ts
//
// Where config comes from, highest priority first:
//   1. CLI flags            k6 run --vus 20 ...                 (beat everything)
//   2. K6_* env variables   K6_VUS=20 k6 run ...
//   3. --config file        k6 run --config options.json ...    (see options-file.ts)
//   4. `options` in the script
// Your own settings (base URL, user names, goals) come from __ENV:
//   -e KEY=value on the command line, or a normal environment variable.
//
// Secrets (passwords, API keys) NEVER go in the repository: pass them as env
// variables from your CI's secret store, or use k6's secret sources:
//   k6 run --secret-source=file=secrets.txt ...   then  await secrets.get('apiKey')  (from 'k6/secrets')
import http from 'k6/http';
import { check, sleep } from 'k6';
import type { Options } from 'k6/options';
import { baseSlo, latencySlo } from '../../lib/slo.ts';

interface EnvProfile {
  baseUrl: string;
  vus: number;
  duration: string;
  p95Ms: number;
}

const profiles = JSON.parse(open('./environments.json')) as Record<string, EnvProfile>;
const ENV_NAME = __ENV.ENV_NAME || 'local';
const profile = profiles[ENV_NAME];
if (!profile) throw new Error(`unknown ENV_NAME "${ENV_NAME}", use one of: ${Object.keys(profiles).join(', ')}`);

// env variables override single values of the profile
const config: EnvProfile = {
  baseUrl: __ENV.BASE_URL || profile.baseUrl,
  vus: Number(__ENV.VUS || profile.vus),
  duration: __ENV.DURATION || profile.duration,
  p95Ms: Number(__ENV.P95_MS || profile.p95Ms),
};

export const options: Options = {
  vus: config.vus,
  duration: config.duration,
  thresholds: { ...baseSlo, ...latencySlo(config.p95Ms) },  // shared SLOs from lib/slo.ts
  tags: { environment: ENV_NAME },                            // filter runs per environment in Grafana
};

export function setup(): void {
  console.log(`testing ${ENV_NAME}: ${config.baseUrl} with ${config.vus} VUs for ${config.duration}, p95 goal ${config.p95Ms} ms`);
}

export default function (): void {
  const res = http.get(`${config.baseUrl}/api/products`, { tags: { name: 'GET /api/products' } });
  check(res, { 'products 200': (r) => r.status === 200 });
  sleep(1);
}
