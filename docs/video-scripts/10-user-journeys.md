# Realistic user journeys: think time and pacing: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/10-user-journeys/realistic-journey.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Realistic user journeys** | Twenty robots clicking non-stop are not twenty users. Real users think. |
| 0:12 | Side by side: THINK_TIME=0 vs with think time, req/s | Same twenty VUs. Without think time, many times more requests per second. |
| 0:24 | realistic-journey.ts: weighted 60/30/10 | Build the mix from analytics: sixty percent browse, thirty search, ten buy. |
| 0:36 | thinkTime(3, 8) on a product page | Random pauses between steps, from how long users really spend on each page. |
| 0:48 | pacing.ts: arrival rate vs sleep | Pacing controls how often a journey starts. In k6, an arrival-rate executor does it cleanly. |
| 1:00 | Little's Law: users = rate x time | Little's Law converts between them: ten arrivals per second times thirty seconds is three hundred users. |
| 1:12 | Terminal: group durations per step | Group durations show each step of the journey. |
| 1:24 | Closing card | Realistic mix, realistic pauses: or your user count means nothing. |

## Interview soundbite

> Think time makes VUs behave like real users; without it, VU counts in a report are meaningless.
