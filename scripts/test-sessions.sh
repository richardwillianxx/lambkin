#!/usr/bin/env bash
# "Onde estou conectado" (encerrar sessões).
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-sessions.py"
