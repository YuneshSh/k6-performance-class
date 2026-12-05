// Settings shared by every lesson. Change them from the command line, never in code:
//
//   k6 run -e BASE_URL=http://staging.example.com lessons/00-first-test/smoke.ts
//   BASE_URL=http://localhost:4000 k6 run ...        (environment variables work too)

/** Where the demo API runs. In docker compose the k6 container uses http://api:3333. */
export const BASE_URL: string = (__ENV.BASE_URL || 'http://localhost:3333').replace(/\/$/, '');

/** Which environment we are testing: local, ci, staging ... (lesson 14) */
export const ENV_NAME: string = __ENV.ENV_NAME || 'local';

/** Every seeded user has this password (user1 ... user100). */
export const DEFAULT_PASSWORD = 'secret123';

/**
 * Set SHOW_FAILURE=1 to run the "fail on purpose" examples
 * (a threshold that is too strict, an overloaded endpoint ...).
 * CI leaves it off so the build stays green.
 */
export const SHOW_FAILURE: boolean = __ENV.SHOW_FAILURE === '1';
