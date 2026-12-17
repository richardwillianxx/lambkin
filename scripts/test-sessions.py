#!/usr/bin/env python3
"""
Lambkin — "Onde estou conectado" (encerrar sessões).

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-sessions.sh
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

UA = {
    "android": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
    "iphone": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    "windows": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0",
}

def login_as(username, agent):
    data = json.dumps({"username": username, "password": PASSWORD}).encode()
    req = urllib.request.Request(API + "/auth/login", data=data, method="POST")
    req.add_header("Content-Type", "application/json")
    req.add_header("User-Agent", UA[agent])
    with urllib.request.urlopen(req) as response:
        return json.loads(response.read().decode())["accessToken"]

print("\n========================================")
print(" LAMBKIN - SESSÕES")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'sess\\_%'")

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
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'SESS %%';
DELETE FROM congregations WHERE name = 'Congregação Sess';

INSERT INTO congregations (name, status) VALUES ('Congregação Sess', 'A');
SET @a := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Sara Sess', 'SESS Sara', '1990-07-07', 'sesssara@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sess_sara', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'MALE', 'Saulo Sess', 'SESS Saulo', '1990-07-07', 'sesssaulo@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sess_saulo', '%(hash)s', 0, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

PHONE = login_as("sess_sara", "android")
IPHONE = login_as("sess_sara", "iphone")
PC = login_as("sess_sara", "windows")
SAULO = login("sess_saulo")

status, body = request("GET", "/me/sessions", PC)
check(status == 200 and len(body) == 3, "1. Lista as 3 sessões ativas", body)
check(body[0]["current"] is True and body[0]["device"] == "Computador Windows" and body[0]["browser"] == "Edge",
      "2. A sessão atual vem primeiro e mostra o aparelho", body[0])
devices = {s["device"] for s in body}
check(devices == {"Celular Android", "iPhone", "Computador Windows"}, "3. Reconhece os aparelhos", devices)
check(all("refresh" not in json.dumps(s).lower() for s in body), "4. Não expõe token da sessão", body)

phone_id = next(s["id"] for s in body if s["device"] == "Celular Android")

status, body = request("DELETE", f"/me/sessions/{phone_id}", SAULO)
expect(status, 404, "5. Não encerra sessão de outra pessoa", body)

status, body = request("DELETE", f"/me/sessions/{phone_id}", PC)
check(status == 200 and body["current"] is False, "6. Sair do celular", body)

status, body = request("GET", "/me", PHONE)
expect(status, 401, "7. O celular perde o acesso na hora", body)

status, body = request("POST", "/me/sessions/revoke-others", PC)
check(status == 201 and body["revoked"] == 1, "8. Sair de todos os outros aparelhos", body)

status, body = request("GET", "/me", IPHONE)
expect(status, 401, "9. iPhone também perdeu o acesso", body)

status, body = request("GET", "/me/sessions", PC)
check(len(body) == 1 and body[0]["current"], "10. Sobra só a sessão atual", body)

status, body = request("GET", "/me/sessions", SAULO)
check(len(body) == 1, "11. Sessões do Saulo não foram afetadas", body)

audit = mysql("SELECT COUNT(*) FROM audit_logs WHERE action IN ('SESSION_REVOKE', 'SESSION_REVOKE_OTHERS') AND user_id = (SELECT id FROM users WHERE username = 'sess_sara')")
check(int(audit) == 2, "12. Fica na auditoria", audit)

print(f"\n[PASS] {PASSED} verificações de sessões concluídas")
