#!/usr/bin/env bash
# Enquete com link público.
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-poll-link.py"
