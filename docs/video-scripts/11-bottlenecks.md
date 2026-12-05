# Finding bottlenecks: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/11-bottlenecks/find-the-bottleneck.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Finding bottlenecks** | Every system has one thing that limits it. Let us find it. |
| 0:12 | find-the-bottleneck.ts: stages 5 to 60 VUs | We raise the load in steps and tag every endpoint. |
| 0:24 | Summary: products flat, reports climbing | Products stays fast. The sales report climbs to seconds: only two database connections, everyone else waits in a queue. |
| 0:36 | Graph: throughput flat, response time rising | Throughput flat while response time rises: saturated. A queue has formed. |
| 0:48 | rate-limits.ts: 429s with Retry-After | Rate limits answer 429. Decide whether you are testing the limit, or it is in your way. |
| 1:00 | flaky-endpoint.ts: error rate by load level | Errors constant at every load: a bug. Errors growing with load: a capacity problem. |
| 1:12 | Terminal: `REPORT_POOL_SIZE=10 npm run api`, rerun | Fix the pool, run again. The report endpoint flattens. That is the daily loop. |
| 1:24 | Closing card | Client metrics say where. Server metrics say why. |

## Interview soundbite

> When throughput stays flat while response time climbs, the system is saturated and a queue has formed.
