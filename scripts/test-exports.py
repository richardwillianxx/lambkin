#!/usr/bin/env python3
"""
Lambkin — exportar planilhas (.xlsx) da administração.

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-exports.sh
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

import io
import zipfile

def download(path, token):
    req = urllib.request.Request(API + path)
    req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req) as response:
            return response.status, response.headers, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.headers, error.read()

def sheet_text(data):
    """Todo o texto da planilha (strings compartilhadas + células)."""
    with zipfile.ZipFile(io.BytesIO(data)) as xlsx:
        parts = [xlsx.read(name).decode("utf-8") for name in xlsx.namelist() if name.startswith("xl/")]
    return "\n".join(parts)

print("\n========================================")
print(" LAMBKIN - EXPORTAR PLANILHAS")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'exp\\_%'")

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
DELETE FROM people WHERE preferred_name LIKE 'EXP %%';
DELETE FROM congregations WHERE name = 'Congregação Export';

INSERT INTO congregations (name, status) VALUES ('Congregação Export', 'A');
SET @a := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'MINISTRY', 'MALE', 'Admin Export', 'EXP Admin', '1980-01-01', 'expadmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'exp_admin', '%(hash)s', 1, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'ASSISTANT', 'FEMALE', 'Auxiliar Export', 'EXP Aux', '1990-01-01', 'expaux@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'exp_aux', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, status)
VALUES (@a, 'LAMB', 'MALE', '=Fórmula Maliciosa()', 'EXP Teste', '2016-02-02', 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

CA = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Export'"))
ADMIN = login("exp_admin")
AUX = login("exp_aux")

request("POST", "/recitatives", AUX, {"name": "EXP Criança", "groupNumber": "FIRST", "gender": "MALE",
    "bibleBook": "Salmos", "bibleChapter": 23, "verseStart": 1, "verseEnd": 3,
    "recitativeDate": "2026-12-20", "afterText": "Hino 5"})

status, headers, data = download(f"/admin/exports/people.xlsx?congregationId={CA}", AUX)
check(status == 403, "1. Só admin exporta", status)

status, headers, data = download(f"/admin/exports/people.xlsx?congregationId={CA}", ADMIN)
check(status == 200 and headers["Content-Type"].startswith("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
      "2. Planilha de pessoas (.xlsx)", dict(headers))
check("attachment" in headers["Content-Disposition"] and "pessoas-" in headers["Content-Disposition"], "3. Vem como download com nome", headers["Content-Disposition"])
check(data[:2] == b"PK", "4. Arquivo .xlsx válido (zip)")
text = sheet_text(data)
check("Admin Export" in text and "Auxiliar Export" in text and "Ministério" in text and "Responsável" not in text,
      "5. Tem as pessoas da congregação, com a função em português", None)
check("<f>" not in text and "=Fórmula Maliciosa()" in text, "6. Texto começando com '=' entra como texto, não fórmula")

status, headers, data = download(f"/admin/exports/recitatives.xlsx?congregationId={CA}&from=2026-12-01&to=2026-12-31", ADMIN)
text = sheet_text(data)
check(status == 200 and "EXP Criança" in text and "1-3" in text and "Hino 5" in text and "Auxiliar Export" in text,
      "7. Planilha de recitativos com versos, Após e Auxiliar", status)

status, headers, data = download("/admin/exports/recitatives.xlsx?from=12/01/2026", ADMIN)
check(status == 400, "8. Data em formato errado: 400", status)

status, headers, data = download(f"/admin/exports/ranking.xlsx?congregationId={CA}", ADMIN)
check(status == 200 and data[:2] == b"PK" and "Posição" in sheet_text(data), "9. Planilha do ranking", status)

audit = mysql("SELECT COUNT(*) FROM audit_logs WHERE action = 'EXPORT_SPREADSHEET' AND user_id = (SELECT id FROM users WHERE username = 'exp_admin')")
check(int(audit) == 3, "10. Cada exportação fica na auditoria", audit)

print(f"\n[PASS] {PASSED} verificações de planilhas concluídas")
