# Tags, groups and custom metrics: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/09-tags-groups-metrics/tags-and-groups.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Tags, groups, custom metrics** | A slow test is not a finding. A slow endpoint is. Tags tell you which. |
| 0:12 | Summary with 24 product URLs | Without tags, product 1 to product 24 are twenty-four different URLs in your results. |
| 0:24 | name tag: GET /api/products/:id | A name tag groups them into one line, and one time series in Grafana. |
| 0:36 | group('view product') and group_duration | Groups time a whole step of a journey, like view product or checkout. |
| 0:48 | custom-metrics.ts: Counter, Gauge, Rate, Trend | Custom metrics measure the business: orders placed, checkout success rate, checkout time. |
| 1:00 | Thresholds on checkout_success and orders_placed | And they get thresholds too: ninety percent of checkouts must succeed. |
| 1:12 | Terminal: summary with the custom metrics | Now the report speaks the business's language, not only HTTP. |
| 1:24 | Closing card | Name your requests, group your steps, measure what matters. |

## Interview soundbite

> Name tags group dynamic URLs, and custom metrics like checkout success rate measure what the business cares about.
