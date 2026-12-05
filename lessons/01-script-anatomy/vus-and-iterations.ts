// Lesson 01: VUs, iterations and duration.
//
// A VU (virtual user) is an independent loop that runs the default function.
// One run of the default function is one ITERATION.
//
//   k6 run lessons/01-script-anatomy/vus-and-iterations.ts
//
// Then try the same script with flags, which override `options`:
//   k6 run --vus 10 --duration 10s lessons/01-script-anatomy/vus-and-iterations.ts
//   k6 run --iterations 20 --vus 4  lessons/01-script-anatomy/vus-and-iterations.ts
//   k6 run --stage 5s:5,10s:5,5s:0  lessons/01-script-anatomy/vus-and-iterations.ts   (ramp up, hold, ramp down)
//
// Notice "iterations" in the summary: VUs x (duration / iteration time).
// 5 VUs x 10 s / ~1 s per iteration is about 50 iterations.
import http from 'k6/http';
import { sleep } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';

export const options: Options = {
  vus: 5,
  duration: '10s',
};

export default function (): void {
  http.get(`${BASE_URL}/api/products`);
  sleep(1); // each iteration takes about 1 s + the response time
}
