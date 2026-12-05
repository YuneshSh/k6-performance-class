#!/usr/bin/env python3
"""Builds grafana/dashboards/k6-load-test.json (the lesson 12 dashboard).

Edit the panels here, then run:  python3 scripts/build-dashboard.py
Or edit the dashboard in Grafana and export it (Share > Export > Save to file).

k6 metric names in Prometheus (OpenTelemetry output, prefix "k6_"):
  k6_vus, k6_http_reqs_total, k6_iterations_total,
  k6_http_req_duration_milliseconds_bucket (histogram, labels: name, method, status, scenario ...),
  k6_http_req_failed_total{condition="nonzero"|"zero"}, k6_checks_total{check, condition}
Demo API metrics (scraped from /metrics):
  shop_http_request_duration_seconds_bucket{route}, shop_http_requests_total{route,status},
  shop_report_queue_length, shop_in_flight_requests, shop_orders_total
"""
import json
import pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent / "grafana" / "dashboards" / "k6-load-test.json"
DS = {"type": "prometheus", "uid": "prometheus"}
RI = "$__rate_interval"
panels = []
next_id = 1


def panel(title, targets, x, y, w, h, kind="timeseries", unit="short", description="", **extra):
    global next_id
    p = {
        "id": next_id,
        "type": kind,
        "title": title,
        "description": description,
        "datasource": DS,
        "gridPos": {"x": x, "y": y, "w": w, "h": h},
        "targets": [
            {"refId": chr(65 + i), "datasource": DS, "expr": expr, "legendFormat": legend}
            for i, (expr, legend) in enumerate(targets)
        ],
        "fieldConfig": {"defaults": {"unit": unit}, "overrides": []},
        "options": {},
    }
    if kind == "timeseries":
        p["fieldConfig"]["defaults"]["custom"] = {"lineWidth": 2, "fillOpacity": 8, "showPoints": "never"}
        p["options"] = {"legend": {"displayMode": "table", "placement": "bottom", "calcs": ["lastNotNull", "max"]},
                        "tooltip": {"mode": "multi", "sort": "desc"}}
    if kind == "stat":
        p["options"] = {"reduceOptions": {"calcs": ["lastNotNull"], "fields": "", "values": False},
                        "colorMode": "value", "graphMode": "area", "textMode": "auto"}
    p.update(extra)
    panels.append(p)
    next_id += 1


def row(title, y):
    global next_id
    panels.append({"id": next_id, "type": "row", "title": title, "collapsed": False,
                   "gridPos": {"x": 0, "y": y, "w": 24, "h": 1}, "panels": []})
    next_id += 1


def thresholds(*steps):
    return {"mode": "absolute", "steps": [{"color": c, "value": v} for v, c in steps]}


# ---- top stats
row("k6: the load we send", 0)
panel("Virtual users", [("sum(k6_vus)", "VUs")], 0, 1, 4, 5, "stat")
panel("Requests / s", [(f"sum(rate(k6_http_reqs_total[{RI}]))", "req/s")], 4, 1, 5, 5, "stat", "reqps")
p95_all = f"histogram_quantile(0.95, sum by (le) (rate(k6_http_req_duration_milliseconds_bucket[{RI}])))"
panel("p95 response time", [(p95_all, "p95")], 9, 1, 5, 5, "stat", "ms",
      fieldConfig={"defaults": {"unit": "ms", "thresholds": thresholds((None, "green"), (300, "orange"), (1000, "red"))}, "overrides": []})
err = (f'sum(rate(k6_http_req_failed_total{{condition="nonzero"}}[{RI}])) '
       f'/ sum(rate(k6_http_req_failed_total[{RI}]))')
panel("Failed requests", [(err, "failed")], 14, 1, 5, 5, "stat", "percentunit",
      fieldConfig={"defaults": {"unit": "percentunit", "thresholds": thresholds((None, "green"), (0.01, "orange"), (0.05, "red"))}, "overrides": []})
