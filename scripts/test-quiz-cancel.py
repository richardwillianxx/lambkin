#!/usr/bin/env python3
"""
Lambkin — cancelar quiz (sair da tela conta como tentativa).

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-quiz-cancel.sh
"""
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request

API = os.environ.get("API_URL", "http://localhost:3000")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASSWORD = "Teste123"
PASSED = 0


def load_env():
    path = os.path.join(ROOT, ".env")
    if not os.path.exists(path):
        return
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def mysql(sql):
    result = subprocess.run(
        [
            "docker", "exec", "-i",
            "-e", f"MYSQL_PWD={os.environ['MYSQL_ROOT_PASSWORD']}",
            "lambkin-db", "mysql", "-uroot", "--default-character-set=utf8mb4",
            "lambkin_db", "-N", "-B",
        ],
        input=sql.encode("utf-8"),
        capture_output=True,
    )
    if result.returncode != 0:
        print(result.stderr.decode())
        sys.exit(1)
    return result.stdout.decode().strip()


def argon_hash(password):
    return subprocess.check_output(
        [
            "node", "-e",
            "require('argon2').hash(process.argv[1],{type:require('argon2').argon2id}).then(console.log)",
            password,
        ],
        cwd=os.path.join(ROOT, "apps", "api"),
    ).decode().strip()


def request(method, path, token=None, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req) as response:
            raw = response.read().decode()
            return response.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as error:
        raw = error.read().decode()
        try:
            return error.code, json.loads(raw)
        except ValueError:
            return error.code, raw


def check(condition, name, detail=None):
    global PASSED
    if condition:
        PASSED += 1
        print(f"[PASS] {name}")
    else:
        print(f"[FAIL] {name}")
        if detail is not None:
            print(json.dumps(detail, ensure_ascii=False, indent=2, default=str)[:2000])
        sys.exit(1)


def expect(status, expected, name, body=None):
    check(status == expected, f"{name} (HTTP {expected})", {"status": status, "body": body})


def login(username):
    status, body = request("POST", "/auth/login", body={"username": username, "password": PASSWORD})
    expect(status, 201, f"Login de {username}", body)
    return body["accessToken"]


def unread(token):
    status, body = request("GET", "/notifications/unread-count", token)
    return body["count"]


def notifications(token):
    status, body = request("GET", "/notifications?limit=50", token)
    return body


load_env()

print("\n========================================")
print(" LAMBKIN - CANCELAR QUIZ")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'qcx\\_%'")

