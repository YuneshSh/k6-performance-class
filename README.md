# Performance Testing with k6 Class

Runnable, heavily commented **k6** lessons in **TypeScript**. You learn performance testing the way it is done at work: write a script, put load on a system, read p95 and error rates, find the bottleneck, watch it live in Grafana, and gate releases in CI.

Every script runs against **Grow Shop**, a small demo API that ships with the repo. It is safe to hammer (it runs on your own machine), and it is built to misbehave in realistic ways: one endpoint has a tiny connection pool, one burns CPU, one is flaky, one is rate limited, and one gets slower every hour. Never load test a website you do not own.

---

## Quick start

You need **[k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) 2.x** and **Node.js 20+**. Docker is optional (lesson 12).

```bash
git clone https://github.com/YuneshSh/k6-performance-class.git
cd k6-performance-class
npm install                     # only TypeScript types for your editor and `npm run typecheck`

npm run api                     # terminal 1: the demo API on http://localhost:3333

k6 run lessons/00-first-test/smoke.ts               # terminal 2: your first test
k6 run lessons/03-thresholds/thresholds.ts          # pass/fail with thresholds
SHOW_FAILURE=1 k6 run lessons/03-thresholds/thresholds.ts   # ...and see one fail (exit code 99)
k6 run --vus 20 --duration 30s lessons/01-script-anatomy/vus-and-iterations.ts

bash scripts/run-lessons.sh                          # every lesson, like CI does
npm run typecheck                                    # type-check all scripts
```

