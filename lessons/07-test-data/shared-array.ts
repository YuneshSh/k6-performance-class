// Lesson 07: test data from CSV and JSON files, shared by all VUs.
//
//   k6 run lessons/07-test-data/shared-array.ts
//
// open() reads a file, but ONLY in the init stage. Every VU runs the init stage,
// so 100 VUs x a 10 MB file = 1 GB of memory. SharedArray loads the file ONCE
// and shares a read-only copy with every VU. Use it for any data file.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';
import { SharedArray } from 'k6/data';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import type { TestUser } from '../../lib/types.ts';

interface SearchCase {
  term: string;
  expectAtLeast: number;
}

// JSON: parse it inside the SharedArray function (that code runs only once)
const searchCases = new SharedArray<SearchCase>('search terms', () =>
  JSON.parse(open('../../data/search-terms.json')),
);

// CSV: a simple parser is enough for simple files (no commas inside values).
// For real CSV files use the k6/experimental/csv module: see csv-module.ts.
const users = new SharedArray<TestUser>('users', () => {
  const [header, ...rows] = open('../../data/users.csv').trim().split('\n');
  const keys = header.split(',');
  return rows.map((row) => {
    const values = row.split(',');
    return Object.fromEntries(keys.map((k, i) => [k, values[i]])) as unknown as TestUser;
  });
});

export const options: Options = {
  vus: 10,
  iterations: 40,
  thresholds: { checks: ['rate==1'] },
};

export default function (): void {
  // Three ways to pick a row:
  // 1. random: realistic, but the same user can be picked twice at the same time
  const searchCase = searchCases[Math.floor(Math.random() * searchCases.length)];

  // 2. one row per VU: VU 1 is always user1, VU 2 is user2 ... (no two VUs share a user)
  const vuUser = users[(exec.vu.idInTest - 1) % users.length];

  // 3. one row per iteration across the whole test: every row used once, in order
  const iterUser = users[exec.scenario.iterationInTest % users.length];

  const res = http.get(`${BASE_URL}/api/search?q=${encodeURIComponent(searchCase.term)}`);
  check(res, {
    [`search "${searchCase.term}" finds enough`]: (r) =>
      (r.json('results') as unknown[]).length >= searchCase.expectAtLeast,
  });

  const login = http.post(`${BASE_URL}/api/login`, JSON.stringify(vuUser), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(login, { 'per-VU user can log in': (r) => r.status === 200 });

  if (exec.scenario.iterationInTest < 3) {
    console.log(`VU ${exec.vu.idInTest}: per-VU user ${vuUser.username}, per-iteration user ${iterUser.username}`);
  }
  sleep(0.5);
}
