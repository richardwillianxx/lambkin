#!/usr/bin/env bash
# Testes das proteções de segurança (enumeração, códigos, refresh, bloqueio, validação).
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-security.py"
