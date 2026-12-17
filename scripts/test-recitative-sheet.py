#!/usr/bin/env python3
"""
Lambkin — ficha de recitativo (versos do/ao, Após, Auxiliar).

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-recitative-sheet.sh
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
print(" LAMBKIN - FICHA DE RECITATIVO")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'ficha\\_%'")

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
DELETE FROM user_tokens WHERE FIND_IN_SET(user_id, @old);
DELETE FROM recitatives WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM quiz_cancellations WHERE FIND_IN_SET(user_id, @old);
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'FICHA %%';
DELETE FROM congregations WHERE name = 'Congregação Ficha';

INSERT INTO congregations (name, status) VALUES ('Congregação Ficha', 'A');
SET @a := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'ASSISTANT', 'FEMALE', 'Irmã Auxiliar Ficha', 'FICHA Auxiliar', '1990-06-06', 'fichaaux@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'ficha_aux', '%(hash)s', 0, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

AUX = login("ficha_aux")

base = {
    "name": "  Davi Silva  ", "groupNumber": "FIRST", "gender": "MALE",
    "bibleBook": "Salmos", "bibleChapter": 23, "recitativeDate": "2026-12-20",
    "afterText": "Hino 5",
}

status, r = request("POST", "/recitatives", AUX, {**base, "verseStart": 1, "verseEnd": 4})
check(status == 201 and r["bible_verse"] == "1-4" and r["verse_start"] == 1 and r["verse_end"] == 4 and r["name"] == "Davi Silva",
      "1. Versos do 1 ao 4 (formato novo)", r)
RID = r["id"]

status, r = request("POST", "/recitatives", AUX, {**base, "verseStart": 16})
check(status == 201 and r["bible_verse"] == "16" and r["verse_end"] == 16, "2. Só o verso inicial: um verso", r)

status, r = request("POST", "/recitatives", AUX, {**base, "bibleVerse": "16-17"})
check(status == 201 and r["verse_start"] == 16 and r["verse_end"] == 17, "3. Formato antigo continua aceito e preenche os números", r)

status, body = request("POST", "/recitatives", AUX, {**base, "verseStart": 5, "verseEnd": 2})
expect(status, 400, "4. Verso final antes do inicial: 400", body)

status, body = request("POST", "/recitatives", AUX, base)
expect(status, 400, "5. Sem verso: 400", body)

status, body = request("POST", "/recitatives", AUX, {**base, "verseStart": 1, "afterText": "x" * 501})
expect(status, 400, "6. 'Após' com mais de 500 caracteres: 400", body)

status, body = request("POST", "/recitatives", AUX, {**base, "verseStart": 1, "bibleChapter": 999})
expect(status, 400, "7. Capítulo fora do limite: 400", body)

status, r = request("PATCH", f"/recitatives/{RID}", AUX, {"verseStart": 2, "verseEnd": 6})
check(status == 200 and r["bible_verse"] == "2-6", "8. Editar os versos", r)

status, r = request("GET", f"/recitatives/{RID}", AUX)
check(r["verse_start"] == 2 and r["verse_end"] == 6 and r["after_text"] == "Hino 5", "9. Detalhe traz versos e 'Após'", r)
check(r["users"]["person"]["preferred_name"] == "FICHA Auxiliar", "10. Auxiliar = quem cadastrou", r["users"])

print(f"\n[PASS] {PASSED} verificações da ficha de recitativo concluídas")
