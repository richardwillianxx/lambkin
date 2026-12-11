#!/usr/bin/env python3
"""
Lambkin — testes de integração dos endpoints da V1:
health, congregações, perfil (/me), contas (admin), revisão de tentativa,
ranking geral, feed paginado e auditoria automática.

Requer: API em http://localhost:3000 e o container lambkin-db (docker compose).
Uso: bash scripts/test-v1-api.sh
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
            print(json.dumps(detail, ensure_ascii=False, indent=2)[:2000])
        sys.exit(1)


def expect(status, expected, name, body=None):
    check(status == expected, f"{name} (HTTP {expected})", {"status": status, "body": body})


def login(username, password=PASSWORD):
    status, body = request("POST", "/auth/login", body={"username": username, "password": password})
    expect(status, 201, f"Login de {username}", body)
    return body["accessToken"]


# ----------------------------------------------------------------------------
# Preparação
# ----------------------------------------------------------------------------

load_env()

print("\n========================================")
print(" LAMBKIN - TESTES V1 (perfil, contas, ranking...)")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)

OLD_IDS = mysql("SELECT GROUP_CONCAT(id) FROM users WHERE username LIKE 'v1\\_%'")
OLD_IDS = OLD_IDS if OLD_IDS and OLD_IDS != "NULL" else "0"

mysql("""
SET @cid := (SELECT id FROM congregations WHERE name = 'Congregação Teste V1' LIMIT 1);
SET @cid2 := (SELECT id FROM congregations WHERE name = 'Congregação Teste V1 Nova' LIMIT 1);

DELETE FROM quiz_answers WHERE attempt_id IN (
  SELECT id FROM quiz_attempts WHERE user_id IN (%(ids)s)
  OR quiz_id IN (SELECT id FROM quizzes WHERE created_by_user_id IN (%(ids)s))
);
DELETE FROM quiz_attempts WHERE user_id IN (%(ids)s)
  OR quiz_id IN (SELECT id FROM quizzes WHERE created_by_user_id IN (%(ids)s));
DELETE FROM quiz_options WHERE question_id IN (
  SELECT id FROM quiz_questions WHERE quiz_id IN (
    SELECT id FROM quizzes WHERE created_by_user_id IN (%(ids)s)));
DELETE FROM quiz_questions WHERE quiz_id IN (
  SELECT id FROM quizzes WHERE created_by_user_id IN (%(ids)s));
DELETE FROM quizzes WHERE created_by_user_id IN (%(ids)s);
DELETE FROM post_reactions WHERE user_id IN (%(ids)s)
  OR post_id IN (SELECT id FROM posts WHERE author_user_id IN (%(ids)s));
DELETE FROM posts WHERE author_user_id IN (%(ids)s);
DELETE FROM user_tokens WHERE user_id IN (%(ids)s);
-- Tabelas do bloco 1 (comentários, sininho, denúncias)
DELETE FROM notifications
WHERE user_id IN (%(ids)s)
   OR actor_user_id IN (%(ids)s);

DELETE FROM content_reports
WHERE reporter_user_id IN (%(ids)s)
   OR resolved_by_user_id IN (%(ids)s);

DELETE FROM post_comments
WHERE user_id IN (%(ids)s);

DELETE FROM user_sessions WHERE user_id IN (%(ids)s);
DELETE FROM audit_logs WHERE user_id IN (%(ids)s);
DELETE FROM users WHERE id IN (%(ids)s);
DELETE FROM people WHERE preferred_name LIKE 'V1 %';
DELETE FROM congregations WHERE id IN (@cid, @cid2);