mysql("""
SET @old := '%(old)s';
DELETE FROM quiz_answers WHERE attempt_id IN (SELECT id FROM quiz_attempts WHERE quiz_id IN (SELECT id FROM quizzes WHERE title LIKE 'QCX %%'));
DELETE FROM quiz_attempts WHERE quiz_id IN (SELECT id FROM quizzes WHERE title LIKE 'QCX %%');
DELETE FROM quiz_cancellations WHERE quiz_id IN (SELECT id FROM quizzes WHERE title LIKE 'QCX %%');
DELETE FROM quiz_options WHERE question_id IN (SELECT id FROM quiz_questions WHERE quiz_id IN (SELECT id FROM quizzes WHERE title LIKE 'QCX %%'));
DELETE FROM quiz_questions WHERE quiz_id IN (SELECT id FROM quizzes WHERE title LIKE 'QCX %%');
DELETE FROM quizzes WHERE title LIKE 'QCX %%';
-- Tudo que referencia os usuários de teste (de qualquer suíte)
DELETE FROM notifications WHERE FIND_IN_SET(user_id, @old) OR FIND_IN_SET(actor_user_id, @old);
DELETE FROM content_reports WHERE FIND_IN_SET(reporter_user_id, @old) OR FIND_IN_SET(resolved_by_user_id, @old);
DELETE FROM poll_votes WHERE FIND_IN_SET(user_id, @old);
DELETE FROM post_comments WHERE FIND_IN_SET(user_id, @old);
DELETE FROM post_reactions WHERE FIND_IN_SET(user_id, @old);
UPDATE posts SET pinned_by_user_id = NULL WHERE FIND_IN_SET(pinned_by_user_id, @old);
UPDATE invite_requests SET decided_by_user_id = NULL WHERE FIND_IN_SET(decided_by_user_id, @old);
DELETE FROM videos WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM video_categories WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM sheet_designs WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM recitatives WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM quiz_cancellations WHERE FIND_IN_SET(user_id, @old);
DELETE FROM user_tokens WHERE FIND_IN_SET(user_id, @old);
DELETE FROM notifications WHERE FIND_IN_SET(user_id, @old) OR FIND_IN_SET(actor_user_id, @old);
DELETE FROM poll_votes WHERE FIND_IN_SET(user_id, @old);
DELETE FROM polls WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'QCX %%';
DELETE FROM congregations WHERE name IN ('Congregação Qcx');

INSERT INTO congregations (name, status) VALUES ('Congregação Qcx', 'A');
SET @a := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'MINISTRY', 'MALE', 'Ministerio Qcx', 'QCX Ministerio', '1980-04-04', 'qcxmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'qcx_min', '%(hash)s', 0, NOW(3), 'A');
SET @min := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Ana Qcx', 'QCX Ana', '1985-04-04', 'qcxana@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'qcx_ana', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'MALE', 'Bruno Qcx', 'QCX Bruno', '1986-04-04', 'qcxbruno@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'qcx_bruno', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO quizzes (title, quiz_state, max_attempts, created_by_user_id) VALUES ('QCX Aberto', 'ACTIVE', 2, @min);
SET @q := LAST_INSERT_ID();
INSERT INTO quiz_questions (quiz_id, question_text, points, position) VALUES (@q, 'Quem venceu Golias?', 10, 1);
SET @qq := LAST_INSERT_ID();
INSERT INTO quiz_options (question_id, option_text, is_correct, position) VALUES (@qq, 'Davi', 1, 1), (@qq, 'Saul', 0, 2);

INSERT INTO quizzes (title, quiz_state, max_attempts, created_by_user_id) VALUES ('QCX Rascunho', 'DRAFT', 1, @min);
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

QUIZ = int(mysql("SELECT id FROM quizzes WHERE title = 'QCX Aberto'"))
DRAFT = int(mysql("SELECT id FROM quizzes WHERE title = 'QCX Rascunho'"))
QUESTION = int(mysql(f"SELECT id FROM quiz_questions WHERE quiz_id = {QUIZ}"))
RIGHT = int(mysql(f"SELECT id FROM quiz_options WHERE question_id = {QUESTION} AND is_correct = 1"))
ANA = login("qcx_ana")
BRUNO = login("qcx_bruno")

answer = {"answers": [{"questionId": QUESTION, "selectedOptionId": RIGHT}]}

status, body = request("POST", f"/quizzes/{QUIZ}/attempts/cancel", ANA, {"reason": "FUGIU"})
expect(status, 400, "1. Motivo inválido: 400", body)

status, body = request("POST", f"/quizzes/{DRAFT}/attempts/cancel", ANA, {"reason": "TAB_HIDDEN"})
check(status in (400, 403, 404), "2. Quiz que não está aberto não cancela", body)

status, body = request("POST", f"/quizzes/{QUIZ}/attempts/cancel", ANA, {"reason": "TAB_HIDDEN"})
check(status == 201 and body["recorded"] is True and body["attemptsRemaining"] == 1,
      "3. Trocar de aba cancela e gasta 1 de 2 tentativas", body)

status, body = request("GET", f"/quizzes/{QUIZ}", ANA)
check(status == 200 and body["myAttemptsCount"] == 1 and body["myCancelledCount"] == 1,
      "4. O quiz mostra 1 tentativa usada (cancelada)", body)

status, body = request("POST", f"/quizzes/{QUIZ}/attempts", ANA, answer)
check(status == 201 and body["attemptsRemaining"] == 0, "5. A segunda tentativa ainda dá para responder", body)

status, body = request("POST", f"/quizzes/{QUIZ}/attempts", ANA, answer)
expect(status, 400, "6. Depois de 1 cancelada + 1 respondida, acabou (limite 2)", body)

status, body = request("POST", f"/quizzes/{QUIZ}/attempts/cancel", ANA, {"reason": "LEFT_PAGE"})
check(status == 201 and body["recorded"] is False, "7. Sem tentativas, cancelar não registra nada", body)

status, body = request("POST", f"/quizzes/{QUIZ}/attempts/cancel", BRUNO, {"reason": "GAVE_UP"})
expect(status, 201, "8. Bruno desiste", body)
status, body = request("POST", f"/quizzes/{QUIZ}/attempts/cancel", BRUNO, {"reason": "LEFT_PAGE"})
check(status == 201 and body["attemptsRemaining"] == 0, "9. Bruno sai de novo: gastou as 2", body)

status, body = request("GET", f"/quizzes/{QUIZ}/ranking", ANA)
names = [row["user"]["username"] for row in body] if isinstance(body, list) else []
check(status == 200 and names == ["qcx_ana"], "10. Cancelamentos não entram no ranking do quiz", body)

status, body = request("GET", f"/quizzes/{QUIZ}/my-attempts", ANA)
check(status == 200 and len(body) == 1, "11. 'Minhas tentativas' lista só a respondida", body)

count = mysql("SELECT COUNT(*) FROM audit_logs WHERE action = 'QUIZ_ATTEMPT_CANCEL' AND user_id IN (SELECT id FROM users WHERE username LIKE 'qcx\\_%%')".replace("%%", "%"))
check(int(count) == 3, "12. Cada cancelamento registrado vai para a auditoria", count)

print(f"\n[PASS] {PASSED} verificações de cancelar quiz concluídas")
