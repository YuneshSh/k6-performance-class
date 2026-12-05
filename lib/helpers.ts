// Small helpers, so the lessons need no remote imports (jslib.k6.io works too,
// but local code is easier to read, type-check and run offline).
import { sleep } from 'k6';
import exec from 'k6/execution';

/** A whole number between min and max, both included. */
export function randomIntBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** A random element of a list. */
export function randomItem<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * "Think time": real users pause to read and type. Without it, 10 virtual users
 * behave like 100 very fast robots (lesson 10).
 * THINK_TIME=0 turns it off (handy while you write a script).
 */
export function thinkTime(minSeconds = 1, maxSeconds = 3): void {
  if (__ENV.THINK_TIME === '0') return;
  sleep(minSeconds + Math.random() * (maxSeconds - minSeconds));
}

/** An id that is unique across the whole test, even with many VUs (lesson 07). */
export function uniqueId(prefix = 'k6'): string {
  return `${prefix}-${exec.vu.idInTest}-${exec.scenario.iterationInTest}-${Date.now()}`;
}
