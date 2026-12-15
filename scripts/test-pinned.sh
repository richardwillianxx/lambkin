#!/usr/bin/env bash
# Avisos fixados no topo do feed.
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-pinned.py"
