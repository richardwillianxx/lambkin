#!/usr/bin/env bash
# Designs da ficha de recitativo.
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-sheet-designs.py"
