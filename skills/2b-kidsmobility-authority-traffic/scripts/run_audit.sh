#!/usr/bin/env bash
# Canonical entry point for Workflow 5 in the kidsmobi workspace.
# Delegates to the single project guard; never creates a second parser.
set -euo pipefail

# pwd -P resolves symlinked parent directories (user skill path -> repo copy).
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
FRONT_DIR="$(cd "$SCRIPT_DIR/../../.." && pwd -P)"
MODE="${1:---strict}"

if [[ ! -f "$FRONT_DIR/scripts/check-2b-consistency.mjs" ]]; then
  echo "Missing canonical guard at $FRONT_DIR/scripts/check-2b-consistency.mjs" >&2
  exit 2
fi

case "$MODE" in
  --strict)
    (cd "$FRONT_DIR" && npm run -s check:2bconsistency)
    ;;
  --report-only)
    (cd "$FRONT_DIR" && npm run -s check:2bconsistency:report)
    ;;
  --self-test)
    (cd "$FRONT_DIR" && npm run -s check:2bconsistency:selftest)
    ;;
  *)
    echo "Usage: run_audit.sh [--strict|--report-only|--self-test]" >&2
    exit 2
    ;;
esac
