# Auth and correlation: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/08-auth-correlation/correlation.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Auth and correlation** | Most real flows need a login and values from earlier responses. Here is how. |
| 0:12 | login-once.ts: setup() token vs token per VU | Log in once in setup and share the token, or once per virtual user and keep it. Per VU is more realistic. |
| 0:24 | Warning card: login every iteration | Logging in every loop mostly tests password hashing. Only do it when login is what you test. |
| 0:36 | correlation.ts: extract token, product id, order id | Correlation: take a value from one response and use it in the next request. |
| 0:48 | res.json('token') highlighted | Token from login, product id from the list, order id from checkout. |
| 1:00 | GET /api/orders/:id with the extracted id | Then read the order back with the extracted id. Hard-coded ids only work once. |
| 1:12 | Terminal: checks green | Every correlated step passes for every user. |
| 1:24 | Closing card | Log in once per user, extract dynamic values, never hard-code them. |

## Interview soundbite

> Correlation means extracting dynamic values like tokens and ids from responses instead of hard-coding them.
