# Config and environments: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/14-config-environments/environments.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Config and environments** | One script, many environments. Nothing environment-specific belongs in code. |
| 0:12 | environments.json: local, ci, staging | Profiles per environment: base URL, users, duration and goals. |
| 0:24 | Terminal: `k6 run -e ENV_NAME=ci -e VUS=20 ...` | Pick a profile with an env variable, and override any value from the command line. |
| 0:36 | Precedence ladder: flags > K6_ env > script > config file | k6's own options follow a ladder: command-line flags beat everything. |
| 0:48 | lib/ folder: api.ts, journeys.ts, slo.ts | Shared code goes in modules: an API client, journeys, and SLOs defined once. |
| 1:00 | Secrets card: env variables and k6/secrets | Secrets never go in the repository. Environment variables from CI, or k6 secret sources. |
| 1:12 | options-file.ts with --config options.json | Load profiles can live in JSON files next to one script. |
| 1:24 | Closing card | Config from outside, code in modules, secrets out of Git. |

## Interview soundbite

> Scripts read environment settings from __ENV and shared modules, so one script runs everywhere.
