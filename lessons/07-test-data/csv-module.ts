// Lesson 07: the k6 CSV module, a real CSV parser that shares memory like SharedArray.
//
//   k6 run lessons/07-test-data/csv-module.ts
//
// csv.parse() handles quotes and commas inside values, and returns a SharedArray.
// Files are opened with the k6/experimental/fs module, which also loads them only once.
import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';
import { open } from 'k6/experimental/fs';
import csv from 'k6/experimental/csv';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';

export const options: Options = {
  vus: 5,
  iterations: 20,
  thresholds: { checks: ['rate==1'] },
};

// Top-level await works in the init stage
const file = await open('../../data/users.csv');
// rows come back as string[] (the cast is only needed because of a typing gap in @types/k6)
const users = (await csv.parse(file, { delimiter: ',', skipFirstLine: true })) as unknown as string[][];

export default function (): void {
  const [username, password] = users[exec.scenario.iterationInTest % users.length];
  const res = http.post(`${BASE_URL}/api/login`, JSON.stringify({ username, password }), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(res, { 'user from CSV can log in': (r) => r.status === 200 });
}
