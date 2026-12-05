# What performance testing is, and your first test: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/00-first-test/smoke.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Performance testing with k6** | Your app works for one user. Does it still work for a thousand, at the same time? That is performance testing. |
| 0:12 | Diagram: many users hitting one server, a stopwatch | We measure three things: how fast it answers, how many requests it handles per second, and how often it fails. |
| 0:24 | Terminal: `npm run api` | We never load test someone else's site. This course ships its own demo shop API, built to misbehave in realistic ways. |
| 0:36 | smoke.ts: options with 1 VU, 5 iterations | A k6 test is TypeScript. Options say how much load; the default function is what each virtual user does. |
| 0:48 | smoke.ts: http.get and check | We call the API and check the status. A check records pass or fail, but never stops a load test. |
| 1:00 | Terminal: `k6 run lessons/00-first-test/smoke.ts` | Run it. This is a smoke test: minimal load, to prove the script and the system work before the real test. |
| 1:12 | Summary: checks 100%, http_req_duration p95 | The summary shows checks, response times and requests per second. We will learn to read every line. |
| 1:24 | Closing card | One user, five iterations, all green. Next: what really happens inside a k6 script. |

## Interview soundbite

> A smoke test runs a script with minimal load first, so a broken script never wastes a one-hour load test.
