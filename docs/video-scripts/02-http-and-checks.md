# HTTP requests and checks: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/02-http-and-checks/http-requests.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **HTTP requests and checks** | Most load tests are API tests. Here is everything you need to call an API from k6. |
| 0:12 | http.get with query parameters, typed res.json() | A GET with query parameters. TypeScript types the JSON, so a typo fails before the test starts. |
| 0:24 | http.post with JSON.stringify and headers | A POST sends a JSON string with a content type header. We log in and keep the token. |
| 0:36 | expectedStatuses(401) on the wrong-password call | A 401 here is the right answer, so we mark it as expected. Otherwise it counts as a failed request. |
| 0:48 | http.batch with three products | Batch sends several requests in parallel, like a browser loading a page. |
| 1:00 | res.timings breakdown graphic | Every response has timings. Waiting is time to first byte: the server's own work. |
| 1:12 | Terminal: run it, all checks green | Thirteen checks, all passing. Checks are per response; next lesson, we judge the whole test. |
| 1:24 | Closing card | GET, POST, headers, JSON, batch and timings. That covers most API load tests. |

## Interview soundbite

> Checks validate single responses without stopping the test; expected error codes are marked with expectedStatuses.
