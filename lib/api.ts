// A tiny typed client for the demo API. Lessons 00 to 04 call http.get() directly
// so you see every detail; from lesson 05 on, scripts reuse these functions (lesson 14).
//
// Every request gets a `name` tag. Without it, /api/products/1 ... /api/products/24
// would be 24 different URLs in your results (lesson 09).
import http, { RefinedResponse, ResponseType } from 'k6/http';
import { check, fail } from 'k6';
import { BASE_URL, DEFAULT_PASSWORD } from './config.ts';
import type { LoginResponse, Order, Product, ProductPage } from './types.ts';

type Res = RefinedResponse<ResponseType | undefined>;

export function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export function listProducts(query = ''): Res {
  const res = http.get(`${BASE_URL}/api/products${query}`, { tags: { name: 'GET /api/products' } });
  check(res, {
    'products: status 200': (r) => r.status === 200,
    'products: has items': (r) => (r.json() as unknown as ProductPage).products.length > 0,
  });
  return res;
}

export function getProduct(id: number): Res {
  const res = http.get(`${BASE_URL}/api/products/${id}`, { tags: { name: 'GET /api/products/:id' } });
  check(res, { 'product: status 200': (r) => r.status === 200 });
  return res;
}

export function search(q: string): Res {
  const res = http.get(`${BASE_URL}/api/search?q=${encodeURIComponent(q)}`, { tags: { name: 'GET /api/search' } });
  check(res, { 'search: status 200': (r) => r.status === 200 });
  return res;
}

/** Logs in and returns the token. Stops the iteration if login fails. */
export function login(username: string, password = DEFAULT_PASSWORD): string {
  const res = http.post(`${BASE_URL}/api/login`, JSON.stringify({ username, password }), {
    headers: JSON_HEADERS,
    tags: { name: 'POST /api/login' },
  });
  const ok = check(res, { 'login: status 200': (r) => r.status === 200 });
  if (!ok) fail(`login failed for ${username}: ${res.status} ${res.body}`);
  return (res.json() as unknown as LoginResponse).token;
}

export function addToCart(token: string, productId: number, quantity = 1): Res {
  const res = http.post(`${BASE_URL}/api/cart`, JSON.stringify({ productId, quantity }), {
    headers: authHeaders(token),
    tags: { name: 'POST /api/cart' },
  });
  check(res, { 'add to cart: status 201': (r) => r.status === 201 });
  return res;
}

/** Places an order. Returns it, or null when the (flaky) payment step fails. */
export function checkout(token: string): Order | null {
  const res = http.post(`${BASE_URL}/api/orders`, null, {
    headers: authHeaders(token),
    tags: { name: 'POST /api/orders' },
  });
  const ok = check(res, { 'checkout: status 201': (r) => r.status === 201 });
  return ok ? (res.json() as unknown as Order) : null;
}

export function myOrders(token: string): Res {
  const res = http.get(`${BASE_URL}/api/orders`, { headers: authHeaders(token), tags: { name: 'GET /api/orders' } });
  check(res, { 'my orders: status 200': (r) => r.status === 200 });
  return res;
}

export function productsFrom(res: Res): Product[] {
  return (res.json() as unknown as ProductPage).products;
}
