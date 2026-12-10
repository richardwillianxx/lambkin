#!/usr/bin/env bash
# Testes dos endpoints da V1 (perfil, contas, congregações, ranking geral, feed, auditoria).
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-v1-api.py"
