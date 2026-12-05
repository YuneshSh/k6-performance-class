// Grow Shop: the demo API (and tiny web shop) that every lesson load tests.
//
// It is safe to hammer: it runs on your own machine, and some endpoints are
// deliberately slow, flaky or rate limited so you can see real bottlenecks.
//
//   node demo-api/server.js            -> http://localhost:3333
//   docker compose up api              -> the same, in Docker
//
// Plain Node.js, no dependencies. Settings come from environment variables:
//   PORT=3333  FLAKY_RATE=0.02  RATE_LIMIT=10  EXTRA_LATENCY_MS=0  REPORT_POOL_SIZE=2  ORDER_SCAN_MS=0.2
'use strict';

const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 3333);
const FLAKY_RATE = Number(process.env.FLAKY_RATE ?? 0.02);         // share of checkouts that fail with 500
const RATE_LIMIT = Number(process.env.RATE_LIMIT || 10);           // /api/inventory requests per second per client
const EXTRA_LATENCY_MS = Number(process.env.EXTRA_LATENCY_MS || 0); // add delay to every API call ("a slow release")
const REPORT_POOL_SIZE = Number(process.env.REPORT_POOL_SIZE || 2); // "database connections" for the sales report
const ORDER_SCAN_MS = Number(process.env.ORDER_SCAN_MS ?? 0.2);    // GET /api/orders cost per stored order (0 = "add the index")
const PUBLIC_DIR = path.join(__dirname, 'public');

// ---------------------------------------------------------------- data
const CATALOGUE = [
  ['Testing Handbook', 'books'], ['Clean Code', 'books'], ['Release It!', 'books'], ['The Phoenix Project', 'books'],
  ['USB-C Hub', 'electronics'], ['Noise-cancelling Headphones', 'electronics'], ['Mechanical Keyboard', 'electronics'], ['Webcam HD', 'electronics'],
  ['QA Hoodie', 'clothing'], ['Bug Hunter T-shirt', 'clothing'], ['Rain Jacket', 'clothing'], ['Running Socks', 'clothing'],
  ['Coffee Mug', 'home'], ['Desk Lamp', 'home'], ['Standing Mat', 'home'], ['Plant Pot', 'home'],
  ['Laptop Stand', 'electronics'], ['Monitor 27"', 'electronics'], ['Notebook A5', 'books'], ['Sticky Notes', 'home'],
  ['Water Bottle', 'home'], ['Backpack', 'clothing'], ['Cable Organiser', 'home'], ['Wireless Mouse', 'electronics'],
];
const products = CATALOGUE.map(([name, category], i) => ({
  id: i + 1,
  name,
  category,
  price: Math.round((5 + ((i * 37) % 120) + 0.99) * 100) / 100,
  stock: 20 + ((i * 13) % 80),
}));

// user1 .. user100, password "secret123" (the same users are in data/users.csv)
const users = new Map();
for (let i = 1; i <= 100; i++) {
  users.set(`user${i}`, { username: `user${i}`, email: `user${i}@grow.test`, password: 'secret123' });
}
const tokens = new Map();   // token -> username
const carts = new Map();    // username -> [{ productId, quantity }]
const orders = [];          // every order ever placed (no index on purpose, see GET /api/orders)
let nextOrderId = 1000;

// ---------------------------------------------------------------- metrics (Prometheus text format)
const BUCKETS = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10];
const requestCounts = new Map();  // "route|method|status" -> count
const durations = new Map();      // route -> { buckets: [], sum, count }
let inFlight = 0;

function observe(route, method, status, seconds) {
  const key = `${route}|${method}|${status}`;
  requestCounts.set(key, (requestCounts.get(key) || 0) + 1);
  let d = durations.get(route);
  if (!d) { d = { buckets: BUCKETS.map(() => 0), sum: 0, count: 0 }; durations.set(route, d); }
  BUCKETS.forEach((b, i) => { if (seconds <= b) d.buckets[i]++; });
  d.sum += seconds;
  d.count++;
}

