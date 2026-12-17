#!/usr/bin/env python3
"""
Lambkin — comentários, notificações (sininho) e moderação (denúncias).

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-social.sh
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
print(" LAMBKIN - COMENTÁRIOS, SININHO E MODERAÇÃO")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'soc\\_%'")

mysql("""
SET @old := '%(old)s';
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
DELETE FROM content_reports WHERE FIND_IN_SET(reporter_user_id, @old) OR FIND_IN_SET(resolved_by_user_id, @old);
DELETE FROM post_comments WHERE FIND_IN_SET(user_id, @old)
   OR post_id IN (SELECT id FROM posts WHERE FIND_IN_SET(author_user_id, @old));
DELETE FROM post_reactions WHERE FIND_IN_SET(user_id, @old)
   OR post_id IN (SELECT id FROM posts WHERE FIND_IN_SET(author_user_id, @old));
DELETE FROM quiz_options WHERE question_id IN (SELECT q.id FROM quiz_questions q JOIN quizzes z ON z.id = q.quiz_id WHERE FIND_IN_SET(z.created_by_user_id, @old));
DELETE FROM quiz_questions WHERE quiz_id IN (SELECT id FROM quizzes WHERE FIND_IN_SET(created_by_user_id, @old));
DELETE FROM quizzes WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM posts WHERE FIND_IN_SET(author_user_id, @old);
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'SOC %%';
DELETE FROM congregations WHERE name = 'Congregação Teste Social';

INSERT INTO congregations (name, status) VALUES ('Congregação Teste Social', 'A');
SET @cid := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@cid, 'MINISTRY', 'MALE', 'Admin Social', 'SOC Admin', '1990-01-01', 'socadmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'soc_admin', '%(hash)s', 1, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@cid, 'ASSISTANT', 'FEMALE', 'Ana Social', 'SOC Ana', '1992-02-02', 'socana@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'soc_ana', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@cid, 'GUARDIAN', 'MALE', 'Bruno Social', 'SOC Bruno', '1993-03-03', 'socbruno@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'soc_bruno', '%(hash)s', 0, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

ADMIN = login("soc_admin")
ANA = login("soc_ana")
BRUNO = login("soc_bruno")
ANA_ID = int(mysql("SELECT id FROM users WHERE username = 'soc_ana'"))

# ---------------------------------------------------------------- comentários
status, post = request("POST", "/posts", ANA, {"caption": "SOC post da Ana"})
expect(status, 201, "1. Ana publica", post)
POST_ID = post["id"]

status, body = request("POST", f"/posts/{POST_ID}/comments", BRUNO, {"body": "  Que bênção!  "})
expect(status, 201, "2. Bruno comenta", body)
check(body["body"] == "Que bênção!" and body["canDelete"] and not body["canReport"], "3. Comentário sem espaços nas pontas; autor pode apagar e não denunciar o próprio", body)
BRUNO_COMMENT = body["id"]

status, body = request("POST", f"/posts/{POST_ID}/comments", BRUNO, {"body": "   "})
expect(status, 400, "4. Comentário vazio é recusado", body)

status, body = request("POST", f"/posts/{POST_ID}/comments", BRUNO, {"body": "x" * 1001})
expect(status, 400, "5. Comentário com mais de 1000 caracteres é recusado", body)

status, body = request("POST", f"/posts/{POST_ID}/comments", ANA, {"body": "Amém, obrigada!"})
expect(status, 201, "6. Ana responde no próprio post", body)
ANA_COMMENT = body["id"]

status, body = request("GET", f"/posts/{POST_ID}/comments", ANA)
check(status == 200 and [c["id"] for c in body["items"]] == [BRUNO_COMMENT, ANA_COMMENT] and body["hasMore"] is False,
      "7. Lista em ordem de criação", body)
check(body["items"][0]["canReport"] and not body["items"][0]["canDelete"], "8. Ana pode denunciar o comentário do Bruno, mas não apagar", body["items"][0])

status, body = request("GET", f"/posts/{POST_ID}/comments?limit=1", ANA)
check(len(body["items"]) == 1 and body["hasMore"], "9. Paginação: limit=1 indica que há mais", body)
status, body = request("GET", f"/posts/{POST_ID}/comments?after={BRUNO_COMMENT}", ANA)
check([c["id"] for c in body["items"]] == [ANA_COMMENT], "10. Paginação: after traz o próximo", body)

status, body = request("GET", f"/posts/{POST_ID}", ANA)
check(body.get("commentCount") == 2, "11. Publicação mostra o total de comentários", body.get("commentCount"))

