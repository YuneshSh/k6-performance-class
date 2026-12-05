# Test types: smoke, load, stress, spike, soak, breakpoint: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/05-test-types/`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Six test types** | Same script, different load shapes. Six test types answer six different questions. |
| 0:12 | Graph: smoke flat line, load ramp-hold-down | Smoke: does it work. Load: does it meet goals at normal traffic. |
| 0:24 | Graph: stress in steps, spike straight up | Stress: above normal, how does it degrade. Spike: a sudden jump, and does it recover. |
| 0:36 | Graph: soak, a long flat line | Soak: normal load for hours. It finds what grows with time: leaks and growing tables. |
| 0:48 | soak.ts: orders_list_duration climbing | Our shop scans every order on each request. Thirty seconds: fine. Three minutes: the threshold fails. |
| 1:00 | breakpoint.ts: ramping-arrival-rate, abortOnFail | Breakpoint: keep raising the rate until it breaks. Thresholds stop it at the limit. |
| 1:12 | Terminal: breakpoint aborts at about 190 searches per second | The last rate before the abort is the capacity. Never run this one against production. |
| 1:24 | Closing card | One script, six shapes. Choose the shape from the question you need answered. |

## Interview soundbite

> A load test checks normal traffic, a stress test goes above it, and a soak test finds what breaks with time.
