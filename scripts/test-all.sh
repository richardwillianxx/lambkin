#!/usr/bin/env bash

set -e

ROOT_DIR="$(
  cd "$(dirname "${BASH_SOURCE[0]}")/.." &&
  pwd
)"

cd "$ROOT_DIR"

echo
echo "========================================"
echo " LAMBKIN - BACKEND TEST SUITE"
echo "========================================"
echo

run_test() {
  SCRIPT="$1"
  NAME="$2"

  echo
  echo "----------------------------------------"
  echo " $NAME"
  echo "----------------------------------------"
  echo

  "./scripts/$SCRIPT"

  echo
  echo "[PASS] $NAME"
}

run_test \
  "test-auth.sh" \
  "AUTHENTICATION"

run_test \
  "test-people-users.sh" \
  "PEOPLE / USERS / GUARDIANS"

run_test \
  "test-posts-media.sh" \
  "POSTS / MEDIA"

if [ "${SKIP_S3:-}" = "1" ]; then
  echo
  echo "[SKIP] MEDIA / AWS S3 (SKIP_S3=1)"
else
  run_test \
    "test-media-s3.sh" \
    "MEDIA / AWS S3"
fi

run_test \
  "test-quizzes-ranking.sh" \
  "QUIZZES / RANKING"

run_test \
  "test-recitatives.sh" \
  "RECITATIVES"

run_test \
  "test-admin-audit.sh" \
  "ADMIN / AUDIT"

run_test \
  "test-v1-api.sh" \
  "V1 / PERFIL / CONTAS / RANKING / FEED"

run_test \
  "test-security.sh" \
  "SEGURANÇA (REVISÃO DE CÓDIGO)"

run_test \
  "test-social.sh" \
  "COMENTÁRIOS / SININHO / MODERAÇÃO"

run_test \
  "test-pinned.sh" \
  "AVISOS FIXADOS"

run_test \
  "test-birthdays.sh" \
  "ANIVERSARIANTES"

run_test \
  "test-events.sh" \
  "AGENDA"

run_test \
  "test-polls.sh" \
  "ENQUETES"

run_test \
  "test-poll-link.sh" \
  "ENQUETE COM LINK PÚBLICO"

run_test \
  "test-videos.sh" \
  "VÍDEOS"

run_test \
  "test-event-cover.sh" \
  "FOTO DO EVENTO"

run_test \
  "test-event-reminder-prefs.sh" \
  "LEMBRETES PERSONALIZADOS DA AGENDA"

run_test \
  "test-quiz-cancel.sh" \
  "CANCELAR QUIZ"

run_test \
  "test-liked.sh" \
  "MINHAS CURTIDAS"

run_test \
  "test-recitative-sheet.sh" \
  "FICHA DE RECITATIVO"

run_test \
  "test-sheet-designs.sh" \
  "DESIGNS DE FICHA"

run_test \
  "test-sessions.sh" \
  "SESSÕES"

run_test \
  "test-pagination.sh" \
  "PAGINAÇÃO"

run_test \
  "test-invites.sh" \
  "CONVITES"

run_test \
  "test-exports.sh" \
  "PLANILHAS"

echo
echo "========================================"
echo " [PASS] BACKEND TEST SUITE COMPLETED"
echo "========================================"
echo