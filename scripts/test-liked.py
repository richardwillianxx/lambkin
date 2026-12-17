#!/usr/bin/env python3
"""
Lambkin — "Minhas curtidas".

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-liked.sh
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
print(" LAMBKIN - MINHAS CURTIDAS")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'like\\_%'")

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
DELETE FROM post_reactions WHERE FIND_IN_SET(user_id, @old)
   OR post_id IN (SELECT id FROM posts WHERE FIND_IN_SET(author_user_id, @old));
DELETE FROM posts WHERE FIND_IN_SET(author_user_id, @old);
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'LIKE %%';
DELETE FROM congregations WHERE name = 'Congregação Like';

INSERT INTO congregations (name, status) VALUES ('Congregação Like', 'A');
SET @a := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Lia Like', 'LIKE Lia', '1990-05-05', 'likelia@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'like_lia', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'MALE', 'Leo Like', 'LIKE Leo', '1990-05-05', 'likeleo@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'like_leo', '%(hash)s', 0, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

LIA = login("like_lia")
LEO = login("like_leo")

posts = []
for i in range(4):
    status, p = request("POST", "/posts", LEO, {"caption": f"LIKE post {i}"})
    posts.append(p["id"])

request("POST", f"/posts/{posts[0]}/reaction", LIA, {"reactionType": "HEART"})
request("POST", f"/posts/{posts[1]}/reaction", LIA, {"reactionType": "CLAP"})
request("POST", f"/posts/{posts[2]}/reaction", LIA, {"reactionType": "HEART"})
request("POST", f"/posts/{posts[3]}/reaction", LEO, {"reactionType": "HEART"})

status, body = request("GET", "/posts/reacted", LIA)
check(status == 200 and [r["post"]["id"] for r in body] == [posts[2], posts[1], posts[0]],
      "1. Lista as publicações em que reagi, da reação mais recente para a mais antiga", body)
check(body[0]["reactionType"] == "HEART" and body[0]["post"]["myReaction"] == "HEART", "2. Mostra o tipo da reação", body[0])
check(posts[3] not in [r["post"]["id"] for r in body], "3. Não mostra reação de outra pessoa")

status, body = request("GET", "/posts/reacted?type=CLAP", LIA)
check([r["post"]["id"] for r in body] == [posts[1]], "4. Filtro por Aplausos", body)

status, body = request("GET", "/posts/reacted?type=XYZ", LIA)
expect(status, 400, "5. Tipo inválido: 400", body)

status, page1 = request("GET", "/posts/reacted?limit=2", LIA)
status, page2 = request("GET", f"/posts/reacted?limit=2&before={page1[-1]['reactionId']}", LIA)
check(len(page1) == 2 and [r["post"]["id"] for r in page2] == [posts[0]], "6. Paginação com before", page2)

request("DELETE", f"/posts/{posts[2]}/reaction", LIA)
status, body = request("GET", "/posts/reacted", LIA)
check(posts[2] not in [r["post"]["id"] for r in body], "7. Tirar a reação tira da lista", body)

request("DELETE", f"/posts/{posts[0]}", LEO)
status, body = request("GET", "/posts/reacted", LIA)
check(posts[0] not in [r["post"]["id"] for r in body], "8. Publicação excluída sai da lista", body)

print(f"\n[PASS] {PASSED} verificações de curtidas concluídas")
