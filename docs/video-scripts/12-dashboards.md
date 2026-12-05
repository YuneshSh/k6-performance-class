# Live dashboards: Grafana and the HTML report: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/12-dashboards/live-dashboard.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Live dashboards** | The summary tells you what happened. A live dashboard shows when, and why. |
| 0:12 | Terminal: `K6_WEB_DASHBOARD=true k6 run ...`, browser on :5665 | Built in: the k6 web dashboard. Live graphs while the test runs, and an HTML report at the end. |
| 0:24 | docker-compose.yml: api, prometheus, grafana | For the team setup: docker compose starts Prometheus and Grafana next to the API. |
| 0:36 | Diagram: k6 pushes OpenTelemetry, Prometheus scrapes the API | k6 pushes its metrics with OpenTelemetry. Prometheus also scrapes the API's own metrics. |
| 0:48 | Grafana: VUs and requests per second | Load and throughput, side by side. |
| 1:00 | Grafana: p95 by endpoint, report queue growing | The report endpoint slows down at the same moment its queue grows. Client says where, server says why. |
| 1:12 | PromQL: histogram_quantile(0.95, ...) | Percentiles in Grafana come from histograms, with histogram_quantile. |
| 1:24 | Closing card | Watch tests live, with client and server metrics on one screen. |

## Interview soundbite

> k6 tells you what users feel; server metrics in Grafana tell you why it is slow.