status, body = request("DELETE", f"/posts/{POST_ID}/comments/{BRUNO_COMMENT}", ANA)
expect(status, 403, "12. Ana não apaga comentário do Bruno", body)

status, body = request("DELETE", f"/posts/{POST_ID}/comments/{ANA_COMMENT}", ANA)
expect(status, 200, "13. Ana apaga o próprio comentário", body)

status, body = request("GET", f"/posts/{POST_ID}", ANA)
check(body["commentCount"] == 1, "14. Total de comentários atualizado", body["commentCount"])

status, body = request("DELETE", f"/posts/{POST_ID}/comments/{ANA_COMMENT}", ANA)
expect(status, 404, "15. Apagar de novo responde 404", body)

status, body = request("GET", "/posts/999999999/comments", ANA)
expect(status, 404, "16. Comentários de publicação inexistente: 404", body)

# ---------------------------------------------------------------- sininho
items = notifications(ANA)
comment_notes = [n for n in items if n["type"] == "POST_COMMENT" and n["entityId"] == POST_ID]
check(len(comment_notes) == 1 and comment_notes[0]["actor"]["name"] == "SOC Bruno" and comment_notes[0]["preview"] == "Que bênção!",
      "17. Ana recebe aviso do comentário do Bruno (e não do próprio)", items)

request("POST", f"/posts/{POST_ID}/reaction", BRUNO, {"reactionType": "HEART"})
request("POST", f"/posts/{POST_ID}/reaction", BRUNO, {"reactionType": "CLAP"})
items = notifications(ANA)
check(len([n for n in items if n["type"] == "POST_REACTION"]) == 1,
      "18. Reagir e trocar de reação gera um só aviso", items)

request("POST", f"/posts/{POST_ID}/reaction", ANA, {"reactionType": "HEART"})
items = notifications(ANA)
check(len([n for n in items if n["type"] == "POST_REACTION"]) == 1, "19. Reagir no próprio post não avisa a si mesma", items)

count = unread(ANA)
check(count == 2, "20. Contador de não lidas = 2", count)

first = notifications(ANA)[0]
status, body = request("POST", f"/notifications/{first['id']}/read", ANA)
expect(status, 201, "21. Marcar uma como lida", body)
check(unread(ANA) == 1, "22. Contador cai para 1")

status, body = request("POST", f"/notifications/{first['id']}/read", BRUNO)
expect(status, 404, "23. Bruno não mexe na notificação da Ana", body)

status, body = request("POST", "/notifications/read-all", ANA)
check(status == 201 and unread(ANA) == 0, "24. Marcar todas como lidas zera o contador", body)

page = notifications(ANA)
status, older = request("GET", f"/notifications?before={page[0]['id']}", ANA)
check(all(n["id"] < page[0]["id"] for n in older), "25. Paginação do sininho com before", older)

# Quiz publicado avisa todo mundo (menos quem publicou)
status, quiz = request("POST", "/quizzes", ANA, {"title": "SOC Quiz da semana", "maxAttempts": 1})
expect(status, 201, "26. Ana cria quiz", quiz)
status, body = request("PUT", f"/quizzes/{quiz['id']}/structure", ANA, {"questions": [
    {"questionText": "SOC 1+1?", "points": 1, "position": 1, "options": [
        {"optionText": "2", "isCorrect": True, "position": 1},
        {"optionText": "3", "isCorrect": False, "position": 2}]}]})
expect(status, 200, "27. Perguntas do quiz", body)
status, body = request("PATCH", f"/quizzes/{quiz['id']}/state", ANA, {"quizState": "ACTIVE"})
check(status in (200, 201), "28. Quiz publicado", body)
bruno_quiz = [n for n in notifications(BRUNO) if n["type"] == "QUIZ_PUBLISHED" and n["entityId"] == quiz["id"]]
ana_quiz = [n for n in notifications(ANA) if n["type"] == "QUIZ_PUBLISHED" and n["entityId"] == quiz["id"]]
check(len(bruno_quiz) == 1 and bruno_quiz[0]["preview"] == "SOC Quiz da semana" and not ana_quiz,
      "29. Bruno recebe 'quiz novo'; Ana (quem publicou) não", {"bruno": bruno_quiz, "ana": ana_quiz})

# ---------------------------------------------------------------- moderação
status, body = request("POST", "/reports", BRUNO, {"targetType": "POST", "targetId": POST_ID, "reason": "OFFENSIVE", "details": "Teste"})
expect(status, 201, "30. Bruno denuncia o post da Ana", body)

status, body = request("POST", "/reports", BRUNO, {"targetType": "POST", "targetId": POST_ID, "reason": "SPAM"})
expect(status, 409, "31. Denunciar o mesmo conteúdo de novo: 409", body)

