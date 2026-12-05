# Anatomy of a k6 script: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/01-script-anatomy/lifecycle.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Anatomy of a k6 script** | Every k6 script has four stages. Knowing which code runs how often saves you hours. |
| 0:12 | lifecycle.ts: top-level code highlighted | Init: top-level code. It runs once per virtual user. Imports, options and reading files go here. No requests. |
| 0:24 | setup() highlighted | Setup runs once, before the load. Prepare data, return it, and every user receives a copy. |
| 0:36 | default function highlighted | The default function is the load. Each virtual user runs it in a loop until time or iterations run out. |
| 0:48 | teardown() highlighted | Teardown runs once at the end, with the same data. Clean up here. |
| 1:00 | Terminal: run lifecycle.ts, console lines scrolling | Watch the log: init many times, setup once, default for every iteration, teardown once. |
| 1:12 | Terminal: `k6 run --vus 10 --duration 10s ...` | Command-line flags override options. Ten users for ten seconds, without touching the code. |
| 1:24 | Closing card | Init, setup, default, teardown. VUs run in parallel, iterations are their loops. |

## Interview soundbite

> Init runs per VU, setup and teardown run once, and the default function is the load, looping per VU.