checks = (f'sum(rate(k6_checks_total{{condition="nonzero"}}[{RI}])) / sum(rate(k6_checks_total[{RI}]))')
panel("Checks passing", [(checks, "checks")], 19, 1, 5, 5, "stat", "percentunit",
      fieldConfig={"defaults": {"unit": "percentunit", "thresholds": thresholds((None, "red"), (0.95, "orange"), (0.99, "green"))}, "overrides": []})

# ---- load vs response time
panel("VUs and requests per second", [
    ("sum(k6_vus)", "VUs"),
    (f"sum(rate(k6_http_reqs_total[{RI}]))", "requests/s"),
], 0, 6, 12, 9, description="Throughput should grow with VUs. When it flattens while VUs keep growing, the system is saturated.")
panel("Response time percentiles (all requests)", [
    (f"histogram_quantile(0.50, sum by (le) (rate(k6_http_req_duration_milliseconds_bucket[{RI}])))", "p50"),
    (f"histogram_quantile(0.90, sum by (le) (rate(k6_http_req_duration_milliseconds_bucket[{RI}])))", "p90"),
    (p95_all, "p95"),
    (f"histogram_quantile(0.99, sum by (le) (rate(k6_http_req_duration_milliseconds_bucket[{RI}])))", "p99"),
], 12, 6, 12, 9, unit="ms")

panel("p95 by endpoint (k6 name tag)", [
    (f"histogram_quantile(0.95, sum by (le, name) (rate(k6_http_req_duration_milliseconds_bucket[{RI}])))", "{{name}}"),
], 0, 15, 12, 9, unit="ms", description="Which endpoint is slow? Needs a name tag on each request (lesson 09).")
panel("Requests per second by status", [
    (f"sum by (status) (rate(k6_http_reqs_total[{RI}]))", "{{status}}"),
], 12, 15, 12, 9, unit="reqps", description="429 = rate limited, 5xx = server errors, 0 = no response (timeout).")

panel("Failed checks per second", [
    (f'sum by (check) (rate(k6_checks_total{{condition="zero"}}[{RI}]))', "{{check}}"),
], 0, 24, 12, 8)
panel("Custom trend: orders list p95 (soak test)", [
    (f"histogram_quantile(0.95, sum by (le) (rate(k6_orders_list_duration_milliseconds_bucket[{RI}])))", "orders_list_duration p95"),
], 12, 24, 12, 8, unit="ms", description="Lesson 05 soak.ts: climbs as the order table grows.")

# ---- server side
row("Demo API: what the server sees", 32)
panel("Server p95 by route", [
    (f"1000 * histogram_quantile(0.95, sum by (le, route) (rate(shop_http_request_duration_seconds_bucket[{RI}])))", "{{route}}"),
], 0, 33, 12, 9, unit="ms", description="Server time excludes the network. Big gap to the k6 numbers = network or client problem.")
panel("Sales report queue (connection pool)", [
    ("shop_report_queue_length", "waiting for a connection"),
    ("shop_in_flight_requests", "requests in flight"),
], 12, 33, 12, 9, description="Lesson 11: a growing queue is the WHY behind a slow report endpoint.")
panel("Server requests per second by status", [
    (f"sum by (status) (rate(shop_http_requests_total[{RI}]))", "{{status}}"),
], 0, 42, 12, 8, unit="reqps")
panel("Orders in the table", [("shop_orders_total", "orders")], 12, 42, 12, 8)

dashboard = {
    "uid": "k6-load-test",
    "title": "k6 load test + Grow Shop API",
    "description": "Lesson 12 of the k6 performance class: live k6 results next to the API's own metrics.",
    "tags": ["k6", "performance"],
    "timezone": "browser",
    "editable": True,
    "refresh": "5s",
    "time": {"from": "now-15m", "to": "now"},
    "schemaVersion": 39,
    "version": 1,
    "panels": panels,
    "templating": {"list": []},
    "annotations": {"list": []},
}

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(dashboard, indent=2) + "\n")
print(f"wrote {OUT} ({len(panels)} panels)")