status, body = request("POST", "/reports", ANA, {"targetType": "POST", "targetId": POST_ID, "reason": "SPAM"})
expect(status, 400, "32. Não dá para denunciar o próprio conteúdo", body)

status, body = request("POST", "/reports", ANA, {"targetType": "COMMENT", "targetId": BRUNO_COMMENT, "reason": "INAPPROPRIATE"})
expect(status, 201, "33. Ana denuncia o comentário do Bruno", body)

status, body = request("POST", "/reports", ANA, {"targetType": "POST", "targetId": 999999999, "reason": "SPAM"})
expect(status, 404, "34. Denunciar conteúdo inexistente: 404", body)

status, body = request("POST", "/reports", ANA, {"targetType": "POST", "targetId": POST_ID, "reason": "QUALQUER"})
expect(status, 400, "35. Motivo inválido: 400", body)

check(any(n["type"] == "REPORT_CREATED" for n in notifications(ADMIN)), "36. Admin recebe aviso de denúncia nova")

status, body = request("GET", "/admin/reports", ANA)
expect(status, 403, "37. Não-admin não vê a fila", body)

status, body = request("GET", "/admin/reports/pending-count", ADMIN)
check(status == 200 and body["count"] >= 2, "38. Contador de pendências do admin", body)

status, queue = request("GET", "/admin/reports", ADMIN)
mine = {(g["targetType"], g["targetId"]): g for g in queue}
post_group = mine.get(("POST", POST_ID))
check(post_group and post_group["reportsCount"] == 1 and post_group["target"]["authorName"] == "SOC Ana"
      and post_group["reports"][0]["details"] == "Teste" and post_group["reasons"] == {"OFFENSIVE": 1},
      "39. Fila mostra o conteúdo, o autor e o motivo", post_group)

status, body = request("POST", "/admin/reports/resolve", ANA, {"targetType": "POST", "targetId": POST_ID, "action": "HIDE"})
expect(status, 403, "40. Não-admin não decide", body)

status, body = request("POST", "/admin/reports/resolve", ADMIN, {"targetType": "COMMENT", "targetId": BRUNO_COMMENT, "action": "KEEP"})
expect(status, 201, "41. Admin mantém o comentário", body)
status, body = request("GET", f"/posts/{POST_ID}/comments", BRUNO)
check(any(c["id"] == BRUNO_COMMENT for c in body["items"]), "42. Comentário mantido continua visível", body)

status, body = request("POST", "/admin/reports/resolve", ADMIN, {"targetType": "POST", "targetId": POST_ID, "action": "HIDE"})
expect(status, 201, "43. Admin oculta o post", body)

status, body = request("GET", f"/posts/{POST_ID}", BRUNO)
expect(status, 404, "44. Post ocultado some para todos", body)

moderated = mysql(f"SELECT moderated_at IS NOT NULL FROM posts WHERE id = {POST_ID}")
check(moderated == "1", "45. Post marcado como ocultado pela moderação", moderated)

hidden_note = [n for n in notifications(ANA) if n["type"] == "CONTENT_HIDDEN"]
check(len(hidden_note) == 1, "46. Ana é avisada de que o post foi ocultado", hidden_note)

status, body = request("POST", "/admin/reports/resolve", ADMIN, {"targetType": "POST", "targetId": POST_ID, "action": "KEEP"})
expect(status, 400, "47. Resolver de novo: não há pendências", body)

status, hidden = request("GET", "/admin/reports?status=HIDDEN", ADMIN)
group = next((g for g in hidden if g["targetType"] == "POST" and g["targetId"] == POST_ID), None)
check(group and group["resolvedBy"] == "SOC Admin" and group["target"]["active"] is False,
      "48. Histórico de ocultados mostra quem decidiu", group)

audit = mysql(f"SELECT COUNT(*) FROM audit_logs WHERE action = 'REPORT_RESOLVE' AND entity_id = {POST_ID}")
check(audit == "1", "49. Decisão registrada na auditoria", audit)

status, body = request("POST", f"/posts/{POST_ID}/comments", BRUNO, {"body": "oi"})
expect(status, 404, "50. Não dá para comentar em post ocultado", body)

# Anti-spam de comentários
status, post2 = request("POST", "/posts", ANA, {"caption": "SOC post 2"})
codes = [request("POST", f"/posts/{post2['id']}/comments", BRUNO, {"body": f"c{i}"})[0] for i in range(11)]
check(codes[:9].count(201) == 9 and codes[-1] == 429, "51. Mais de 10 comentários por minuto: 429", codes)

print(f"\n[PASS] {PASSED} verificações de comentários, sininho e moderação concluídas")
