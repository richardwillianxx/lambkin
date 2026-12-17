#!/usr/bin/env python3
"""
Lambkin — foto do evento da agenda.

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-event-cover.sh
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




def upload(path, token, filename, content, mime="application/octet-stream"):
    boundary = "----lambkinTeste" + str(len(content))
    parts = [
        f"--{boundary}\r\n".encode(),
        f'Content-Disposition: form-data; name="image"; filename="{filename}"\r\n'.encode(),
        f"Content-Type: {mime}\r\n\r\n".encode(),
        content,
        f"\r\n--{boundary}--\r\n".encode(),
    ]
    data = b"".join(parts)
    req = urllib.request.Request(API + path, data=data, method="PUT")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    try:
        with urllib.request.urlopen(req) as response:
            return response.status, json.loads(response.read().decode())
    except urllib.error.HTTPError as error:
        raw = error.read().decode()
        try:
            return error.code, json.loads(raw)
        except ValueError:
            return error.code, raw


def download(path, token):
    req = urllib.request.Request(API + path)
    req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req) as response:
            return response.status, response.headers.get("Content-Type"), response.read()
    except urllib.error.HTTPError as error:
        return error.code, None, error.read()


load_env()

print("\n========================================")
print(" LAMBKIN - FOTO DO EVENTO")
print("========================================\n")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'evc\\_%'")

mysql("""
SET @old := '%(old)s';
DELETE FROM events WHERE FIND_IN_SET(created_by_user_id, @old);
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
DELETE FROM people WHERE preferred_name LIKE 'EVC %%';
DELETE FROM congregations WHERE name IN ('Congregação Evc A', 'Congregação Evc B');

INSERT INTO congregations (name, status) VALUES ('Congregação Evc A', 'A');
SET @a := LAST_INSERT_ID();
INSERT INTO congregations (name, status) VALUES ('Congregação Evc B', 'A');
SET @b := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'ASSISTANT', 'FEMALE', 'Auxiliar Evc', 'EVC Auxiliar', '1984-04-04', 'evcaux@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'evc_aux', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Ana Evc', 'EVC Ana', '1985-04-04', 'evcana@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'evc_ana', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'MINISTRY', 'MALE', 'Outro Evc', 'EVC Outro', '1980-04-04', 'evcoutro@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'evc_other', '%(hash)s', 0, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

AUX = login("evc_aux")
ANA = login("evc_ana")
OTHER = login("evc_other")

PNG = bytes([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) + b"\x00" * 64
JPEG = bytes([0xFF, 0xD8, 0xFF, 0xE0]) + b"\x00" * 64

status, event = request("POST", "/events", AUX, {
    "title": "EVC Batismo", "category": "WORSHIP", "startsAt": "2027-01-10T18:00:00.000Z",
    "durationMinutes": 90, "recurrence": "NONE",
})
expect(status, 201, "1. Evento criado", event)
E = event["eventId"]
check(event["coverVersion"] is None, "2. Começa sem foto", event)

status, body = upload(f"/events/{E}/cover", ANA, "f.png", PNG, "image/png")
expect(status, 403, "3. Membro comum não envia foto", body)

status, body = upload(f"/events/{E}/cover", OTHER, "f.png", PNG, "image/png")
expect(status, 403, "4. Outra congregação não envia foto", body)

status, body = upload(f"/events/{E}/cover", AUX, "x.svg", b'<svg onload="alert(1)"></svg>', "image/png")
expect(status, 400, "5. SVG disfarçado de PNG é recusado", body)

status, body = upload(f"/events/{E}/cover", AUX, "g.png", PNG + b"\x00" * (2 * 1024 * 1024), "image/png")
expect(status, 413, "6. Foto acima de 2 MB: 413", body)

status, body = upload(f"/events/{E}/cover", AUX, "f.png", PNG, "image/png")
V1 = body.get("coverVersion")
check(status == 200 and V1, "7. Auxiliar envia a foto", body)

status, ctype, data = download(f"/events/{E}/cover", ANA)
check(status == 200 and ctype == "image/png" and data == PNG, "8. Membro da congregação vê a foto", ctype)

status, ctype, data = download(f"/events/{E}/cover", OTHER)
expect(status, 403, "9. Outra congregação não vê a foto")

status, body = upload(f"/events/{E}/cover", AUX, "f.jpg", JPEG, "image/png")
check(status == 200 and body["coverVersion"] and body["coverVersion"] != V1, "10. Trocar a foto muda a versão", body)

status, ctype, data = download(f"/events/{E}/cover", ANA)
check(ctype == "image/jpeg" and data == JPEG, "11. A foto nova substitui a antiga (tipo pelo conteúdo)", ctype)

status, body = request("GET", "/events?from=2027-01-01&to=2027-01-31", ANA)
item = next((i for i in body["items"] if i["eventId"] == E), None)
check(item and item["coverVersion"] and "image" not in item, "12. A lista diz que tem foto sem carregar a imagem", item)

status, body = request("DELETE", f"/events/{E}/cover", ANA)
expect(status, 403, "13. Membro comum não tira a foto", body)

status, body = request("DELETE", f"/events/{E}/cover", AUX)
check(status == 200 and body["coverVersion"] is None, "14. Auxiliar tira a foto", body)

status, ctype, data = download(f"/events/{E}/cover", ANA)
expect(status, 404, "15. Sem foto: 404")

count = mysql(f"SELECT COUNT(*) FROM audit_logs WHERE entity_type = 'event' AND entity_id = {E} AND action LIKE 'EVENT_COVER%%'".replace("%%", "%"))
check(int(count) == 3, "16. Envios e remoção na auditoria", count)

print(f"\n[PASS] {PASSED} verificações de foto do evento concluídas")
