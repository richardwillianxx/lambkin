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

run_test \
  "test-media-s3.sh" \
  "MEDIA / AWS S3"

run_test \
  "test-quizzes-ranking.sh" \
  "QUIZZES / RANKING"

run_test \
  "test-recitatives.sh" \
  "RECITATIVES"

run_test \
  "test-admin-audit.sh" \
  "ADMIN / AUDIT"

echo
echo "========================================"
echo " [PASS] BACKEND TEST SUITE COMPLETED"
echo "========================================"
echo