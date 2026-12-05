#!/usr/bin/env bash
# Run any k6 script and stream its metrics to the Prometheus + Grafana lab (lesson 12).
#
#   docker compose up -d
#   ./scripts/k6-grafana.sh lessons/12-dashboards/live-dashboard.ts
#   open http://localhost:3000
#
# Extra k6 flags go after the script: ./scripts/k6-grafana.sh lessons/05-test-types/soak.ts -e SOAK_DURATION=10m
set -euo pipefail
script="${1:?usage: scripts/k6-grafana.sh <script.ts> [k6 flags]}"
shift

export K6_OTEL_METRIC_PREFIX=k6_                       # k6_vus, k6_http_reqs_total ...
export K6_OTEL_SERVICE_NAME=k6
export K6_OTEL_EXPORTER_PROTOCOL=http/protobuf
export K6_OTEL_HTTP_EXPORTER_INSECURE=true
export K6_OTEL_HTTP_EXPORTER_ENDPOINT="${PROMETHEUS_HOST:-localhost:9090}"
export K6_OTEL_HTTP_EXPORTER_URL_PATH=/api/v1/otlp/v1/metrics
export K6_OTEL_EXPORT_INTERVAL=5s
export K6_OTEL_FLUSH_INTERVAL=5s

exec k6 run --out opentelemetry "$script" "$@"
