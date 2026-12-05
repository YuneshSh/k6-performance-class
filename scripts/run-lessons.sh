#!/usr/bin/env bash
# Runs every lesson script (or the lessons you name) and reports pass/fail.
# CI uses it; you can too, with the demo API running:
#
#   bash scripts/run-lessons.sh                 # all lessons except the browser ones
#   bash scripts/run-lessons.sh 05 11           # only lessons 05 and 11
#   RUN_BROWSER=1 bash scripts/run-lessons.sh 13
#
# Long tests run shortened here (SOAK_DURATION, LENGTH). Scripts that are MEANT to
# end with a failed threshold (the breakpoint test stops itself) may exit 99.
set -uo pipefail
cd "$(dirname "$0")/.."

export K6_NO_USAGE_REPORT=true
export SOAK_DURATION="${SOAK_DURATION:-30s}"
export LENGTH="${LENGTH:-20s}"
K6="${K6:-k6}"

# scripts allowed to exit 99 (a crossed threshold is their expected result)
EXPECTED_TO_BREAK="lessons/05-test-types/breakpoint.ts"

lessons=("$@")
[ ${#lessons[@]} -eq 0 ] && lessons=(00 01 02 03 04 05 06 07 08 09 10 11 12 14 15)

failed=0
for n in "${lessons[@]}"; do
  for script in lessons/"$n"-*/*.ts; do
    if [[ "$script" == lessons/13-* && "${RUN_BROWSER:-0}" != 1 ]]; then continue; fi
    extra=()
    [[ "$script" == lessons/14-*/options-file.ts ]] && extra=(--config lessons/14-config-environments/options.json)
    [[ "$script" == lessons/14-*/environments.ts ]] && extra=(-e ENV_NAME=ci)

    echo "::group::$script"
    start=$(date +%s)
    "$K6" run --quiet "${extra[@]}" "$script"
    code=$?
    echo "::endgroup::"
    took=$(( $(date +%s) - start ))

    if [ $code -eq 0 ] || { [ $code -eq 99 ] && [[ " $EXPECTED_TO_BREAK " == *" $script "* ]]; }; then
      echo "PASS  $script (exit $code, ${took}s)"
    else
      echo "FAIL  $script (exit $code, ${took}s)"
      failed=$((failed + 1))
    fi
  done
done

echo
[ $failed -eq 0 ] && echo "All lesson scripts passed." || echo "$failed lesson script(s) failed."
exit $failed
