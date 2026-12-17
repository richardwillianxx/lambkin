#!/usr/bin/env python3
"""
Lambkin — avisos fixados no topo do feed.

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-pinned.sh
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
print(" LAMBKIN - AVISOS FIXADOS")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'pin\\_%'")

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
DELETE FROM post_comments WHERE post_id IN (SELECT id FROM posts WHERE FIND_IN_SET(author_user_id, @old));
DELETE FROM post_reactions WHERE post_id IN (SELECT id FROM posts WHERE FIND_IN_SET(author_user_id, @old));
DELETE FROM posts WHERE FIND_IN_SET(author_user_id, @old);
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'PIN %%';
DELETE FROM congregations WHERE name IN ('Congregação Pin A', 'Congregação Pin B');

INSERT INTO congregations (name, status) VALUES ('Congregação Pin A', 'A');
SET @a := LAST_INSERT_ID();
INSERT INTO congregations (name, status) VALUES ('Congregação Pin B', 'A');
SET @b := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'MINISTRY', 'MALE', 'Admin Pin', 'PIN Admin', '1990-01-01', 'pinadmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'pin_admin', '%(hash)s', 1, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'MINISTRY', 'MALE', 'Ministério Pin', 'PIN Ministerio', '1980-01-01', 'pinmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'pin_ministry', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Membro Pin', 'PIN Membro', '1985-01-01', 'pinmembro@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'pin_member', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'ASSISTANT', 'FEMALE', 'Outra Pin', 'PIN Outra', '1988-01-01', 'pinoutra@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'pin_other', '%(hash)s', 0, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

CA = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Pin A'"))
CB = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Pin B'"))

ADMIN = login("pin_admin")
MIN = login("pin_ministry")
MEMBER = login("pin_member")
OTHER = login("pin_other")

from datetime import datetime, timedelta, timezone

def iso(days=0, hours=0):
    return (datetime.now(timezone.utc) + timedelta(days=days, hours=hours)).isoformat()

def pinned_ids(token):
    status, body = request("GET", "/posts/pinned", token)
    return [p["id"] for p in body]

def feed_ids(token):
    status, body = request("GET", "/posts?limit=100", token)
    return [p["id"] for p in body]

status, notice = request("POST", "/posts", MIN, {"caption": "PIN Ensaio geral sábado às 15h", "congregationId": CA})
expect(status, 201, "1. Ministério publica em nome da congregação A", notice)
NOTICE = notice["id"]

status, personal = request("POST", "/posts", MEMBER, {"caption": "PIN post pessoal"})
expect(status, 201, "2. Membro publica um post pessoal", personal)

status, body = request("GET", f"/posts/{NOTICE}", MIN)
check(body["canPin"] is True and body["pinnedUntil"] is None, "3. Ministério da congregação pode fixar", body)

status, body = request("GET", f"/posts/{NOTICE}", MEMBER)
check(body["canPin"] is False, "4. Membro comum não pode fixar", body["canPin"])

status, body = request("POST", f"/posts/{NOTICE}/pin", MEMBER, {"until": iso(days=3)})
expect(status, 403, "5. Membro tenta fixar: 403", body)

status, body = request("POST", f"/posts/{NOTICE}/pin", OTHER, {"until": iso(days=3)})
expect(status, 403, "6. Auxiliar de outra congregação tenta fixar: 403", body)

status, body = request("POST", f"/posts/{personal['id']}/pin", ADMIN, {"until": iso(days=3)})
expect(status, 403, "7. Post pessoal não pode ser fixado (nem pelo admin)", body)

status, body = request("POST", f"/posts/{NOTICE}/pin", MIN, {"until": iso(hours=-1)})
expect(status, 400, "8. Data no passado: 400", body)

status, body = request("POST", f"/posts/{NOTICE}/pin", MIN, {"until": iso(days=31)})
expect(status, 400, "9. Mais de 30 dias: 400", body)

status, body = request("POST", f"/posts/{NOTICE}/pin", MIN, {"until": "amanhã"})
expect(status, 400, "10. Data inválida: 400", body)

status, body = request("POST", f"/posts/{NOTICE}/pin", MIN, {"until": iso(days=3)})
check(status == 201 and body["pinnedUntil"] is not None, "11. Ministério fixa por 3 dias", body)

check(NOTICE in pinned_ids(MEMBER), "12. Membro da congregação A vê o aviso no topo")
check(NOTICE not in feed_ids(MEMBER), "13. ... e ele não se repete no feed")
check(personal["id"] in feed_ids(MEMBER), "14. Posts não fixados continuam no feed")
check(NOTICE not in pinned_ids(OTHER), "15. Congregação B não vê o aviso da A no topo")
check(NOTICE in feed_ids(OTHER), "16. ... mas vê a publicação normalmente no feed")
check(NOTICE in pinned_ids(ADMIN), "17. Admin vê os avisos de todas as congregações")

notes = [n for n in notifications(MEMBER) if n["type"] == "PINNED_NOTICE" and n["entityId"] == NOTICE]
check(len(notes) == 1 and notes[0]["preview"] == "PIN Ensaio geral sábado às 15h", "18. Membro da congregação A recebe o aviso no sininho", notes)
check(not [n for n in notifications(OTHER) if n["type"] == "PINNED_NOTICE"], "19. Congregação B não recebe")
check(not [n for n in notifications(MIN) if n["type"] == "PINNED_NOTICE"], "20. Quem fixou não é avisado")

status, body = request("POST", f"/posts/{NOTICE}/pin", MIN, {"until": iso(days=7)})
check(status == 201, "21. Mudar a data do aviso", body)
notes = [n for n in notifications(MEMBER) if n["type"] == "PINNED_NOTICE" and n["entityId"] == NOTICE]
check(len(notes) == 1, "22. Mudar a data não avisa de novo", notes)

mysql(f"UPDATE posts SET pinned_until = NOW(3) - INTERVAL 1 MINUTE WHERE id = {NOTICE}")
check(NOTICE not in pinned_ids(MEMBER), "23. Passou da data: sai do topo sozinho")
check(NOTICE in feed_ids(MEMBER), "24. ... e volta para o feed normal")
status, body = request("GET", f"/posts/{NOTICE}", MEMBER)
check(body["pinnedUntil"] is None, "25. pinnedUntil vencido aparece como nulo", body["pinnedUntil"])

status, body = request("POST", f"/posts/{NOTICE}/pin", ADMIN, {"until": iso(days=1)})
check(status == 201 and NOTICE in pinned_ids(MEMBER), "26. Admin fixa de novo", body)

status, body = request("DELETE", f"/posts/{NOTICE}/pin", MEMBER)
expect(status, 403, "27. Membro não desafixa", body)

status, body = request("DELETE", f"/posts/{NOTICE}/pin", MIN)
check(status == 200 and body["pinnedUntil"] is None and NOTICE not in pinned_ids(MEMBER), "28. Ministério desafixa", body)

for i in range(4):
    s, p = request("POST", "/posts", MIN, {"caption": f"PIN aviso {i}", "congregationId": CA})
    request("POST", f"/posts/{p['id']}/pin", MIN, {"until": iso(days=2)})
check(len(pinned_ids(MEMBER)) == 3, "29. No máximo 3 avisos no topo", pinned_ids(MEMBER))

audit = mysql(f"SELECT COUNT(*) FROM audit_logs WHERE entity_id = {NOTICE} AND action IN ('POST_PIN', 'POST_UNPIN')")
check(int(audit) == 4, "30. Fixar e desafixar ficam na auditoria", audit)

print(f"\n[PASS] {PASSED} verificações de avisos fixados concluídas")
