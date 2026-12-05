# Thresholds: pass or fail: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/03-thresholds/thresholds.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Thresholds** | A load test without goals is just a graph. Thresholds make it pass or fail. |
| 0:12 | thresholds block: p(95)<200, rate<0.01 | Ninety-five percent of requests under 200 milliseconds. Fewer than one percent failed. These are your SLOs, as code. |
| 0:24 | Tagged threshold for one endpoint | Filter by tag to set a goal for one endpoint only. Product pages must be faster than the list. |
| 0:36 | abortOnFail with delayAbortEval | abortOnFail stops the test early when things are clearly broken. No point running thirty more minutes. |
| 0:48 | Terminal: run it, thresholds all green, `echo $?` prints 0 | All thresholds passed. Exit code zero. |
| 1:00 | Terminal: `SHOW_FAILURE=1 ...`, red cross, exit 99 | Now an impossible goal. The threshold fails, and k6 exits with 99. |
| 1:12 | CI pipeline turning red | Exit code 99 fails a CI job. That is how a slow release gets stopped. |
| 1:24 | Closing card | Checks judge a response, thresholds judge the test. Thresholds decide pass or fail. |

## Interview soundbite

> Thresholds are SLOs as code: when one fails, k6 exits with 99 and the CI build fails.
