# Test data: explainer video script

**Length:** about 90 seconds  
**Code:** `lessons/07-test-data/shared-array.ts`  
**Format:** editor + terminal + Grafana, with voice-over

| Time | On screen | Narration |
|------|-----------|-----------|
| 0:00 | Title card: **Test data** | One hundred users logging in as the same person is not a load test. Let us feed real data. |
| 0:12 | SharedArray loading users.csv | SharedArray loads a file once and shares it with every virtual user. Without it, each VU gets its own copy. |
| 0:24 | Memory bar: 500 VUs x 20 MB vs one copy | Five hundred users times a twenty megabyte file is ten gigabytes. SharedArray: twenty megabytes. |
| 0:36 | Three ways to pick a row | Pick rows at random, one per virtual user, or one per iteration across the whole test. |
| 0:48 | csv-module.ts: csv.parse | For real CSV files, the CSV module parses quotes and commas properly. |
| 1:00 | unique-data.ts with SHOW_FAILURE: 409s | Sign up the same username from twenty users: nineteen conflicts. A test data bug, not a performance one. |
| 1:12 | uniqueId() from VU id and iteration | Build unique values from the VU id and the iteration number. |
| 1:24 | Closing card | Shared, varied and unique data: realistic tests need all three. |

## Interview soundbite

> SharedArray loads test data once for all VUs; unique data comes from the VU id and iteration number.
