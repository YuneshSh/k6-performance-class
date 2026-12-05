#!/usr/bin/env python3
"""Writes docs/video-scripts/NN-slug.md, one narration script per lesson.

Each script: about 90 seconds, a table of (time, on screen, narration) beats,
then an interview soundbite. Edit LESSONS below and run:
    python3 scripts/build-video-scripts.py
"""
import pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent / "docs" / "video-scripts"

LESSONS = [
    ("00", "first-test", "What performance testing is, and your first test", "lessons/00-first-test/smoke.ts", [
        ("Title card: **Performance testing with k6**", "Your app works for one user. Does it still work for a thousand, at the same time? That is performance testing."),
        ("Diagram: many users hitting one server, a stopwatch", "We measure three things: how fast it answers, how many requests it handles per second, and how often it fails."),
        ("Terminal: `npm run api`", "We never load test someone else's site. This course ships its own demo shop API, built to misbehave in realistic ways."),
        ("smoke.ts: options with 1 VU, 5 iterations", "A k6 test is TypeScript. Options say how much load; the default function is what each virtual user does."),
        ("smoke.ts: http.get and check", "We call the API and check the status. A check records pass or fail, but never stops a load test."),
        ("Terminal: `k6 run lessons/00-first-test/smoke.ts`", "Run it. This is a smoke test: minimal load, to prove the script and the system work before the real test."),
        ("Summary: checks 100%, http_req_duration p95", "The summary shows checks, response times and requests per second. We will learn to read every line."),
        ("Closing card", "One user, five iterations, all green. Next: what really happens inside a k6 script."),
    ], "A smoke test runs a script with minimal load first, so a broken script never wastes a one-hour load test."),
    ("01", "script-anatomy", "Anatomy of a k6 script", "lessons/01-script-anatomy/lifecycle.ts", [
        ("Title card: **Anatomy of a k6 script**", "Every k6 script has four stages. Knowing which code runs how often saves you hours."),
        ("lifecycle.ts: top-level code highlighted", "Init: top-level code. It runs once per virtual user. Imports, options and reading files go here. No requests."),
        ("setup() highlighted", "Setup runs once, before the load. Prepare data, return it, and every user receives a copy."),
        ("default function highlighted", "The default function is the load. Each virtual user runs it in a loop until time or iterations run out."),
        ("teardown() highlighted", "Teardown runs once at the end, with the same data. Clean up here."),
        ("Terminal: run lifecycle.ts, console lines scrolling", "Watch the log: init many times, setup once, default for every iteration, teardown once."),
        ("Terminal: `k6 run --vus 10 --duration 10s ...`", "Command-line flags override options. Ten users for ten seconds, without touching the code."),
        ("Closing card", "Init, setup, default, teardown. VUs run in parallel, iterations are their loops."),
    ], "Init runs per VU, setup and teardown run once, and the default function is the load, looping per VU."),
    ("02", "http-and-checks", "HTTP requests and checks", "lessons/02-http-and-checks/http-requests.ts", [
        ("Title card: **HTTP requests and checks**", "Most load tests are API tests. Here is everything you need to call an API from k6."),
        ("http.get with query parameters, typed res.json()", "A GET with query parameters. TypeScript types the JSON, so a typo fails before the test starts."),
        ("http.post with JSON.stringify and headers", "A POST sends a JSON string with a content type header. We log in and keep the token."),
        ("expectedStatuses(401) on the wrong-password call", "A 401 here is the right answer, so we mark it as expected. Otherwise it counts as a failed request."),
        ("http.batch with three products", "Batch sends several requests in parallel, like a browser loading a page."),
        ("res.timings breakdown graphic", "Every response has timings. Waiting is time to first byte: the server's own work."),
        ("Terminal: run it, all checks green", "Thirteen checks, all passing. Checks are per response; next lesson, we judge the whole test."),
        ("Closing card", "GET, POST, headers, JSON, batch and timings. That covers most API load tests."),
    ], "Checks validate single responses without stopping the test; expected error codes are marked with expectedStatuses."),
    ("03", "thresholds", "Thresholds: pass or fail", "lessons/03-thresholds/thresholds.ts", [
        ("Title card: **Thresholds**", "A load test without goals is just a graph. Thresholds make it pass or fail."),
        ("thresholds block: p(95)<200, rate<0.01", "Ninety-five percent of requests under 200 milliseconds. Fewer than one percent failed. These are your SLOs, as code."),
        ("Tagged threshold for one endpoint", "Filter by tag to set a goal for one endpoint only. Product pages must be faster than the list."),
        ("abortOnFail with delayAbortEval", "abortOnFail stops the test early when things are clearly broken. No point running thirty more minutes."),
        ("Terminal: run it, thresholds all green, `echo $?` prints 0", "All thresholds passed. Exit code zero."),
        ("Terminal: `SHOW_FAILURE=1 ...`, red cross, exit 99", "Now an impossible goal. The threshold fails, and k6 exits with 99."),
        ("CI pipeline turning red", "Exit code 99 fails a CI job. That is how a slow release gets stopped."),
        ("Closing card", "Checks judge a response, thresholds judge the test. Thresholds decide pass or fail."),
    ], "Thresholds are SLOs as code: when one fails, k6 exits with 99 and the CI build fails."),
    ("04", "reading-results", "Reading results: p90, p95, p99", "lessons/04-reading-results/percentiles.ts", [
        ("Title card: **Reading results**", "The average response time lies. Let us prove it."),
        ("percentiles.ts: 2 in 25 requests take 1 second", "Here, most requests take 50 milliseconds and two in every twenty-five take a full second."),
        ("Summary line: avg 127 ms, med 51, p90 52, p95 1 s", "The average says 127. No request took 127. The median says 51. The p95 says one second."),
        ("Animation: 100 dots sorted, the 95th highlighted", "p95 means 95 percent of requests were this fast or faster. The other 5 percent: slower."),
        ("Animation: one user clicking 20 times", "A user who clicks twenty times will almost surely hit that slow one. That is why we report the tail."),
        ("custom-summary.ts: handleSummary writing files", "handleSummary saves results as JSON or Markdown, for CI, a ticket or a dashboard."),
        ("reports/summary.md in the editor", "A short report: requests, failure rate, median and p95, and every threshold."),
        ("Closing card", "Report percentiles with the load level. Never just the average."),
    ], "Averages hide the slow tail; p95 and p99 show what real users experience."),
    ("05", "test-types", "Test types: smoke, load, stress, spike, soak, breakpoint", "lessons/05-test-types/", [
        ("Title card: **Six test types**", "Same script, different load shapes. Six test types answer six different questions."),
        ("Graph: smoke flat line, load ramp-hold-down", "Smoke: does it work. Load: does it meet goals at normal traffic."),
        ("Graph: stress in steps, spike straight up", "Stress: above normal, how does it degrade. Spike: a sudden jump, and does it recover."),
        ("Graph: soak, a long flat line", "Soak: normal load for hours. It finds what grows with time: leaks and growing tables."),
        ("soak.ts: orders_list_duration climbing", "Our shop scans every order on each request. Thirty seconds: fine. Three minutes: the threshold fails."),
        ("breakpoint.ts: ramping-arrival-rate, abortOnFail", "Breakpoint: keep raising the rate until it breaks. Thresholds stop it at the limit."),
        ("Terminal: breakpoint aborts at about 190 searches per second", "The last rate before the abort is the capacity. Never run this one against production."),
        ("Closing card", "One script, six shapes. Choose the shape from the question you need answered."),
    ], "A load test checks normal traffic, a stress test goes above it, and a soak test finds what breaks with time."),
    ("06", "scenarios-executors", "Scenarios and executors", "lessons/06-scenarios-executors/scenarios.ts", [
        ("Title card: **Scenarios and executors**", "Real traffic is a mix. Scenarios let one test run several kinds of users at once."),
        ("scenarios.ts: visitors, buyers, reports", "Visitors browse, buyers start later and ramp up, and the back office requests reports twice a second."),
        ("Table of seven executors", "Each scenario has an executor: the engine that decides how many users run, and when."),
        ("Animation: closed model, VUs waiting", "Closed model: a user starts again only when the last loop finished. A slow server gets fewer requests."),
        ("Animation: open model, arrivals at a fixed rate", "Open model: users arrive at a fixed rate, ready or not. A slow server gets a queue, like production."),
        ("open-vs-closed.ts summary: dropped_iterations", "When k6 runs out of users to keep the rate, it reports dropped iterations: load you asked for but did not get."),
        ("Terminal: `--scenario buyers`", "Run one scenario on its own with the scenario flag."),
        ("Closing card", "Scenarios for the mix, executors for the shape. Use arrival rate to model real traffic."),
    ], "Arrival-rate executors model real traffic: users keep arriving even when the system slows down."),
    ("07", "test-data", "Test data", "lessons/07-test-data/shared-array.ts", [
        ("Title card: **Test data**", "One hundred users logging in as the same person is not a load test. Let us feed real data."),
        ("SharedArray loading users.csv", "SharedArray loads a file once and shares it with every virtual user. Without it, each VU gets its own copy."),
        ("Memory bar: 500 VUs x 20 MB vs one copy", "Five hundred users times a twenty megabyte file is ten gigabytes. SharedArray: twenty megabytes."),
        ("Three ways to pick a row", "Pick rows at random, one per virtual user, or one per iteration across the whole test."),
        ("csv-module.ts: csv.parse", "For real CSV files, the CSV module parses quotes and commas properly."),
        ("unique-data.ts with SHOW_FAILURE: 409s", "Sign up the same username from twenty users: nineteen conflicts. A test data bug, not a performance one."),
        ("uniqueId() from VU id and iteration", "Build unique values from the VU id and the iteration number."),
        ("Closing card", "Shared, varied and unique data: realistic tests need all three."),
    ], "SharedArray loads test data once for all VUs; unique data comes from the VU id and iteration number."),
    ("08", "auth-correlation", "Auth and correlation", "lessons/08-auth-correlation/correlation.ts", [
        ("Title card: **Auth and correlation**", "Most real flows need a login and values from earlier responses. Here is how."),
        ("login-once.ts: setup() token vs token per VU", "Log in once in setup and share the token, or once per virtual user and keep it. Per VU is more realistic."),
        ("Warning card: login every iteration", "Logging in every loop mostly tests password hashing. Only do it when login is what you test."),
        ("correlation.ts: extract token, product id, order id", "Correlation: take a value from one response and use it in the next request."),
        ("res.json('token') highlighted", "Token from login, product id from the list, order id from checkout."),
        ("GET /api/orders/:id with the extracted id", "Then read the order back with the extracted id. Hard-coded ids only work once."),
        ("Terminal: checks green", "Every correlated step passes for every user."),
        ("Closing card", "Log in once per user, extract dynamic values, never hard-code them."),
    ], "Correlation means extracting dynamic values like tokens and ids from responses instead of hard-coding them."),
    ("09", "tags-groups-metrics", "Tags, groups and custom metrics", "lessons/09-tags-groups-metrics/tags-and-groups.ts", [
        ("Title card: **Tags, groups, custom metrics**", "A slow test is not a finding. A slow endpoint is. Tags tell you which."),
        ("Summary with 24 product URLs", "Without tags, product 1 to product 24 are twenty-four different URLs in your results."),
        ("name tag: GET /api/products/:id", "A name tag groups them into one line, and one time series in Grafana."),
        ("group('view product') and group_duration", "Groups time a whole step of a journey, like view product or checkout."),
        ("custom-metrics.ts: Counter, Gauge, Rate, Trend", "Custom metrics measure the business: orders placed, checkout success rate, checkout time."),
        ("Thresholds on checkout_success and orders_placed", "And they get thresholds too: ninety percent of checkouts must succeed."),
        ("Terminal: summary with the custom metrics", "Now the report speaks the business's language, not only HTTP."),
        ("Closing card", "Name your requests, group your steps, measure what matters."),
    ], "Name tags group dynamic URLs, and custom metrics like checkout success rate measure what the business cares about."),
    ("10", "user-journeys", "Realistic user journeys: think time and pacing", "lessons/10-user-journeys/realistic-journey.ts", [
        ("Title card: **Realistic user journeys**", "Twenty robots clicking non-stop are not twenty users. Real users think."),
        ("Side by side: THINK_TIME=0 vs with think time, req/s", "Same twenty VUs. Without think time, many times more requests per second."),
        ("realistic-journey.ts: weighted 60/30/10", "Build the mix from analytics: sixty percent browse, thirty search, ten buy."),
        ("thinkTime(3, 8) on a product page", "Random pauses between steps, from how long users really spend on each page."),
        ("pacing.ts: arrival rate vs sleep", "Pacing controls how often a journey starts. In k6, an arrival-rate executor does it cleanly."),
        ("Little's Law: users = rate x time", "Little's Law converts between them: ten arrivals per second times thirty seconds is three hundred users."),
        ("Terminal: group durations per step", "Group durations show each step of the journey."),
        ("Closing card", "Realistic mix, realistic pauses: or your user count means nothing."),
    ], "Think time makes VUs behave like real users; without it, VU counts in a report are meaningless."),
    ("11", "bottlenecks", "Finding bottlenecks", "lessons/11-bottlenecks/find-the-bottleneck.ts", [
        ("Title card: **Finding bottlenecks**", "Every system has one thing that limits it. Let us find it."),
        ("find-the-bottleneck.ts: stages 5 to 60 VUs", "We raise the load in steps and tag every endpoint."),
        ("Summary: products flat, reports climbing", "Products stays fast. The sales report climbs to seconds: only two database connections, everyone else waits in a queue."),
        ("Graph: throughput flat, response time rising", "Throughput flat while response time rises: saturated. A queue has formed."),
        ("rate-limits.ts: 429s with Retry-After", "Rate limits answer 429. Decide whether you are testing the limit, or it is in your way."),
        ("flaky-endpoint.ts: error rate by load level", "Errors constant at every load: a bug. Errors growing with load: a capacity problem."),
        ("Terminal: `REPORT_POOL_SIZE=10 npm run api`, rerun", "Fix the pool, run again. The report endpoint flattens. That is the daily loop."),
        ("Closing card", "Client metrics say where. Server metrics say why."),
    ], "When throughput stays flat while response time climbs, the system is saturated and a queue has formed."),
    ("12", "dashboards", "Live dashboards: Grafana and the HTML report", "lessons/12-dashboards/live-dashboard.ts", [
        ("Title card: **Live dashboards**", "The summary tells you what happened. A live dashboard shows when, and why."),
        ("Terminal: `K6_WEB_DASHBOARD=true k6 run ...`, browser on :5665", "Built in: the k6 web dashboard. Live graphs while the test runs, and an HTML report at the end."),
        ("docker-compose.yml: api, prometheus, grafana", "For the team setup: docker compose starts Prometheus and Grafana next to the API."),
        ("Diagram: k6 pushes OpenTelemetry, Prometheus scrapes the API", "k6 pushes its metrics with OpenTelemetry. Prometheus also scrapes the API's own metrics."),
        ("Grafana: VUs and requests per second", "Load and throughput, side by side."),
        ("Grafana: p95 by endpoint, report queue growing", "The report endpoint slows down at the same moment its queue grows. Client says where, server says why."),
        ("PromQL: histogram_quantile(0.95, ...)", "Percentiles in Grafana come from histograms, with histogram_quantile."),
        ("Closing card", "Watch tests live, with client and server metrics on one screen."),
    ], "k6 tells you what users feel; server metrics in Grafana tell you why it is slow."),
    ("13", "browser", "Browser module: front-end performance", "lessons/13-browser/browser-test.ts", [
        ("Title card: **The k6 browser module**", "API tests measure the server. Users see a page. The browser module measures that."),
        ("browser-test.ts: options with browser type chromium", "One option turns a scenario into a real Chromium browser."),
        ("Async code: page.goto, locator.fill, click", "The API feels like Playwright, but it is async and built for performance."),
        ("Core Web Vitals card: LCP, INP, CLS", "k6 reports Core Web Vitals: largest contentful paint, interaction to next paint, layout shift."),
        ("Thresholds on browser_web_vital_lcp", "And they get thresholds, like any other metric."),
        ("hybrid.ts: 30 API VUs + 1 browser VU", "Browsers are heavy. Put the load on the API with HTTP users, and add one browser to measure the experience."),
        ("Terminal: LCP alone vs under load", "Compare the page alone and at peak traffic: that is what your users feel."),
        ("Closing card", "HTTP for the load, browsers for the experience. Hybrid tests for both."),
    ], "A hybrid test puts load on the API with HTTP VUs while a few browser VUs measure Web Vitals."),
    ("14", "config-environments", "Config and environments", "lessons/14-config-environments/environments.ts", [
        ("Title card: **Config and environments**", "One script, many environments. Nothing environment-specific belongs in code."),
        ("environments.json: local, ci, staging", "Profiles per environment: base URL, users, duration and goals."),
        ("Terminal: `k6 run -e ENV_NAME=ci -e VUS=20 ...`", "Pick a profile with an env variable, and override any value from the command line."),
        ("Precedence ladder: flags > K6_ env > script > config file", "k6's own options follow a ladder: command-line flags beat everything."),
        ("lib/ folder: api.ts, journeys.ts, slo.ts", "Shared code goes in modules: an API client, journeys, and SLOs defined once."),
        ("Secrets card: env variables and k6/secrets", "Secrets never go in the repository. Environment variables from CI, or k6 secret sources."),
        ("options-file.ts with --config options.json", "Load profiles can live in JSON files next to one script."),
        ("Closing card", "Config from outside, code in modules, secrets out of Git."),
    ], "Scripts read environment settings from __ENV and shared modules, so one script runs everywhere."),
    ("15", "ci", "CI with GitHub Actions", "lessons/15-ci/ci-smoke.ts", [
        ("Title card: **Performance tests in CI**", "Catch a slow release before it ships: run a performance gate on every push."),
        ("ci-smoke.ts: 30 seconds, shared SLOs", "Short, stable, with clear thresholds. Long tests run nightly, not on every push."),
        ("k6.yml: setup-k6-action, k6 run", "The workflow starts the API, installs k6 and runs the gate."),
        ("Terminal: `EXTRA_LATENCY_MS=400 npm run api`", "Simulate a slow release: every call 400 milliseconds slower."),
        ("GitHub Actions: red X, exit code 99", "The p95 threshold fails, k6 exits with 99, the build is red."),
        ("Job summary page with the threshold table", "handleSummary writes a table straight onto the job summary page."),
        ("Artifacts: ci-report.html", "The HTML report is kept as an artifact for whoever investigates."),
        ("Closing card", "Thresholds as the gate, short tests on every push, long tests on a schedule."),
    ], "A short k6 test with thresholds in CI fails the build on a performance regression, because k6 exits with 99."),
]

OUT.mkdir(parents=True, exist_ok=True)
for num, slug, title, code, beats, soundbite in LESSONS:
    lines = [
        f"# {title}: explainer video script",
        "",
        "**Length:** about 90 seconds  ",
        f"**Code:** `{code}`  ",
        "**Format:** editor + terminal + Grafana, with voice-over",
        "",
        "| Time | On screen | Narration |",
        "|------|-----------|-----------|",
    ]
    for i, (screen, narration) in enumerate(beats):
        t = i * 12
        lines.append(f"| {t // 60}:{t % 60:02d} | {screen} | {narration} |")
    lines += ["", "## Interview soundbite", "", f"> {soundbite}", ""]
    (OUT / f"{num}-{slug}.md").write_text("\n".join(lines))
print(f"wrote {len(LESSONS)} scripts to {OUT}")
