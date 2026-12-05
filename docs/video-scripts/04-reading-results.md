# Reading results: p90, p95, p99: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/04-reading-results/percentiles.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Reading results** | The average response time lies. Let us prove it. |
| 0:12 | percentiles.ts: 2 in 25 requests take 1 second | Here, most requests take 50 milliseconds and two in every twenty-five take a full second. |
| 0:24 | Summary line: avg 127 ms, med 51, p90 52, p95 1 s | The average says 127. No request took 127. The median says 51. The p95 says one second. |
| 0:36 | Animation: 100 dots sorted, the 95th highlighted | p95 means 95 percent of requests were this fast or faster. The other 5 percent: slower. |
| 0:48 | Animation: one user clicking 20 times | A user who clicks twenty times will almost surely hit that slow one. That is why we report the tail. |
| 1:00 | custom-summary.ts: handleSummary writing files | handleSummary saves results as JSON or Markdown, for CI, a ticket or a dashboard. |
| 1:12 | reports/summary.md in the editor | A short report: requests, failure rate, median and p95, and every threshold. |
| 1:24 | Closing card | Report percentiles with the load level. Never just the average. |

## Interview soundbite

> Averages hide the slow tail; p95 and p99 show what real users experience.
