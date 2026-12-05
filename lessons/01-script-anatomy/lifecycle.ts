// Lesson 01: the four stages of a k6 script, and what runs how often.
//
//   k6 run lessons/01-script-anatomy/lifecycle.ts
//
// Watch the console output: "init" prints once per VU, plus a couple of extra
// times (k6 runs the init code to read your options, and in its own VU for
// setup and teardown). "setup" and "teardown" print once, "default" prints for
// every iteration.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';

// 1. INIT: top-level code. Runs once per VU before the test starts.
//    Use it for imports, options, reading files (open() only works here).
//    You can NOT make HTTP requests here.
console.log('init: loading the script');

export const options: Options = {
  vus: 3,
  duration: '6s',
};

interface SetupData {
  productCount: number;
  startedAt: string;
}

// 2. SETUP: runs ONCE, before the load starts. Prepare test data here
//    (create users, get a token ...). What you return is passed to every VU.
export function setup(): SetupData {
  const res = http.get(`${BASE_URL}/api/products`);
  if (res.status !== 200) throw new Error(`the API is not ready: ${res.status}`);
  const data = { productCount: res.json('total') as number, startedAt: new Date().toISOString() };
  console.log(`setup: the shop has ${data.productCount} products`);
  return data;
}

// 3. VU CODE (the default function): runs in a loop by every VU until the
//    duration or iterations run out. This is the load.
export default function (data: SetupData): void {
  const id = (exec.scenario.iterationInTest % data.productCount) + 1;
  const res = http.get(`${BASE_URL}/api/products/${id}`);
  check(res, { 'status is 200': (r) => r.status === 200 });
  console.log(`default: VU ${exec.vu.idInTest}, iteration ${exec.vu.iterationInScenario}, product ${id}`);
  sleep(1);
}

// 4. TEARDOWN: runs ONCE, after the load. Clean up, or post a message somewhere.
//    It gets the same data as the VUs.
export function teardown(data: SetupData): void {
  console.log(`teardown: test started at ${data.startedAt}`);
}
