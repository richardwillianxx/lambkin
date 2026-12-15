#!/usr/bin/env bash
# Convite por link (cadastro com aprovação).
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-invites.py"
