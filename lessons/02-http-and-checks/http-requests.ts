// Lesson 02: HTTP requests and checks.
//
//   k6 run lessons/02-http-and-checks/http-requests.ts
//
// Everything an API load test needs: GET with query parameters, POST with a JSON
// body, headers, reading the JSON response with types, parallel requests with
// http.batch(), and checks on status, body and timing.
import http from 'k6/http';
import { check, sleep } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import type { LoginResponse, ProductPage } from '../../lib/types.ts';

export const options: Options = {
  vus: 2,
  iterations: 6,
};

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export default function (): void {
  // GET with query parameters
  const list = http.get(`${BASE_URL}/api/products?category=books&limit=3`);
  const page = list.json() as unknown as ProductPage;   // typed response body
  check(list, {
    'list: status is 200': (r) => r.status === 200,
    'list: JSON content type': (r) => String(r.headers['Content-Type']).includes('application/json'),
    'list: only books': () => page.products.every((p) => p.category === 'books'),
    'list: at most 3 items': () => page.products.length <= 3,
  });

  // POST with a JSON body and headers
  const login = http.post(
    `${BASE_URL}/api/login`,
    JSON.stringify({ username: 'user1', password: 'secret123' }),
    { headers: JSON_HEADERS },
  );
  const { token } = login.json() as unknown as LoginResponse;
  check(login, {
    'login: status is 200': (r) => r.status === 200,
    'login: returns a token': () => typeof token === 'string' && token.length === 32,
  });

  // A negative case: a wrong password must be rejected (and fast).
  const bad = http.post(
    `${BASE_URL}/api/login`,
    JSON.stringify({ username: 'user1', password: 'wrong' }),
    {
      headers: JSON_HEADERS,
      // 401 is the EXPECTED answer here, so do not count it in http_req_failed
      responseCallback: http.expectedStatuses(401),
    },
  );
  check(bad, { 'wrong password: 401': (r) => r.status === 401 });

  // An authenticated GET
  const me = http.get(`${BASE_URL}/api/me`, { headers: { Authorization: `Bearer ${token}` } });
  check(me, { 'me: right user': (r) => r.json('username') === 'user1' });

  // http.batch(): several requests IN PARALLEL, like a browser loading a page
  const [p1, p2, p3] = http.batch([
    ['GET', `${BASE_URL}/api/products/1`],
    ['GET', `${BASE_URL}/api/products/2`],
    ['GET', `${BASE_URL}/api/products/3`],
  ]);
  check(p1, { 'batch: product 1 ok': (r) => r.status === 200 });
  check(p2, { 'batch: product 2 ok': (r) => r.status === 200 });
  check(p3, { 'batch: product 3 ok': (r) => r.status === 200 });

  // Timings: every response tells you where the time went.
  //   blocked, connecting, tls_handshaking, sending, waiting (= time to first byte), receiving
  //   duration = sending + waiting + receiving
  check(p1, { 'batch: server answered in < 200 ms': (r) => r.timings.waiting < 200 });

  // check() returns true only if ALL its conditions pass. Use it to branch:
  const ok = check(list, { 'list: has products': () => page.products.length > 0 });
  if (!ok) console.warn(`unexpected body: ${list.body}`);

  sleep(1);
}
