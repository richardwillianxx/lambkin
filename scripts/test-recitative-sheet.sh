#!/usr/bin/env bash
# Ficha de recitativo (versos do/ao, Após, Auxiliar).
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-recitative-sheet.py"
