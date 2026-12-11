#!/usr/bin/env bash
# Paginação nas listas da administração.
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-pagination.py"