function metricsText() {
  const lines = [
    '# HELP shop_http_requests_total Requests handled by the demo API.',
    '# TYPE shop_http_requests_total counter',
  ];
  for (const [key, n] of requestCounts) {
    const [route, method, status] = key.split('|');
    lines.push(`shop_http_requests_total{route="${route}",method="${method}",status="${status}"} ${n}`);
  }
  lines.push('# HELP shop_http_request_duration_seconds Server-side time per request.');
  lines.push('# TYPE shop_http_request_duration_seconds histogram');
  for (const [route, d] of durations) {
    BUCKETS.forEach((b, i) => lines.push(`shop_http_request_duration_seconds_bucket{route="${route}",le="${b}"} ${d.buckets[i]}`));
    lines.push(`shop_http_request_duration_seconds_bucket{route="${route}",le="+Inf"} ${d.count}`);
    lines.push(`shop_http_request_duration_seconds_sum{route="${route}"} ${d.sum}`);
    lines.push(`shop_http_request_duration_seconds_count{route="${route}"} ${d.count}`);
  }
  lines.push('# TYPE shop_in_flight_requests gauge', `shop_in_flight_requests ${inFlight}`);
  lines.push('# TYPE shop_report_queue_length gauge', `shop_report_queue_length ${reportQueue.length}`);
  lines.push('# TYPE shop_orders_total gauge', `shop_orders_total ${orders.length}`);
  lines.push('# TYPE shop_process_heap_bytes gauge', `shop_process_heap_bytes ${process.memoryUsage().heapUsed}`);
  return lines.join('\n') + '\n';
}

// ---------------------------------------------------------------- helpers
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const between = (min, max) => min + Math.random() * (max - min);

function send(res, status, body, headers = {}) {
  const json = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(json);
}

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return null; }
}

function currentUser(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  return tokens.get(token);
}

// "Hashing" a password costs real CPU time on a small thread pool, like bcrypt does.
const hashPassword = (password) =>
  new Promise((resolve, reject) =>
    crypto.pbkdf2(password, 'grow-salt', 100000, 32, 'sha256', (err, key) => (err ? reject(err) : resolve(key))));

// A tiny "connection pool": only REPORT_POOL_SIZE reports run at once, the rest wait in a queue.
const reportQueue = [];
let reportsRunning = 0;
async function withReportConnection(work) {
  if (reportsRunning >= REPORT_POOL_SIZE) await new Promise((r) => reportQueue.push(r));
  reportsRunning++;
  try { return await work(); } finally {
    reportsRunning--;
    const next = reportQueue.shift();
    if (next) next();
  }
}

// Fixed-window rate limiter: RATE_LIMIT requests per second per client (token, or IP address).
const windows = new Map();
function rateLimited(clientId) {
  const second = Math.floor(Date.now() / 1000);
  const w = windows.get(clientId);
  if (!w || w.second !== second) { windows.set(clientId, { second, count: 1 }); return false; }
  w.count++;
  return w.count > RATE_LIMIT;
}

