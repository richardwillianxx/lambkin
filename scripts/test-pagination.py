#!/usr/bin/env python3
"""
Lambkin — paginação nas listas da administração.

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-pagination.sh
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
print(" LAMBKIN - PAGINAÇÃO (ADMINISTRAÇÃO)")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'pag\\_%'")

people_sql = "\n".join(
    f"INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, status) "
    f"VALUES (@a, 'LAMB', 'MALE', 'PAGX Pessoa {i:02d}', 'PAGX {i:02d}', '2015-01-01', 'A');"
    for i in range(25)
)

mysql("""
SET @old := '%(old)s';
-- Tudo que referencia os usuários de teste (de qualquer suíte)
DELETE FROM notifications WHERE FIND_IN_SET(user_id, @old) OR FIND_IN_SET(actor_user_id, @old);
DELETE FROM content_reports WHERE FIND_IN_SET(reporter_user_id, @old) OR FIND_IN_SET(resolved_by_user_id, @old);
DELETE FROM poll_votes WHERE FIND_IN_SET(user_id, @old);
DELETE FROM post_comments WHERE FIND_IN_SET(user_id, @old);
DELETE FROM post_reactions WHERE post_id IN (SELECT id FROM (SELECT id FROM posts WHERE FIND_IN_SET(author_user_id, @old)) AS t);
DELETE FROM post_comments WHERE post_id IN (SELECT id FROM (SELECT id FROM posts WHERE FIND_IN_SET(author_user_id, @old)) AS t);
DELETE FROM posts WHERE FIND_IN_SET(author_user_id, @old);
DELETE FROM post_reactions WHERE FIND_IN_SET(user_id, @old);
UPDATE posts SET pinned_by_user_id = NULL WHERE FIND_IN_SET(pinned_by_user_id, @old);
UPDATE invite_requests SET decided_by_user_id = NULL WHERE FIND_IN_SET(decided_by_user_id, @old);
DELETE FROM videos WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM video_categories WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM sheet_designs WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM recitatives WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM quiz_cancellations WHERE FIND_IN_SET(user_id, @old);
DELETE FROM user_tokens WHERE FIND_IN_SET(user_id, @old);
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'PAG%%';
DELETE FROM congregations WHERE name = 'Congregação Pag';

INSERT INTO congregations (name, status) VALUES ('Congregação Pag', 'A');
SET @a := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'MINISTRY', 'MALE', 'Admin Pag', 'PAG Admin', '1980-01-01', 'pagadmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'pag_admin', '%(hash)s', 1, NOW(3), 'A');
%(people)s
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%(people)s", people_sql).replace("%%", "%"))

ADMIN = login("pag_admin")

status, body = request("GET", "/people?search=PAGX&page=1&limit=10", ADMIN)
check(status == 200 and body["total"] == 25 and body["totalPages"] == 3 and len(body["items"]) == 10,
      "1. Pessoas: página 1 de 3, 10 por página", {k: v for k, v in body.items() if k != "items"})
check(body["items"][0]["full_name"] == "PAGX Pessoa 00", "2. Ordem alfabética", body["items"][0]["full_name"])

status, body = request("GET", "/people?search=PAGX&page=3&limit=10", ADMIN)
check(len(body["items"]) == 5 and body["items"][-1]["full_name"] == "PAGX Pessoa 24", "3. Última página com o resto", len(body["items"]))

status, body = request("GET", "/people?search=PAGX&page=9&limit=10", ADMIN)
check(body["items"] == [] and body["total"] == 25, "4. Página além do fim vem vazia", body)

status, body = request("GET", "/people?search=PAGX", ADMIN)
check(isinstance(body, list) and len(body) == 25, "5. Sem page continua devolvendo a lista inteira (compatível)", type(body).__name__)

status, body = request("GET", "/people?page=1&limit=500", ADMIN)
expect(status, 400, "6. limit acima de 100: 400", body)

status, body = request("GET", "/people?page=0", ADMIN)
expect(status, 400, "7. page 0: 400", body)

status, body = request("GET", "/users?search=pag_&page=1&limit=5", ADMIN)
check(status == 200 and body["total"] >= 1 and "items" in body and body["page"] == 1, "8. Contas paginadas", body)

status, body = request("GET", "/users?search=pag_", ADMIN)
check(isinstance(body, list), "9. Contas sem page: lista (compatível)", type(body).__name__)

# Feed: "Carregar mais" não repete nem pula, mesmo com datas fora da ordem dos ids
ADMIN_ID = int(mysql("SELECT id FROM users WHERE username = 'pag_admin'"))
mysql("".join(
    f"INSERT INTO posts (author_user_id, congregation_id, caption, created_at) VALUES ({ADMIN_ID}, NULL, 'PAGX feed {i}', NOW(3) - INTERVAL {i} DAY);"
    for i in range(7)
))
seen, before = [], None
for _ in range(5):
    path = f"/posts?authorUserId={ADMIN_ID}&limit=3" + (f"&before={before}" if before else "")
    status, page = request("GET", path, ADMIN)
    if not page:
        break
    seen += [post["id"] for post in page]
    before = page[-1]["id"]
check(len(seen) == 7 and len(set(seen)) == 7 and seen == sorted(seen, reverse=True),
      "10. Feed paginado: 7 publicações, sem repetir nem pular, da mais nova para a mais antiga", seen)

print(f"\n[PASS] {PASSED} verificações de paginação concluídas")
