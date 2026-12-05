// Lesson 08: authentication. Where should virtual users log in?
//
//   k6 run lessons/08-auth-correlation/login-once.ts
//
// Option A, login in setup(): one login, the token is shared by every VU.
//   + fast, the test measures the API you care about, not the login
//   - every VU is the SAME user (one cart, one session): not realistic
//
// Option B, login once PER VU (this file's default function): each VU logs in on
//   its first iteration and keeps its own token in a module variable.
//   + realistic: 20 VUs = 20 users with their own carts
//   + the login endpoint gets a small, realistic share of the load
//
// Option C, login every iteration: only if you are load testing the login itself.
//   Otherwise you are mostly testing password hashing (see lesson 11).
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import { authHeaders, login } from '../../lib/api.ts';

export const options: Options = {
  scenarios: {
    sharedToken: { executor: 'constant-vus', vus: 5, duration: '10s', exec: 'withSharedToken' },
    tokenPerVu: { executor: 'constant-vus', vus: 5, duration: '10s', exec: 'withOwnToken', startTime: '12s' },
  },
  thresholds: {
    checks: ['rate==1'],
    // count logins per scenario: 1 for the shared token, 1 per VU for tokenPerVu
    'http_reqs{name:POST /api/login}': [],
  },
};

// A: runs once, before the scenarios. Returned data reaches every VU.
export function setup(): { token: string } {
  return { token: login('user1') };
}

export function withSharedToken(data: { token: string }): void {
  const res = http.get(`${BASE_URL}/api/me`, { headers: authHeaders(data.token), tags: { name: 'GET /api/me' } });
  check(res, { 'shared token works': (r) => r.status === 200 });
  sleep(1);
}

// B: module-level variables are PER VU (each VU has its own copy of the script)
let myToken = '';

export function withOwnToken(): void {
  if (!myToken) {
    myToken = login(`user${exec.vu.idInTest}`); // VU 7 is user7, VU 8 is user8 ...
  }
  const res = http.get(`${BASE_URL}/api/me`, { headers: authHeaders(myToken), tags: { name: 'GET /api/me' } });
  check(res, { 'own token works': (r) => r.json('username') === `user${exec.vu.idInTest}` });
  sleep(1);
}
