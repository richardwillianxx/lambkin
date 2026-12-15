#!/usr/bin/env bash
# Aniversariantes do mês e aviso no dia.
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-birthdays.py"
