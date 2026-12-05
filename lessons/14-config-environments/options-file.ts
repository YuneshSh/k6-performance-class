// Lesson 14: options from a JSON file, so the same script runs with different load profiles.
//
//   k6 run --config lessons/14-config-environments/options.json lessons/14-config-environments/options-file.ts
//   k6 run --config lessons/14-config-environments/options.json --vus 6 lessons/14-config-environments/options-file.ts
//
// The script has NO options: the load shape and the goals live in options.json.
// Teams keep files like smoke.json, load.json, stress.json next to one script.
// (Careful: if the script also exports `options`, the script's values win
//  over the file, and only CLI flags and K6_* variables beat both.)
import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL } from '../../lib/config.ts';

export default function (): void {
  const res = http.get(`${BASE_URL}/api/products`);
  check(res, { 'products 200': (r) => r.status === 200 });
  sleep(0.5);
}