// ---------------------------------------------------------------- routes
// Each route: [method, pattern, name used in metrics, handler]
const routes = [
  ['GET', /^\/health$/, '/health', async (req, res) => send(res, 200, { status: 'ok', uptimeSeconds: Math.round(process.uptime()) })],

  // FAST: an in-memory list, 5 to 15 ms
  ['GET', /^\/api\/products$/, '/api/products', async (req, res, m, url) => {
    await sleep(between(5, 15));
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const category = url.searchParams.get('category');
    let list = products.filter((p) => (!category || p.category === category) && (!q || p.name.toLowerCase().includes(q)));
    const limit = Math.min(Number(url.searchParams.get('limit') || 50), 50);
    const page = Math.max(Number(url.searchParams.get('page') || 1), 1);
    const total = list.length;
    list = list.slice((page - 1) * limit, page * limit);
    send(res, 200, { total, page, limit, products: list });
  }],

  ['GET', /^\/api\/products\/(\d+)$/, '/api/products/:id', async (req, res, m) => {
    await sleep(between(5, 15));
    const product = products.find((p) => p.id === Number(m[1]));
    product ? send(res, 200, product) : send(res, 404, { error: 'product not found' });
  }],

  // CPU HEAVY: blocks the event loop for a few ms, so many searches slow down EVERY endpoint
  ['GET', /^\/api\/search$/, '/api/search', async (req, res, m, url) => {
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const end = Date.now() + 4;
    let score = 0;
    while (Date.now() < end) score += Math.sqrt(Math.random());
    send(res, 200, { q, results: products.filter((p) => p.name.toLowerCase().includes(q)), score: Math.round(score) });
  }],

  // SLOW on demand: /api/slow?ms=800
  ['GET', /^\/api\/slow$/, '/api/slow', async (req, res, m, url) => {
    const ms = Math.min(Number(url.searchParams.get('ms') || 500), 10000);
    await sleep(ms);
    send(res, 200, { sleptMs: ms });
  }],

  ['POST', /^\/api\/users$/, '/api/users', async (req, res) => {
    const body = await readJson(req);
    if (!body || !body.username || !body.password || !body.email) return send(res, 400, { error: 'username, email and password are required' });
    if (users.has(body.username)) return send(res, 409, { error: 'username already taken' });
    await hashPassword(body.password);
    users.set(body.username, { username: body.username, email: body.email, password: body.password });
    send(res, 201, { username: body.username, email: body.email });
  }],

  // CPU BOUND: password hashing (~15 ms of CPU) on a 4-thread pool
  ['POST', /^\/api\/login$/, '/api/login', async (req, res) => {
    const body = await readJson(req);
    if (!body) return send(res, 400, { error: 'invalid JSON' });
    const user = users.get(body.username);
    await hashPassword(String(body.password || ''));
    if (!user || user.password !== body.password) return send(res, 401, { error: 'invalid username or password' });
    const token = crypto.randomBytes(16).toString('hex');
    tokens.set(token, user.username);
    send(res, 200, { token, username: user.username });
  }],

  ['GET', /^\/api\/me$/, '/api/me', async (req, res) => {
    const username = currentUser(req);
    if (!username) return send(res, 401, { error: 'login required' });
    const { password, ...user } = users.get(username);
    send(res, 200, user);
  }],

  ['GET', /^\/api\/cart$/, '/api/cart', async (req, res) => {
    const username = currentUser(req);
    if (!username) return send(res, 401, { error: 'login required' });
    await sleep(between(5, 15));
    send(res, 200, { items: carts.get(username) || [] });
  }],

  ['POST', /^\/api\/cart$/, '/api/cart', async (req, res) => {
    const username = currentUser(req);
    if (!username) return send(res, 401, { error: 'login required' });
    const body = await readJson(req);
    const product = body && products.find((p) => p.id === Number(body.productId));
    if (!product) return send(res, 400, { error: 'unknown productId' });
    await sleep(between(10, 25));
    const items = carts.get(username) || [];
    items.push({ productId: product.id, quantity: Number(body.quantity || 1) });
    carts.set(username, items);
    send(res, 201, { items });
  }],

  // SLOW + FLAKY: 80 to 250 ms, and FLAKY_RATE of checkouts fail with 500
  ['POST', /^\/api\/orders$/, '/api/orders', async (req, res) => {
    const username = currentUser(req);
    if (!username) return send(res, 401, { error: 'login required' });
    const items = carts.get(username) || [];
    if (items.length === 0) return send(res, 400, { error: 'cart is empty' });
    await sleep(between(80, 250));
    if (Math.random() < FLAKY_RATE) return send(res, 500, { error: 'payment provider timeout' });
    const total = items.reduce((sum, i) => sum + products.find((p) => p.id === i.productId).price * i.quantity, 0);
    const order = { id: nextOrderId++, username, items, total: Math.round(total * 100) / 100, status: 'PAID', createdAt: new Date().toISOString() };
    orders.push(order);
    carts.set(username, []);
    send(res, 201, order);
  }],

  // GETS SLOWER OVER TIME: scans every order ever placed (a "missing index"). A soak test finds this.
  ['GET', /^\/api\/orders$/, '/api/orders', async (req, res) => {
    const username = currentUser(req);
    if (!username) return send(res, 401, { error: 'login required' });
    const mine = orders.filter((o) => o.username === username);
    // a full table scan: 0.2 ms per order in the table, whoever placed it
    await sleep(Math.min(orders.length * ORDER_SCAN_MS, 5000));
    send(res, 200, { orders: mine });
  }],

  ['GET', /^\/api\/orders\/(\d+)$/, '/api/orders/:id', async (req, res, m) => {
    const username = currentUser(req);
    if (!username) return send(res, 401, { error: 'login required' });
    const order = orders.find((o) => o.id === Number(m[1]) && o.username === username);
    order ? send(res, 200, order) : send(res, 404, { error: 'order not found' });
  }],

  // LIMITED POOL: 150 ms per report, only REPORT_POOL_SIZE at a time. More users = longer queue.
  ['GET', /^\/api\/reports\/sales$/, '/api/reports/sales', async (req, res) => {
    const queuedAt = Date.now();
    const report = await withReportConnection(async () => {
      await sleep(150);
      return { orders: orders.length, revenue: Math.round(orders.reduce((s, o) => s + o.total, 0) * 100) / 100 };
    });
    send(res, 200, { ...report, waitedMs: Date.now() - queuedAt - 150 });
  }],

  // RATE LIMITED: RATE_LIMIT requests per second per client, then 429 + Retry-After
  ['GET', /^\/api\/inventory\/(\d+)$/, '/api/inventory/:id', async (req, res, m) => {
    const clientId = currentUser(req) || req.socket.remoteAddress;
    if (rateLimited(clientId)) return send(res, 429, { error: 'too many requests' }, { 'Retry-After': '1' });
    const product = products.find((p) => p.id === Number(m[1]));
    product ? send(res, 200, { productId: product.id, stock: product.stock }) : send(res, 404, { error: 'product not found' });
  }],

  ['POST', /^\/api\/admin\/reset$/, '/api/admin/reset', async (req, res) => {
    orders.length = 0; carts.clear(); tokens.clear();
    send(res, 200, { reset: true });
  }],
];

