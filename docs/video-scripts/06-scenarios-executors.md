# Scenarios and executors: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/06-scenarios-executors/scenarios.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Scenarios and executors** | Real traffic is a mix. Scenarios let one test run several kinds of users at once. |
| 0:12 | scenarios.ts: visitors, buyers, reports | Visitors browse, buyers start later and ramp up, and the back office requests reports twice a second. |
| 0:24 | Table of seven executors | Each scenario has an executor: the engine that decides how many users run, and when. |
| 0:36 | Animation: closed model, VUs waiting | Closed model: a user starts again only when the last loop finished. A slow server gets fewer requests. |
| 0:48 | Animation: open model, arrivals at a fixed rate | Open model: users arrive at a fixed rate, ready or not. A slow server gets a queue, like production. |
| 1:00 | open-vs-closed.ts summary: dropped_iterations | When k6 runs out of users to keep the rate, it reports dropped iterations: load you asked for but did not get. |
| 1:12 | Terminal: `--scenario buyers` | Run one scenario on its own with the scenario flag. |
| 1:24 | Closing card | Scenarios for the mix, executors for the shape. Use arrival rate to model real traffic. |

## Interview soundbite

> Arrival-rate executors model real traffic: users keep arriving even when the system slows down.
