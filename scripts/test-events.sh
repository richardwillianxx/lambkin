#!/usr/bin/env bash
# Agenda da congregação e lembretes.
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-events.py"
