// Lesson 08: correlation. Take a value from one response and use it in the next request.
//
//   k6 run lessons/08-auth-correlation/correlation.ts
//
// Real flows depend on dynamic values: a token, an order id, a CSRF token, a
// cart id. Hard-coding them works for 1 user and breaks for 100. Recording tools
// (the k6 Studio recorder, HAR converters) give you hard-coded values: replacing
// them with extracted ones is called correlation.
import http from 'k6/http';
import { check, fail, sleep } from 'k6';
import type { Options } from 'k6/options';
import { BASE_URL } from '../../lib/config.ts';
import { randomIntBetween } from '../../lib/helpers.ts';
import type { Order, ProductPage } from '../../lib/types.ts';

export const options: Options = {
  vus: 5,
  iterations: 20,
  thresholds: {
    'checks{step:read order}': ['rate==1'],  // the correlated steps must always work
    http_req_failed: ['rate<0.1'],          // checkout itself is flaky (~2%)
  },
};

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export default function (): void {
  // 1. log in -> extract the token from the JSON body
  const loginRes = http.post(`${BASE_URL}/api/login`,
    JSON.stringify({ username: `user${randomIntBetween(1, 100)}`, password: 'secret123' }),
    { headers: JSON_HEADERS });
  const token = loginRes.json('token') as string;          // gjson path syntax: 'a.b.0.c'
  if (!token) fail(`no token in ${loginRes.body}`);
  const auth = { ...JSON_HEADERS, Authorization: `Bearer ${token}` };

  // 2. list products -> extract a real product id (never hard-code ids)
  const list = http.get(`${BASE_URL}/api/products?category=electronics`);
  const productId = (list.json() as unknown as ProductPage).products[0].id;

  // 3. use both in the next request
  http.post(`${BASE_URL}/api/cart`, JSON.stringify({ productId }), { headers: auth });

  // 4. checkout -> extract the NEW order id
  const orderRes = http.post(`${BASE_URL}/api/orders`, null, { headers: auth });
  if (orderRes.status !== 201) return;                     // the flaky 2%: nothing to correlate
  const order = orderRes.json() as unknown as Order;

  // 5. read the order back with the extracted id
  const readBack = http.get(`${BASE_URL}/api/orders/${order.id}`, { headers: auth, tags: { name: 'GET /api/orders/:id' } });
  check(readBack, {
    'order found': (r) => r.status === 200,
    'same order id': (r) => r.json('id') === order.id,
    // the cart may hold items left over from an earlier failed checkout, so search all items
    'contains our product': (r) => (r.json('items.#.productId') as number[]).includes(productId),
  }, { step: 'read order' });                              // tags on a check

  // Not JSON? Use r.html() for HTML (CSS selectors) or a regex for headers/text:
  //   const csrf = res.html().find('input[name=csrf]').attr('value');
  //   const id = /order-(\d+)/.exec(res.body as string)?.[1];
  sleep(1);
}