Install k6: `brew install k6` (macOS), `winget install k6 --source winget` (Windows), or see the [install guide](https://grafana.com/docs/k6/latest/set-up/install-k6/) for Linux and Docker. k6 runs `.ts` files directly; there is no build step.

**The lab with live dashboards** (lesson 12):

```bash
docker compose up -d                                 # API + Prometheus + Grafana
./scripts/k6-grafana.sh lessons/12-dashboards/live-dashboard.ts
open http://localhost:3000                           # dashboard "k6 load test + Grow Shop API"
```

---

## Project structure

```
├── demo-api/                    # GROW SHOP: the system under test (Node.js, no dependencies)
│   ├── server.js                #   the API, its planted bottlenecks, and /metrics for Prometheus
│   ├── public/                  #   a tiny web shop for the browser module (lesson 13)
│   └── Dockerfile
├── lib/                         # code shared by the lessons (lesson 14)
│   ├── config.ts                #   BASE_URL and other settings from env variables
│   ├── api.ts                   #   a typed client: login(), listProducts(), checkout() ...
│   ├── journeys.ts              #   user journeys: browse(), buy(), shopperMix()
│   ├── slo.ts                   #   SLOs as reusable thresholds
│   ├── helpers.ts, types.ts     #   think time, random data, response types
├── data/                        # users.csv, search-terms.json (lesson 07)
├── lessons/NN-topic/*.ts        # ONE FOLDER PER LESSON, every file runs on its own
├── docker-compose.yml           # api + prometheus + grafana (+ k6 in a container)
├── prometheus/, grafana/        # lab config and the provisioned dashboard
├── scripts/
│   ├── run-lessons.sh           #   run all (or some) lessons and report pass/fail
│   ├── k6-grafana.sh            #   run any script with metrics going to Prometheus
│   └── build-dashboard.py       #   generates the Grafana dashboard JSON
├── .github/workflows/k6.yml     # CI: performance gate + every lesson + the Grafana lab
├── reports/                     # summaries and HTML reports land here (git-ignored)
└── docs/video-scripts/          # a narration script for an explainer video per lesson
```

### What a k6 script looks like

```ts
import http from 'k6/http';
import { check, sleep } from 'k6';
import type { Options } from 'k6/options';

export const options: Options = {
  stages: [
    { duration: '30s', target: 20 },   // ramp up to 20 virtual users
    { duration: '1m', target: 20 },    // stay there
    { duration: '10s', target: 0 },    // ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<300'],  // 95% of requests under 300 ms...
    http_req_failed: ['rate<0.01'],    // ...and under 1% errors, or the test FAILS
  },
};

export default function (): void {     // what every virtual user does, in a loop
  const res = http.get('http://localhost:3333/api/products');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);                            // think time
}
```

## The demo API (Grow Shop)

| Endpoint | Behaviour | Teaches |
|----------|-----------|---------|
| `GET /health` | `{"status":"ok"}` | smoke tests |
| `GET /api/products?category=&q=&page=&limit=` | fast, 5 to 15 ms | a healthy endpoint |
| `GET /api/products/:id` | fast; 404 when missing | URL grouping with `name` tags |
| `GET /api/search?q=` | burns ~4 ms of CPU per call, which slows **every** endpoint | CPU-bound limits, breakpoint test |
| `GET /api/slow?ms=500` | waits as long as you ask (max 10 s) | percentiles, open vs closed model |
| `POST /api/users` | sign up; **409** if the username exists | unique test data |
| `POST /api/login` | password hashing, ~15 ms of CPU per call | auth strategy, CPU saturation |
| `GET /api/me` | needs `Authorization: Bearer <token>` | auth |
| `GET/POST /api/cart` | per-user cart | correlation |
| `POST /api/orders` | 80 to 250 ms; **2% fail with 500** | error rates, error budgets |
| `GET /api/orders` | scans the whole order table: **slower with every order placed** | soak tests |
| `GET /api/orders/:id` | one order | correlation |
| `GET /api/reports/sales` | 150 ms, only **2 run at once**, the rest queue | connection-pool bottleneck |
| `GET /api/inventory/:id` | **10 requests/s per client**, then 429 + `Retry-After` | rate limits |
| `POST /api/admin/reset` | clears orders, carts and tokens | repeatable tests |
| `GET /metrics` | the API's own Prometheus metrics | server-side monitoring |
| `GET /` | a small web shop (login, products, cart, checkout) | browser module |

Users: `user1` to `user100`, password `secret123`. Settings (env variables): `PORT=3333`, `FLAKY_RATE=0.02`, `RATE_LIMIT=10`, `REPORT_POOL_SIZE=2`, `ORDER_SCAN_MS=0.2`, `EXTRA_LATENCY_MS=0`. Try fixing a bottleneck (`REPORT_POOL_SIZE=10 npm run api`) and run the same test again: that is a performance engineer's daily loop.

## Lesson map

| # | Lesson | Scripts | Video script |
|---|--------|---------|--------------|
| 00 | What performance testing is, and your first test | [`smoke.ts`](lessons/00-first-test/smoke.ts) | [00](docs/video-scripts/00-first-test.md) |
| 01 | Anatomy of a k6 script | [`lifecycle.ts`](lessons/01-script-anatomy/lifecycle.ts), [`vus-and-iterations.ts`](lessons/01-script-anatomy/vus-and-iterations.ts) | [01](docs/video-scripts/01-script-anatomy.md) |
| 02 | HTTP requests and checks | [`http-requests.ts`](lessons/02-http-and-checks/http-requests.ts) | [02](docs/video-scripts/02-http-and-checks.md) |
| 03 | Thresholds: pass or fail | [`thresholds.ts`](lessons/03-thresholds/thresholds.ts) | [03](docs/video-scripts/03-thresholds.md) |
| 04 | Reading results: p90, p95, p99 | [`percentiles.ts`](lessons/04-reading-results/percentiles.ts), [`custom-summary.ts`](lessons/04-reading-results/custom-summary.ts) | [04](docs/video-scripts/04-reading-results.md) |
| 05 | Test types: smoke, load, stress, spike, soak, breakpoint | [`05-test-types/`](lessons/05-test-types) | [05](docs/video-scripts/05-test-types.md) |
| 06 | Scenarios and executors | [`scenarios.ts`](lessons/06-scenarios-executors/scenarios.ts), [`open-vs-closed.ts`](lessons/06-scenarios-executors/open-vs-closed.ts), [`executors.ts`](lessons/06-scenarios-executors/executors.ts) | [06](docs/video-scripts/06-scenarios-executors.md) |
| 07 | Test data | [`shared-array.ts`](lessons/07-test-data/shared-array.ts), [`csv-module.ts`](lessons/07-test-data/csv-module.ts), [`unique-data.ts`](lessons/07-test-data/unique-data.ts) | [07](docs/video-scripts/07-test-data.md) |
| 08 | Auth and correlation | [`login-once.ts`](lessons/08-auth-correlation/login-once.ts), [`correlation.ts`](lessons/08-auth-correlation/correlation.ts) | [08](docs/video-scripts/08-auth-correlation.md) |
| 09 | Tags, groups and custom metrics | [`tags-and-groups.ts`](lessons/09-tags-groups-metrics/tags-and-groups.ts), [`custom-metrics.ts`](lessons/09-tags-groups-metrics/custom-metrics.ts) | [09](docs/video-scripts/09-tags-groups-metrics.md) |
| 10 | Realistic user journeys: think time and pacing | [`realistic-journey.ts`](lessons/10-user-journeys/realistic-journey.ts), [`pacing.ts`](lessons/10-user-journeys/pacing.ts) | [10](docs/video-scripts/10-user-journeys.md) |
| 11 | Finding bottlenecks | [`find-the-bottleneck.ts`](lessons/11-bottlenecks/find-the-bottleneck.ts), [`rate-limits.ts`](lessons/11-bottlenecks/rate-limits.ts), [`flaky-endpoint.ts`](lessons/11-bottlenecks/flaky-endpoint.ts) | [11](docs/video-scripts/11-bottlenecks.md) |
| 12 | Live dashboards: Grafana and the HTML report | [`live-dashboard.ts`](lessons/12-dashboards/live-dashboard.ts), [`docker-compose.yml`](docker-compose.yml) | [12](docs/video-scripts/12-dashboards.md) |
| 13 | Browser module: front-end performance | [`browser-test.ts`](lessons/13-browser/browser-test.ts), [`hybrid.ts`](lessons/13-browser/hybrid.ts) | [13](docs/video-scripts/13-browser.md) |
| 14 | Config and environments | [`environments.ts`](lessons/14-config-environments/environments.ts), [`options-file.ts`](lessons/14-config-environments/options-file.ts), [`lib/`](lib) | [14](docs/video-scripts/14-config-environments.md) |
| 15 | CI with GitHub Actions | [`ci-smoke.ts`](lessons/15-ci/ci-smoke.ts), [`k6.yml`](.github/workflows/k6.yml) | [15](docs/video-scripts/15-ci.md) |

---

## Interview questions & answers

### General

**What is performance testing?**
Testing how fast, stable and scalable a system is under a given load: response times, throughput, error rate and resource use when many users act at once. Functional tests ask "does it work?", performance tests ask "does it still work, fast enough, for this many users, for this long?"

**What is the difference between load testing and performance testing?**
Performance testing is the umbrella term. Load testing is one type of it: the system under its expected, normal load. Stress, spike, soak and breakpoint tests are the other common types (lesson 05).

**Why k6?**
Tests are code (JavaScript or TypeScript), so they live in Git, get reviewed and run in CI like any other test. It is a single fast binary written in Go, uses little memory per virtual user, has built-in thresholds for pass/fail, many outputs (Prometheus, Grafana Cloud, InfluxDB, JSON) and a browser module. JMeter is GUI-first and XML-based; Gatling uses Scala, Java or Kotlin; Locust uses Python.

**Which numbers matter most in a performance test?**
Response time percentiles (p95, p99), throughput (requests or iterations per second), error rate, and the load level at which they were measured (VUs or arrival rate). On the server side: CPU, memory, connection pools, queue lengths and database time. A response time without its load level means nothing.

**What is an SLA, an SLO and an SLI?**
An SLI is a measurement (p95 latency of checkout). An SLO is the internal goal for it (p95 under 300 ms, 99.9% of requests succeed). An SLA is a contract with customers, usually looser than the SLO, with consequences if broken. In k6, SLOs become thresholds.

**When in a project should performance testing start?**
As early as possible: small smoke and load tests in CI on every change (shift left), bigger load, stress and soak tests before releases in a production-like environment, and monitoring in production (shift right). Finding a design bottleneck a week before go-live is the expensive way.

### What performance testing is, and your first test (00)

**What is a smoke test in performance testing?**
A test with minimal load (1 or 2 VUs, a few iterations) that proves the script works and the system responds. Run it after every script change and before every bigger test, so a broken script does not waste a one-hour load test.

**What is a virtual user (VU)?**
An independent loop that runs your default function over and over, with its own cookies, connections and variables. It simulates one user, or one client, sending requests. k6 runs many VUs in parallel in one process.

**What is the difference between a check and an assertion in other test tools?**
A k6 check records pass or fail but does NOT stop the test: one failed request among 10,000 should not end a load test. Checks show up as a pass rate in the summary, and you turn that into pass/fail with a threshold on the `checks` metric.

**What does `k6 run script.ts` print at the end?**
The end-of-test summary: thresholds (pass/fail), checks, HTTP metrics (`http_req_duration` with avg, min, med, max, p90, p95; `http_req_failed`; `http_reqs`), execution metrics (`iterations`, `vus`) and network bytes sent and received.

**Can you load test any website?**
No. Only systems you own or have written permission to test. A load test against someone else's site looks exactly like a denial-of-service attack. That is why this course ships its own demo API.

### Anatomy of a k6 script (01)

**What are the stages of a k6 test's life cycle?**
Init (top-level code, once per VU: imports, options, reading files), setup() (once, before the load, returns data to every VU), the default function (the VU code, in a loop) and teardown() (once, after the load, gets the setup data). handleSummary() runs at the very end.

**Why can't you make HTTP requests in the init stage?**
Init code runs for every VU while k6 is preparing the test, before the load starts, and also when k6 only reads your options. Requests there would hit the system many times outside the measured test. Use setup() for one-time requests.

**What is the difference between `vus`, `iterations` and `duration`?**
`vus` is how many users run in parallel. `iterations` is how many times the default function runs in total. `duration` is how long the test runs. With `vus: 10, duration: '1m'` each VU loops for a minute; with `vus: 10, iterations: 100` they share 100 iterations.

**How do you ramp users up and down?**
With `stages`: a list of `{ duration, target }` steps. k6 moves the VU count linearly to each target. From the command line: `--stage 30s:20,1m:20,10s:0`.

**How do you share data from setup() with VUs?**
Return it from setup(); k6 passes a copy to the default function and teardown() as their first argument. It is serialised to JSON, so only data (no functions or class instances), and every VU gets its own copy.

**Do VUs share variables?**
No. Each VU runs its own copy of the script, so a module-level variable is per VU. That is useful (a token per VU, lesson 08). To share read-only data use SharedArray; there is no shared writable state.

### HTTP requests and checks (02)

**How do you send a POST request with a JSON body in k6?**
`http.post(url, JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })`. The third argument (params) also takes tags, timeout, cookies, auth and a responseCallback.

**How do you read a JSON response?**
`res.json()` parses the whole body; `res.json('items.0.id')` reads one value with a path. In TypeScript cast it to an interface (`res.json() as unknown as ProductPage`) to get autocomplete and type checks.

**What does `http.batch()` do?**
Sends several requests in parallel from one VU and waits for all of them, like a browser loading a page's resources at once. It returns the responses in the same order.

**What is in `res.timings`?**
`blocked` (waiting for a free connection), `connecting` (TCP), `tls_handshaking`, `sending`, `waiting` (time to first byte: the server's work), `receiving` (downloading the body) and `duration` (sending + waiting + receiving). `waiting` is the one to look at for slow servers.

**When is a request counted as failed?**
By default when the status is 400 or above, or there was no response at all (status 0: timeout, refused connection). It shows in `http_req_failed`. If a 401 or 429 is the expected answer, mark it with `responseCallback: http.expectedStatuses(401)` so it does not count as a failure.

**What is the default request timeout?**
60 seconds. Set a lower one with `timeout: '5s'` in the params: a real user does not wait a minute, and long timeouts hide problems.

### Thresholds: pass or fail (03)

**What is a threshold?**
A pass/fail rule on a metric for the whole test, like `http_req_duration: ['p(95)<300']`. If any threshold fails, k6 marks it in the summary and exits with code 99, which fails a CI job.

**What is the difference between checks and thresholds?**
Checks validate single responses and never stop or fail the test by themselves. Thresholds judge aggregated metrics for the whole test and decide pass or fail. A common pattern combines them: `checks: ['rate>0.99']`.

**How do you set a threshold for only one endpoint?**
Use a tag filter on the metric: `'http_req_duration{name:GET /api/products/:id}': ['p(95)<100']`. Any tag works: name, method, status, scenario, group or your own tags.

**What does abortOnFail do?**
Stops the test as soon as the threshold fails, instead of running to the end. Use `delayAbortEval` so it does not abort on the first noisy seconds. Good for breakpoint tests and CI, where there is no point continuing a clearly broken run.

**What exit code does k6 return?**
0 when everything passed, 99 when a threshold failed, other non-zero codes for script errors, aborted tests and invalid configuration. CI tools treat any non-zero code as a failed step.

**Which thresholds would you put on a typical API test?**
`http_req_failed: ['rate<0.01']`, `http_req_duration: ['p(95)<300', 'p(99)<1000']` (numbers from your SLOs), `checks: ['rate>0.99']`, and tighter per-endpoint thresholds for critical calls like login and checkout.

### Reading results: p90, p95, p99 (04)

**What does p95 = 300 ms mean?**
95% of requests took 300 ms or less, and 5% took longer. It describes what almost every user experiences, and unlike the average it is not pulled around by a few extreme values.

**Why not use the average response time?**
Response times are skewed: most are fast, a few are very slow. The average sits somewhere in between and describes no real request. In lesson 04 the average is about 126 ms, while 92% of requests take 50 ms and 8% take a full second.

**Why does p99 matter if it is only 1% of requests?**
A page makes many requests, and a user makes many clicks, so most users hit the p99 sometimes. The slowest requests are often your most valuable users (big carts, long histories). And the tail is where queues and timeouts first show up.

**What is throughput, and how is it different from response time?**
Throughput is work done per second (requests/s or iterations/s). Response time is how long each piece takes. A healthy system keeps response time flat while throughput grows with load; when throughput stops growing and response time climbs, it is saturated.

**What is `http_req_duration` made of, and what does it not include?**
Sending, waiting (server time) and receiving. It does not include DNS lookups, waiting for a connection or TCP/TLS setup; those are in `http_req_blocked`, `http_req_connecting` and `http_req_tls_handshaking`. `iteration_duration` is the whole loop including think time.

**How do you save k6 results?**
`handleSummary()` to write a custom JSON, Markdown or HTML summary; `--out json=file.json` or `--out csv=file.csv` for every data point; `K6_WEB_DASHBOARD_EXPORT=report.html` for a single-file HTML report; or stream to Prometheus, InfluxDB or Grafana Cloud (lesson 12).

### Test types: smoke, load, stress, spike, soak, breakpoint (05)

**Name the main types of performance tests.**
Smoke (minimal load, does it work), load (expected normal traffic), stress (above normal, how does it degrade), spike (sudden jump), soak or endurance (normal load for hours), and breakpoint or capacity (increase until it breaks). They often share one script and differ only in the load shape.

**What does a soak test find that a load test does not?**
Problems that grow with time: memory leaks, connections that are never returned, growing tables without indexes, filling disks and logs, caches that never expire, tokens that expire mid-test. In lesson 05 the orders list gets slower with every order placed, which a 1-minute test never notices.

**What is the difference between a stress test and a spike test?**
A stress test raises the load gradually above normal to see how the system degrades and where. A spike test jumps to a very high load in seconds, to test autoscaling, queues and recovery when traffic arrives all at once.

**How do you decide the load for a load test?**
From production data: peak concurrent users or requests per second from analytics, logs or APM, plus expected growth (say +30% for a sale). Then translate it into VUs (with think time) or an arrival rate. Without production data, use business estimates and say so in the report.

**What is a breakpoint test and when do you NOT run it?**
Increasing load until the system breaks, to find its real capacity. Never against production or shared environments, and usually only after the system passes its load test. Use thresholds with abortOnFail to stop at the breaking point.

**What should happen after a stress test ends?**
The system should recover by itself: response times and error rates go back to normal once the load drops, without restarts. A system that stays slow after the spike has a resource leak or a stuck queue.

### Scenarios and executors (06)

**What is a scenario in k6?**
A named workload inside one test with its own executor (load shape), start time, function to run (`exec`), tags and env. Several scenarios run in parallel, so one test can mix visitors, buyers and back-office reports.

**What is an executor?**
The engine that schedules VUs and iterations for a scenario. There are seven: shared-iterations, per-vu-iterations, constant-vus, ramping-vus, constant-arrival-rate, ramping-arrival-rate and externally-controlled.

**What is the difference between an open and a closed model?**
In a closed model (constant-vus, ramping-vus) a VU starts its next iteration only after the previous one finished, so a slow system receives fewer requests. In an open model (arrival-rate executors) iterations start at a fixed rate no matter how slow responses are, like real users arriving. The open model shows queueing, which is what happens in production.

**What are dropped_iterations?**
In an arrival-rate scenario, iterations k6 could not start because all VUs were busy and `maxVUs` was reached. They mean the load you asked for was not generated: raise `maxVUs`, or accept that the system is too slow for that rate.

**When would you use shared-iterations vs per-vu-iterations?**
shared-iterations: a fixed amount of work done as fast as possible (create 1,000 test users). per-vu-iterations: each VU must do exactly N iterations (each user places 3 orders).

**How do you run only one scenario of a test?**
`k6 run --scenario buyers script.ts`, or several with a comma-separated list.

### Test data (07)

**Why use SharedArray?**
Every VU runs the init code, so a data file opened normally is loaded once per VU: 500 VUs times a 20 MB file is 10 GB of memory. SharedArray loads it once and shares one read-only copy with all VUs.

**How do you read a CSV file in k6?**
For simple files, `open()` and split lines inside a SharedArray. For real CSV (quotes, commas in values) use the CSV module: open the file with `k6/experimental/fs` and `csv.parse()` from `k6/experimental/csv`, which returns a SharedArray.

**How do you give each VU a different user?**
Index the data by `exec.vu.idInTest` (unique per VU) for one user per VU, or by `exec.scenario.iterationInTest` (unique across the whole scenario) for one row per iteration. Random picks are fine when it does not matter if two VUs share a row.

**Why does unique data matter in load tests?**
Duplicate sign-ups, emails or order numbers cause 409 or validation errors that look like performance problems but are test bugs. Reusing the same user from 100 VUs also hits one cached row and one lock, which hides or creates bottlenecks that real traffic would not have.

**Where can `open()` be used?**
Only in the init stage (top-level code). Paths are relative to the script file. It cannot run in setup() or the default function.

**How do you prepare and clean up test data?**
Create it in setup() (or before the test with an API or SQL script), pass ids to VUs, and remove it in teardown(). For large data sets, generate files in advance. Keep production-like volumes: an empty database is always fast.

### Auth and correlation (08)

**Where should virtual users log in?**
Usually once per VU (first iteration, token kept in a module variable): realistic, and the login endpoint gets a fair share of load. Login in setup() when you only test other endpoints and one shared user is acceptable. Login every iteration only when testing the login itself.

**What is correlation?**
Extracting a dynamic value from one response (a token, session id, order id, CSRF token) and using it in later requests. Recorded scripts contain hard-coded values that only worked once, so you replace them with extracted ones.

**How do you extract values from responses in k6?**
`res.json('path.to.value')` for JSON, `res.html().find(selector).attr('value')` for HTML, a regex on `res.body` or `res.headers` for anything else. Check that the value exists, and fail the iteration with `fail()` if it does not.

**Why is login often a bottleneck?**
Passwords are hashed with deliberately slow algorithms (bcrypt, argon2, PBKDF2) that use a lot of CPU. A test that logs in every iteration mostly measures password hashing. In the demo API each login costs about 15 ms of CPU, and in the stress test it is the first endpoint to slow down.

**How do you handle tokens that expire during a long test?**
Store the token with its expiry time per VU, and log in again (or call refresh) when it is about to expire. Soak tests often find bugs here.

**How do you keep secrets out of test scripts?**
Pass them as environment variables (`-e PASSWORD=...` or CI secrets) or with k6 secret sources (`--secret-source`, read with `k6/secrets`), never commit them. Mask sensitive headers in debug output with `--http-debug-redact`.

### Tags, groups and custom metrics (09)

**What are tags in k6?**
Key-value labels on every metric sample. k6 adds system tags (method, status, url, name, group, scenario, expected_response); you can add your own per request, per scenario or for the whole test. Thresholds and dashboards filter and split metrics by tag.

**Why do you need the `name` tag for URLs with ids?**
`/api/products/1` and `/api/products/2` are different URLs, so each id becomes its own line in results and its own time series in Prometheus. Setting `name: 'GET /api/products/:id'` (or using `http.url` template literals) groups them into one.

**What is a group?**
A named block of requests, like a step of a journey (`group('checkout', ...)`). Requests inside get a `group` tag, and k6 records `group_duration` for the whole block. Useful for end-to-end step timings.

**What custom metric types does k6 have?**
Counter (sum: orders placed), Gauge (last value: queue length), Rate (percentage of true values: checkout success rate) and Trend (statistics with percentiles: time of a business transaction). All four can have thresholds.

**Give an example of a business metric in a load test.**
Orders placed per minute, checkout success rate, revenue processed, or end-to-end checkout time from login to payment. They show whether the business still works under load, not just whether HTTP calls return.

**What is the cost of too many tags?**
Every unique combination of tag values becomes a separate time series. Unbounded values (user ids, raw URLs, timestamps) can blow up memory in k6 and in Prometheus. Keep tag values to a small, fixed set.

### Realistic user journeys: think time and pacing (10)

**What is think time and why add it?**
Pauses between actions (`sleep()`), the time a real user spends reading or typing. Without it, each VU sends requests back to back, so 20 VUs produce the traffic of hundreds of real users, and the VU count in your report is misleading.

**What is pacing?**
Controlling how often a whole journey starts, for example once every 10 seconds per user, so throughput stays steady even when responses slow down. In k6 the clean way is an arrival-rate executor; the manual way is sleeping for what is left of the interval.

**How do you build a realistic workload model?**
From production data: which journeys users take and in what mix (80% browse, 15% search, 5% buy), how long they pause, peak traffic per hour, and data variety (different users and products). Analytics, access logs and APM tools give these numbers.

**What is Little's Law and how does it help?**
Concurrent users = arrival rate x time each user spends in the system. If 10 users arrive per second and each session lasts 30 s, there are about 300 concurrent users. It converts between "users" and "requests per second" when planning load.

**Should a load test have random data and timings?**
Yes, within limits: random think time and data avoid unrealistic patterns (every VU hitting the same cache line at the same second). Keep the mix and ranges fixed so runs are comparable.

**How do VUs relate to real users?**
One VU can represent one user (with realistic think time), or one client sending traffic (without). Saying "the system supports 1,000 users" only means something together with the journey and think time used.

### Finding bottlenecks (11)

**What is a bottleneck?**
The one resource that limits the whole system's throughput: CPU, memory, a thread or connection pool, a lock, a slow query, a downstream service, or a rate limit. Adding load beyond it only makes the queue in front of it longer.

**How do you find a bottleneck with a load test?**
Increase load in steps and watch per-endpoint response times (with name tags) and throughput. The endpoint whose p95 climbs first, while others stay flat, points at the bottleneck. Then confirm with server-side metrics (CPU, pool usage, queue length, slow query logs) to find the cause.

**What does it mean when response time rises but throughput stays flat?**
The system is saturated: it is already doing as much work per second as it can, and extra requests wait in a queue. That is the knee of the curve and the practical capacity limit.

**What does an HTTP 429 mean in a load test?**
Too Many Requests: a rate limiter rejected the call. Decide whether the limit is what you test (then 429s are expected, mark them with expectedStatuses and count them) or in your way (then respect Retry-After, or ask for a higher limit for test clients). Never ignore them; they hide real capacity.

**What does status 0 mean in k6?**
No HTTP response at all: a timeout, a refused or reset connection, or a DNS error. `res.error` and `res.error_code` tell you which. Status 0 under load often means the server or a load balancer ran out of connections.

**How do you tell if errors are caused by load?**
Compare the error rate at different load levels. A constant 2% at every level is a functional bug; an error rate that grows with load (0% at 10 VUs, 15% at 100) is a capacity problem.

### Live dashboards: Grafana and the HTML report (12)

**Why watch a test live instead of reading the summary?**
The summary aggregates the whole test, which hides when things changed. Live graphs show the moment response times climbed, at what load, and which endpoint and server resource moved with it. You can also stop a test that is clearly broken.

**How does k6 send metrics to Prometheus?**
With the OpenTelemetry output (`--out opentelemetry`) pushing to Prometheus's OTLP receiver (`--web.enable-otlp-receiver`). The older Prometheus remote-write output still works but is deprecated. Grafana then queries Prometheus.

**What is the k6 web dashboard?**
A live dashboard built into k6: `K6_WEB_DASHBOARD=true k6 run ...` and open http://localhost:5665. `K6_WEB_DASHBOARD_EXPORT=report.html` saves a single-file HTML report at the end, good for attaching to tickets.

**Why look at server-side metrics too?**
k6 tells you WHAT users experience and WHERE (which endpoint). Server metrics (CPU, memory, pool usage, queue length, garbage collection, database time) tell you WHY. In lesson 12, the report queue length explains the slow report endpoint.

**How do you calculate p95 from a Prometheus histogram?**
`histogram_quantile(0.95, sum by (le) (rate(k6_http_req_duration_milliseconds_bucket[1m])))`. Add labels to the `by` clause (like `name`) to get one line per endpoint.

**How do you compare two test runs?**
Tag each run (a `testid` tag), keep the same script, data and environment, and compare the same metrics side by side: p95 per endpoint, throughput and error rate at the same load level. Change one thing at a time.

### Browser module: front-end performance (13)

**What is the k6 browser module?**
`k6/browser` drives a real Chromium from a k6 script, with an API similar to Playwright. It measures what users see: Core Web Vitals and page timings. A scenario becomes a browser test with `options: { browser: { type: 'chromium' } }`.

**What are Core Web Vitals?**
Google's user-experience metrics: LCP (Largest Contentful Paint, main content visible, good under 2.5 s), INP (Interaction to Next Paint, responsiveness, good under 200 ms) and CLS (Cumulative Layout Shift, visual stability, good under 0.1). k6 reports them as `browser_web_vital_*` metrics.

**Why not run the whole load test with browsers?**
Each browser VU is a full Chromium, using hundreds of MB of memory and a lot of CPU. A load generator can run thousands of HTTP VUs but only a few dozen browsers. Put the load on the API with HTTP VUs and add a few browser VUs.

**What is a hybrid test?**
HTTP scenarios generate the load while a small browser scenario measures the user experience at the same time. It answers "how does the page feel for a user during peak traffic?"

**How is the k6 browser module different from Playwright?**
Playwright is for functional end-to-end tests with a test runner, fixtures and many browsers. k6 browser is for performance: it reports Web Vitals as metrics, supports thresholds and scenarios, and can run alongside HTTP load in one test. Its API is similar and async.

### Config and environments (14)

**How do you run the same k6 script against different environments?**
Read settings from `__ENV` (`-e BASE_URL=...` or environment variables), often picking a profile from a JSON file by an `ENV_NAME`. Nothing environment-specific is hard-coded in the script.

**What is the order of precedence for k6 options?**
Command-line flags beat `K6_*` environment variables, which beat the script's exported `options`, which beat a `--config` JSON file. Default values come last.

**How do you reuse code between k6 scripts?**
Put it in modules (`lib/api.ts`, `lib/journeys.ts`, `lib/slo.ts`) and import them with relative paths including the `.ts` extension. Remote modules (jslib.k6.io) and npm packages bundled with a tool such as esbuild also work.

**Does k6 run on Node.js?**
No. k6 is written in Go and runs JavaScript in its own embedded runtime (Sobek). Node.js modules that use the file system, network or Node APIs do not work; k6 has its own modules for HTTP, data, metrics and more. TypeScript is supported natively by stripping the types.

**How do you handle secrets in k6?**
Never in the repo. Use environment variables set from a secret store in CI, or k6 secret sources (`--secret-source=file=...` or a URL), read with `await secrets.get('name')` from `k6/secrets`; k6 redacts them in logs.

### CI with GitHub Actions (15)

**Should performance tests run in CI?**
Short ones, yes: a 1 to 2 minute smoke or load test with stable thresholds on every push catches big regressions early. Long load, stress and soak tests run on a schedule or before releases, in a production-like environment, because shared CI runners are noisy.

**How does k6 fail a CI build?**
When a threshold fails, k6 exits with code 99, so the CI step fails. Script errors also return non-zero. abortOnFail thresholds stop clearly broken runs early.

**How do you keep CI performance tests from being flaky?**
Low, fixed load; thresholds with headroom over the normal results; a warm-up before measuring; a dedicated or consistent runner; and tracking results over time instead of trusting one run. A gate that fails randomly gets ignored.

**What do you keep from a CI performance run?**
The summary (JSON and a short Markdown table, here also on the GitHub job summary page), the HTML report, and ideally the metrics in a time-series database to compare runs over weeks and spot slow drift.

**How do you install k6 in GitHub Actions?**
With `grafana/setup-k6-action` (then `k6 run`), or `grafana/run-k6-action` which also runs scripts and can comment on pull requests, or the `grafana/k6` Docker image.

**What is the difference between a functional test and a performance test in CI?**
A functional test fails on a wrong answer. A performance test fails on a slow or unreliable one, measured statistically over many requests. Both are code reviewed in pull requests; performance results also need context (load level, environment) to be read.

---

## Practice ideas

1. Fix the connection pool (`REPORT_POOL_SIZE=10 npm run api`) and run `find-the-bottleneck.ts` again. What moved?
2. "Add the index": restart the API with `ORDER_SCAN_MS=0` and run the 3 minute soak test. Does it pass now?
3. Write a stress test for the login endpoint only. At how many logins per second does p95 pass 500 ms?
4. Add a scenario to `scenarios.ts` for users who only search, at 5 iterations per second.
5. Simulate a slow release (`EXTRA_LATENCY_MS=400 npm run api`) and watch `ci-smoke.ts` fail the gate.
6. Add a Grafana panel for `k6_iterations_total` per scenario in `scripts/build-dashboard.py`.

## Useful links

- [k6 documentation](https://grafana.com/docs/k6/latest/)
- [k6 TypeScript support](https://grafana.com/docs/k6/latest/using-k6/javascript-typescript-compatibility-mode/)
- [Test types](https://grafana.com/docs/k6/latest/testing-guides/test-types/)
- [Executors](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/)
- [k6 browser module](https://grafana.com/docs/k6/latest/using-k6-browser/)
- [OpenTelemetry output](https://grafana.com/docs/k6/latest/results-output/real-time/opentelemetry/)
- [Grafana](https://grafana.com/docs/grafana/latest/) and [Prometheus](https://prometheus.io/docs/)
- Companion courses: [Playwright class](https://github.com/YuneshSh/playwright-class), [SQL & database testing class](https://github.com/YuneshSh/sql-db-testing-class), [Selenium with Java class](https://github.com/YuneshSh/selenium-java-class) and [Java for QEs class](https://github.com/YuneshSh/java-for-qe-class)
- Free practice portal: [grow.jobbit.me](https://grow.jobbit.me)
