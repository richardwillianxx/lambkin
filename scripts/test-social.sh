#!/usr/bin/env bash
# Comentários, notificações (sininho) e moderação.
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-social.py"
