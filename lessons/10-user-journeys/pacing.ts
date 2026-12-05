// Lesson 10: pacing. "Each user does one journey every 10 seconds."
//
//   k6 run lessons/10-user-journeys/pacing.ts
//
// Think time controls the pause BETWEEN steps. Pacing controls how often a whole
// journey STARTS, so throughput stays the same even when responses get slower.
//
// In k6 the clean way to pace is an arrival-rate executor: "start 2 journeys per
// second" (lesson 06). The old manual way, still common in LoadRunner and JMeter
// habits, is to sleep for whatever is left of the pacing interval: shown below.
import { sleep } from 'k6';
import type { Options } from 'k6/options';
import { browse } from '../../lib/journeys.ts';

const PACING_SECONDS = 10;

export const options: Options = {
  scenarios: {
    // modern: 2 journeys start every second, k6 picks how many VUs it needs
    arrivalRate: {
      executor: 'constant-arrival-rate',
      rate: 2,
      timeUnit: '1s',
      duration: '20s',
      preAllocatedVUs: 10,
      maxVUs: 30,
      exec: 'pacedByExecutor',
    },
    // manual: each VU sleeps until 10 s have passed since its journey started
    manual: {
      executor: 'constant-vus',
      vus: 10,
      duration: '20s',
      startTime: '22s',
      exec: 'pacedBySleep',
    },
  },
};

export function pacedByExecutor(): void {
  browse();
}

export function pacedBySleep(): void {
  const started = Date.now();
  browse();
  const elapsed = (Date.now() - started) / 1000;
  sleep(Math.max(0, PACING_SECONDS - elapsed));   // if the journey took 4 s, wait 6 s
}