INSERT INTO congregations (name, status) VALUES ('Congregação Teste V1', 'A');
SET @cid := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@cid, 'MINISTRY', 'MALE', 'Admin Teste V1', 'V1 Admin', '1990-01-01', 'v1admin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'v1_admin', '%(hash)s', 1, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@cid, 'ASSISTANT', 'FEMALE', 'Auxiliar Teste V1', 'V1 Assistant', '1992-02-02', 'v1assistant@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'v1_assistant', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@cid, 'LAMB', 'MALE', 'Cordeiro Teste V1', 'V1 Lamb', '2010-03-03', 'v1lamb@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'v1_lamb', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, whatsapp, status)
VALUES (@cid, 'LAMB', 'FEMALE', 'Cordeira Teste V1', 'V1 Lamb Two', '2011-04-04', '11999990001', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'v1_lamb_two', '%(hash)s', 0, NULL, 'A');
""".replace("%(hash)s", HASH).replace("%(ids)s", OLD_IDS))

LAMB_TWO_PERSON = int(mysql("SELECT id FROM people WHERE preferred_name = 'V1 Lamb Two'"))
LAMB_PERSON = int(mysql("SELECT id FROM people WHERE preferred_name = 'V1 Lamb'"))
CID = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Teste V1'"))

# ----------------------------------------------------------------------------
# Health
# ----------------------------------------------------------------------------

status, body = request("GET", "/health")
expect(status, 200, "1. /health responde", body)
check(body.get("database") == "up", "2. /health confirma o banco")

ADMIN = login("v1_admin")
ASSISTANT = login("v1_assistant")
LAMB = login("v1_lamb")

# ----------------------------------------------------------------------------
# /auth/me traz dados para a UI
# ----------------------------------------------------------------------------

status, body = request("GET", "/auth/me", LAMB)
expect(status, 200, "3. /auth/me", body)
check(body.get("birthDate") == "2010-03-03", "4. /auth/me traz birthDate (regra de Modo Jovem)", body)
check(body.get("congregation", {}).get("id") == CID, "5. /auth/me traz a congregação", body)

# ----------------------------------------------------------------------------
# Congregações
# ----------------------------------------------------------------------------

status, body = request("GET", "/congregations", LAMB)
expect(status, 200, "6. Usuário lista congregações ativas", body)
check(any(c["id"] == CID for c in body), "7. Lista contém a congregação do usuário")

status, body = request("POST", "/congregations", LAMB, {"name": "Congregação Teste V1 Nova"})
expect(status, 403, "8. Usuário comum não cria congregação", body)

status, body = request("POST", "/congregations", ADMIN, {"name": "Congregação Teste V1 Nova", "state": "sp"})
expect(status, 201, "9. Admin cria congregação", body)
NEW_CID = body["id"]
check(body["state"] == "SP", "10. UF normalizada em maiúsculas", body)

status, body = request("PATCH", f"/congregations/{NEW_CID}", ADMIN, {"status": "I"})
expect(status, 200, "11. Admin inativa congregação", body)

status, body = request("GET", f"/congregations/{NEW_CID}", LAMB)
expect(status, 404, "12. Congregação inativa não aparece para usuário comum", body)

# ----------------------------------------------------------------------------
# Perfil (/me)
# ----------------------------------------------------------------------------

status, body = request("GET", "/me", LAMB)
expect(status, 200, "13. /me retorna o perfil", body)
check(body["person"]["age"] >= 14, "14. /me calcula a idade", body)
check("password_hash" not in json.dumps(body), "15. /me não expõe password_hash")

status, body = request("PATCH", "/me", LAMB, {"city": "São Paulo", "state": "sp"})
expect(status, 200, "16. Usuário edita o próprio endereço", body)
check(body["person"]["state"] == "SP", "17. Endereço salvo", body)

status, body = request("PATCH", "/me", LAMB, {"fullName": "Outro Nome"})
expect(status, 400, "18. Usuário não altera o próprio nome (campo não permitido)", body)

status, body = request("PATCH", "/me", LAMB, {"email": None})
expect(status, 400, "19. Não remove o único contato de recuperação", body)

status, body = request("PATCH", "/me", LAMB, {"email": "v1admin@example.com"})
expect(status, 409, "20. E-mail de outra pessoa é recusado", body)

LAMB_SECOND_SESSION = login("v1_lamb")

status, body = request("POST", "/me/password", LAMB, {"currentPassword": "errada", "newPassword": "NovaSenha1"})
expect(status, 400, "21. Troca de senha exige a senha atual", body)

status, body = request("POST", "/me/password", LAMB, {"currentPassword": PASSWORD, "newPassword": "NovaSenha1"})
expect(status, 201, "22. Usuário troca a própria senha", body)

status, body = request("GET", "/auth/me", LAMB)
expect(status, 200, "23. Sessão atual continua válida", body)

status, body = request("GET", "/auth/me", LAMB_SECOND_SESSION)
expect(status, 401, "24. Outras sessões são encerradas", body)

LAMB = login("v1_lamb", "NovaSenha1")

# ----------------------------------------------------------------------------
# Contas (admin)
# ----------------------------------------------------------------------------

status, body = request("GET", "/users", LAMB)
expect(status, 403, "25. Usuário comum não lista contas", body)

status, body = request("GET", "/users?search=v1_", ADMIN)
expect(status, 200, "26. Admin lista contas", body)
check(len(body) >= 4, "27. Busca encontra as contas de teste", body)

status, body = request("GET", f"/people/{LAMB_PERSON}", LAMB)
expect(status, 403, "28. Usuário comum não consulta dados de outra pessoa", body)

status, body = request("PATCH", f"/people/{LAMB_PERSON}/account", ADMIN, {"status": "I"})
expect(status, 200, "29. Admin inativa conta", body)

status, body = request("GET", "/auth/me", LAMB)
expect(status, 401, "30. Conta inativada perde a sessão", body)

status, body = request("POST", "/auth/login", body={"username": "v1_lamb", "password": "NovaSenha1"})
expect(status, 401, "31. Conta inativada não faz login", body)

status, body = request("PATCH", f"/people/{LAMB_PERSON}/account", ADMIN, {"status": "A"})
expect(status, 200, "32. Admin reativa conta", body)

status, body = request("POST", f"/people/{LAMB_PERSON}/account/password", ADMIN, {"newPassword": "Redefinida1"})
expect(status, 201, "33. Admin redefine a senha da conta", body)

LAMB = login("v1_lamb", "Redefinida1")

status, body = request("POST", "/auth/login", body={"username": "v1_lamb_two", "password": PASSWORD})
expect(status, 401, "34. Conta não verificada não faz login", body)
check(isinstance(body, dict) and body.get("code") == "ACCOUNT_NOT_VERIFIED", "35. Erro informa ACCOUNT_NOT_VERIFIED", body)

status, body = request("POST", f"/people/{LAMB_TWO_PERSON}/account/verify", ADMIN, {"channel": "WHATSAPP"})
expect(status, 201, "36. Admin marca a conta como verificada", body)

LAMB_TWO = login("v1_lamb_two")

ADMIN_ID = int(mysql("SELECT person_id FROM users WHERE username = 'v1_admin'"))
status, body = request("PATCH", f"/people/{ADMIN_ID}/account", ADMIN, {"isSystemAdmin": False})
expect(status, 400, "37. Admin não remove o próprio acesso", body)

# ----------------------------------------------------------------------------
# isSystemAdmin vem do banco, não do token
# ----------------------------------------------------------------------------

ASSISTANT_PERSON = int(mysql("SELECT person_id FROM users WHERE username = 'v1_assistant'"))
status, body = request("PATCH", f"/people/{ASSISTANT_PERSON}/account", ADMIN, {"isSystemAdmin": True})
expect(status, 200, "38. Admin promove auxiliar", body)

status, body = request("GET", "/users", ASSISTANT)
expect(status, 200, "39. Promoção vale sem novo login", body)

status, body = request("PATCH", f"/people/{ASSISTANT_PERSON}/account", ADMIN, {"isSystemAdmin": False})
expect(status, 200, "40. Admin revoga a promoção", body)

status, body = request("GET", "/users", ASSISTANT)
expect(status, 403, "41. Revogação vale imediatamente, mesmo com token antigo", body)

# ----------------------------------------------------------------------------
# Quiz: revisão da tentativa e ranking geral
# ----------------------------------------------------------------------------

status, body = request("POST", "/quizzes", ASSISTANT, {"title": "Quiz V1", "maxAttempts": 2})
expect(status, 201, "42. Auxiliar cria quiz", body)
QUIZ = body["id"]

status, body = request("PUT", f"/quizzes/{QUIZ}/structure", ASSISTANT, {"questions": [
    {"questionText": "Quem construiu a arca?", "points": 10, "position": 1, "options": [
        {"optionText": "Noé", "isCorrect": True, "position": 1},
        {"optionText": "Moisés", "isCorrect": False, "position": 2}]},
    {"questionText": "Quem derrotou Golias?", "points": 20, "position": 2, "options": [
        {"optionText": "Davi", "isCorrect": True, "position": 1},
        {"optionText": "Saul", "isCorrect": False, "position": 2}]},
]})
expect(status, 200, "43. Estrutura do quiz salva", body)

status, body = request("PATCH", f"/quizzes/{QUIZ}/state", ASSISTANT, {"quizState": "ACTIVE"})
expect(status, 200, "44. Quiz ativado", body)

status, quiz = request("GET", f"/quizzes/{QUIZ}", LAMB)
expect(status, 200, "45. Participante consulta o quiz", quiz)
check(quiz["questionCount"] == 2 and quiz["totalPoints"] == 30, "46. Quiz traz contagem e pontuação máxima", quiz)
check("is_correct" not in json.dumps(quiz), "47. Gabarito não vai para o participante")

q1, q2 = quiz["quiz_questions"]
wrong = [o for o in q2["quiz_options"] if o["option_text"] == "Saul"][0]
right1 = [o for o in q1["quiz_options"] if o["option_text"] == "Noé"][0]
right2 = [o for o in q2["quiz_options"] if o["option_text"] == "Davi"][0]

status, attempt = request("POST", f"/quizzes/{QUIZ}/attempts", LAMB, {"answers": [
    {"questionId": q1["id"], "selectedOptionId": right1["id"]},
    {"questionId": q2["id"], "selectedOptionId": wrong["id"]},
]})
expect(status, 201, "48. Primeira tentativa enviada", attempt)
check(attempt["score"] == 10 and attempt["attemptsRemaining"] == 1, "49. Resultado e tentativas restantes", attempt)

status, detail = request("GET", f"/quizzes/{QUIZ}/attempts/{attempt['id']}", LAMB)
expect(status, 200, "50. Participante revisa a tentativa", detail)
check(detail["correctAnswersRevealed"] is False, "51. Gabarito oculto enquanto há tentativas", detail)
check(all(a["correctOptionId"] is None for a in detail["answers"]), "52. correctOptionId ausente", detail)
check([a["isCorrect"] for a in detail["answers"]] == [True, False], "53. Acertos por pergunta", detail)

status, body = request("GET", f"/quizzes/{QUIZ}/attempts/{attempt['id']}", LAMB_TWO)
expect(status, 403, "54. Outro usuário não vê a tentativa", body)

status, attempt2 = request("POST", f"/quizzes/{QUIZ}/attempts", LAMB, {"answers": [
    {"questionId": q1["id"], "selectedOptionId": right1["id"]},
    {"questionId": q2["id"], "selectedOptionId": right2["id"]},
]})
expect(status, 201, "55. Segunda tentativa enviada", attempt2)

status, detail = request("GET", f"/quizzes/{QUIZ}/attempts/{attempt['id']}", LAMB)
check(detail["correctAnswersRevealed"] is True, "56. Gabarito revelado sem tentativas restantes", detail)

status, body = request("POST", f"/quizzes/{QUIZ}/attempts", LAMB_TWO, {"answers": [
    {"questionId": q1["id"], "selectedOptionId": right1["id"]},
    {"questionId": q2["id"], "selectedOptionId": wrong["id"]},
]})
expect(status, 201, "57. Outro participante responde", body)

status, quizzes = request("GET", "/quizzes", LAMB)
mine = [q for q in quizzes if q["id"] == QUIZ][0]
check(mine["myAttemptsCount"] == 2 and mine["myBestScore"] == 30, "58. Listagem traz meu desempenho", mine)

status, ranking = request("GET", f"/ranking?congregationId={CID}", LAMB)
expect(status, 200, "59. Ranking geral por congregação", ranking)
check(ranking["items"][0]["user"]["username"] == "v1_lamb", "60. Melhor tentativa conta no ranking geral", ranking)
check(ranking["items"][0]["totalScore"] == 30, "61. Soma usa a melhor tentativa", ranking)
check(ranking["me"] and ranking["me"]["position"] == 1, "62. Ranking informa minha posição", ranking)

# ----------------------------------------------------------------------------
# Feed paginado
# ----------------------------------------------------------------------------

ids = []
for index in range(3):
    status, body = request("POST", "/posts", LAMB, {"caption": f"Post V1 {index}"})
    expect(status, 201, f"63.{index} Post criado", body)
    ids.append(body["id"])

status, body = request("POST", f"/posts/{ids[-1]}/reaction", LAMB_TWO, {"reactionType": "CLAP"})
expect(status, 201, "64. Reação registrada", body)

LAMB_USER_ID = int(mysql("SELECT id FROM users WHERE username = 'v1_lamb'"))
status, page1 = request("GET", f"/posts?limit=2&authorUserId={LAMB_USER_ID}", LAMB)
expect(status, 200, "65. Feed com limite", page1)
check(len(page1) == 2 and page1[0]["id"] == ids[-1], "66. Feed em ordem decrescente", page1)
check(page1[0]["reactionCounts"]["CLAP"] == 1, "67. Feed traz contagem de reações", page1[0])
check(page1[0]["canManage"] is True, "68. Feed indica permissão de edição")

status, page2 = request("GET", f"/posts?limit=2&before={page1[-1]['id']}&authorUserId={LAMB_USER_ID}", LAMB)
check(len(page2) == 1 and page2[0]["id"] == ids[0], "69. Cursor busca a próxima página", page2)

status, body = request("GET", f"/posts/{ids[-1]}", LAMB_TWO)
check(body["myReaction"] == "CLAP" and body["canManage"] is False, "70. Detalhe traz minha reação e permissão", body)

# ----------------------------------------------------------------------------
# Auditoria automática
# ----------------------------------------------------------------------------

status, body = request("GET", "/admin/audit-logs?action=AUTH_LOGIN&limit=100", ADMIN)
expect(status, 200, "71. Auditoria consultável", body)
check(body["total"] > 0, "72. Login gera evento de auditoria", body)

for action in ["ACCOUNT_UPDATE", "ACCOUNT_PASSWORD_RESET", "QUIZ_STATE_CHANGE", "POST_CREATE", "PASSWORD_CHANGE", "CONGREGATION_CREATE"]:
    status, body = request("GET", f"/admin/audit-logs?action={action}", ADMIN)
    check(body["total"] > 0, f"73. Evento {action} registrado", body)

status, body = request("GET", "/admin/audit-logs?action=PASSWORD_CHANGE", ADMIN)
check("Redefinida1" not in json.dumps(body) and "NovaSenha1" not in json.dumps(body), "74. Senhas não vão para a auditoria")

print(f"\n[PASS] {PASSED} verificações\n")