const STATIC = { '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js', '/style.css': 'style.css' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/metrics') {
    res.writeHead(200, { 'Content-Type': 'text/plain; version=0.0.4' });
    return res.end(metricsText());
  }
  if (req.method === 'GET' && STATIC[url.pathname]) {
    const file = STATIC[url.pathname];
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] });
    return res.end(fs.readFileSync(path.join(PUBLIC_DIR, file)));
  }

  const started = process.hrtime.bigint();
  let routeName = 'unknown';
  inFlight++;
  res.on('finish', () => {
    inFlight--;
    observe(routeName, req.method, res.statusCode, Number(process.hrtime.bigint() - started) / 1e9);
  });

  try {
    for (const [method, pattern, name, handler] of routes) {
      const m = url.pathname.match(pattern);
      if (m && method === req.method) {
        routeName = name;
        if (EXTRA_LATENCY_MS && name.startsWith('/api')) await sleep(EXTRA_LATENCY_MS);
        return await handler(req, res, m, url);
      }
    }
    send(res, 404, { error: `no route for ${req.method} ${url.pathname}` });
  } catch (err) {
    console.error(err);
    if (!res.headersSent) send(res, 500, { error: 'internal error' });
  }
});

server.keepAliveTimeout = 65000;
server.listen(PORT, () => {
  console.log(`Grow Shop demo API on http://localhost:${PORT}  (flaky rate ${FLAKY_RATE}, rate limit ${RATE_LIMIT}/s, report pool ${REPORT_POOL_SIZE})`);
});
process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT', () => server.close(() => process.exit(0)));
