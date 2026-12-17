#!/usr/bin/env bash
# Lembretes da agenda: quando avisar e de quais tipos de evento.
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "$ROOT_DIR/scripts/test-event-reminder-prefs.py"
