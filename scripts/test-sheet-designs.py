#!/usr/bin/env python3
"""
Lambkin — designs da ficha de recitativo.

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-sheet-designs.sh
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
print(" LAMBKIN - DESIGNS DE FICHA")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'sds\\_%'")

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
DELETE FROM poll_votes WHERE FIND_IN_SET(user_id, @old);
DELETE FROM polls WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'SDS %%';
DELETE FROM congregations WHERE name IN ('Congregação Sds A', 'Congregação Sds B');

INSERT INTO congregations (name, status) VALUES ('Congregação Sds A', 'A');
SET @a := LAST_INSERT_ID();
INSERT INTO congregations (name, status) VALUES ('Congregação Sds B', 'A');
SET @b := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'ASSISTANT', 'FEMALE', 'Auxiliar Sds', 'SDS Auxiliar', '1984-04-04', 'sdsaux@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sds_aux', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'MINISTRY', 'MALE', 'Ministerio Sds', 'SDS Ministerio', '1980-04-04', 'sdsmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sds_min', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Ana Sds', 'SDS Ana', '1985-04-04', 'sdsana@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sds_ana', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'ASSISTANT', 'MALE', 'Outra Sds', 'SDS Outra', '1988-04-04', 'sdsoutra@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sds_other', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'GUARDIAN', 'MALE', 'Admin Sds', 'SDS Admin', '1975-04-04', 'sdsadmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sds_admin', '%(hash)s', 1, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

AUX = login("sds_aux")
MIN = login("sds_min")
ANA = login("sds_ana")
OTHER = login("sds_other")
ADMIN = login("sds_admin")

PNG = bytes([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) + b"\x00" * 64
JPEG = bytes([0xFF, 0xD8, 0xFF, 0xE0]) + b"\x00" * 64

# --- Configurável ---------------------------------------------------------
status, body = request("POST", "/sheet-designs", MIN, {"name": "X", "kind": "CONFIGURABLE"})
expect(status, 403, "1. Ministério não cria design (é do Auxiliar)", body)

status, body = request("POST", "/sheet-designs", ANA, {"name": "X", "kind": "CONFIGURABLE"})
expect(status, 403, "2. Membro comum não cria design", body)

status, body = request("POST", "/sheet-designs", AUX, {"name": "X", "kind": "CONFIGURABLE", "allCongregations": True})
expect(status, 403, "3. Auxiliar não cria design para todas as congregações", body)

status, body = request("POST", "/sheet-designs", AUX, {"name": "X", "kind": "OUTRO"})
expect(status, 400, "4. Tipo inválido: 400", body)

status, body = request("POST", "/sheet-designs", AUX, {
    "name": "X", "kind": "CONFIGURABLE", "config": {"textColor": "vermelho", "border": "zigzag"},
})
check(status == 400 and len(body["message"]) == 2, "5. Configuração inválida lista os problemas", body)

status, natal = request("POST", "/sheet-designs", AUX, {
    "name": "  SDS Natal  ", "kind": "CONFIGURABLE",
    "config": {"headerText": "Ficha de Natal", "accentColor": "#B91C1C", "border": "double", "decoration": "flower", "extra": 1},
})
check(
    status == 201 and natal["name"] == "SDS Natal" and natal["config"]["accentColor"] == "#b91c1c"
    and natal["config"]["border"] == "double" and natal["config"]["fontFamily"] == "sans"
    and "extra" not in natal["config"] and natal["canManage"] is True and natal["allCongregations"] is False,
    "6. Auxiliar cria design configurável (com padrões e sem chaves estranhas)", natal,
)

status, body = request("PATCH", f"/sheet-designs/{natal['id']}", AUX, {"config": {"textColor": "#1E3A8A"}})
check(status == 200 and body["config"]["textColor"] == "#1e3a8a" and body["config"]["border"] == "double",
      "7. Editar só uma cor mantém o resto", body)

status, body = request("PATCH", f"/sheet-designs/{natal['id']}", OTHER, {"name": "Y"})
expect(status, 404, "8. Outra congregação nem enxerga o design", body)

status, body = request("PATCH", f"/sheet-designs/{natal['id']}", MIN, {"name": "Y"})
expect(status, 403, "9. Ministério não edita", body)

status, body = request("PATCH", f"/sheet-designs/{natal['id']}", AUX, {"config": {"photoPosition": "header-both", "photoShape": "circle"}})
status2, body2 = upload(f"/sheet-designs/{natal['id']}/background", AUX, "f.png", PNG, "image/png")
check(status == 200 and body["config"]["photoPosition"] == "header-both" and status2 in (200, 201) and body2["hasBackground"] is True,
      "10. Design configurável recebe foto e escolhe o lugar dela", [body, body2])
status, body = request("PATCH", f"/sheet-designs/{natal['id']}", AUX, {"config": {"photoPosition": "teto"}})
expect(status, 400, "10b. Lugar de foto inválido é recusado", body)

# --- Fundo ----------------------------------------------------------------
status, fundo = request("POST", "/sheet-designs", AUX, {
    "name": "SDS Fundo Canva", "kind": "BACKGROUND", "config": {"fields": {"name": {"x": 20, "fontSize": 15}}},
})
check(status == 201 and fundo["config"]["fields"]["name"]["x"] == 20 and fundo["config"]["fields"]["name"]["fontSize"] == 15
      and fundo["config"]["fields"]["book"]["visible"] is True and fundo["hasBackground"] is False,
      "11. Auxiliar cria design com imagem de fundo (campos com posição padrão)", fundo)
F = fundo["id"]

status, body = request("PATCH", f"/sheet-designs/{F}", AUX, {"config": {"fields": {"name": {"x": 140}}}})
expect(status, 400, "12. Campo fora da ficha: 400", body)

status, body = request("PATCH", f"/sheet-designs/{F}", AUX, {"config": {"fields": {"after": {"visible": False}, "name": {"y": 33}}}})
check(status == 200 and body["config"]["fields"]["after"]["visible"] is False
      and body["config"]["fields"]["name"]["x"] == 20 and body["config"]["fields"]["name"]["y"] == 33,
      "13. Mover um campo e esconder outro mantém o resto", body)

status, body, _ = download(f"/sheet-designs/{F}/background", AUX)
expect(status, 404, "14. Sem imagem ainda: 404")

status, body = upload(f"/sheet-designs/{F}/background", AUX, "x.svg", b'<svg onload="alert(1)"></svg>', "image/png")
expect(status, 400, "15. SVG disfarçado de PNG é recusado (confere a assinatura)", body)

status, body = upload(f"/sheet-designs/{F}/background", AUX, "grande.png", PNG + b"\x00" * (2 * 1024 * 1024), "image/png")
expect(status, 413, "16. Imagem acima de 2 MB: 413", body)

status, body = upload(f"/sheet-designs/{F}/background", ANA, "f.png", PNG, "image/png")
expect(status, 403, "17. Membro comum não envia imagem", body)

status, body = upload(f"/sheet-designs/{F}/background", AUX, "f.jpg", JPEG, "image/png")
check(status == 200 and body["hasBackground"] is True, "18. Auxiliar envia JPG (tipo descoberto pelo conteúdo)", body)

status, ctype, data = download(f"/sheet-designs/{F}/background", ANA)
check(status == 200 and ctype == "image/jpeg" and data == JPEG, "19. Membro da congregação baixa a imagem para imprimir", ctype)

status, ctype, data = download(f"/sheet-designs/{F}/background", OTHER)
expect(status, 404, "20. Outra congregação não baixa a imagem")

# --- Listas ---------------------------------------------------------------
status, todas = request("POST", "/sheet-designs", ADMIN, {"name": "SDS Para todas", "kind": "CONFIGURABLE", "allCongregations": True})
check(status == 201 and todas["allCongregations"] is True and todas["congregationId"] is None,
      "21. Admin cria design para todas as congregações", todas)

def names(token):
    status, body = request("GET", "/sheet-designs", token)
    check(status == 200, "lista", body)
    return [d["name"] for d in body if d["name"].startswith("SDS")], body

got, body = names(ANA)
check(got == ["SDS Fundo Canva", "SDS Natal", "SDS Para todas"]
      and all(d["canManage"] is False for d in body),
      "22. Membro vê os da congregação e os de todas, sem poder mexer", body)

got, body = names(OTHER)
check(got == ["SDS Para todas"], "23. Outra congregação vê só o de todas", body)

status, body = request("PATCH", f"/sheet-designs/{todas['id']}", AUX, {"name": "Z"})
expect(status, 403, "24. Auxiliar não edita design de todas as congregações", body)

status, body = request("GET", "/sheet-designs", AUX)
check(all("background_image" not in d and "backgroundImage" not in d for d in body),
      "25. A lista não carrega as imagens", None)

# --- Exclusão -------------------------------------------------------------
status, body = request("DELETE", f"/sheet-designs/{natal['id']}", ANA)
expect(status, 403, "26. Membro comum não exclui", body)

status, body = request("DELETE", f"/sheet-designs/{natal['id']}", AUX)
expect(status, 200, "27. Auxiliar exclui", body)

status, body = request("DELETE", f"/sheet-designs/{todas['id']}", ADMIN)
expect(status, 200, "28. Admin exclui o de todas", body)

count = mysql("SELECT COUNT(*) FROM audit_logs WHERE action LIKE 'SHEET_DESIGN%%' AND user_id IN (SELECT id FROM users WHERE username LIKE 'sds\\_%%')".replace("%%", "%"))
check(int(count) >= 8, "29. Tudo fica na auditoria", count)

print(f"\n[PASS] {PASSED} verificações de designs de ficha concluídas")
