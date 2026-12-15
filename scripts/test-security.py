#!/usr/bin/env python3
"""
Lambkin — testes das proteções de segurança da revisão de código:
enumeração de contas, códigos (intervalo, uso único), rotação de refresh
em paralelo, bloqueio por conta, validação de cadastro, regras do admin,
limite de mídias por post, cabeçalhos de segurança e IP da auditoria.

Requer: API em http://localhost:3000 e o container lambkin-db (docker compose).
Uso: bash scripts/test-security.sh
"""
import json
import os
import subprocess
import sys
import threading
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


def request(method, path, token=None, body=None, headers=None):
    """Retorna (status, corpo, cabeçalhos)."""
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    for key, value in (headers or {}).items():
        req.add_header(key, value)
    try:
        with urllib.request.urlopen(req) as response:
            raw = response.read().decode()
            return response.status, (json.loads(raw) if raw else None), response.headers
    except urllib.error.HTTPError as error:
        raw = error.read().decode()
        try:
            return error.code, json.loads(raw), error.headers
        except ValueError:
            return error.code, raw, error.headers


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


def refresh_cookie(headers):
    for value in headers.get_all("Set-Cookie") or []:
        if value.startswith("lambkin_refresh_token="):
            return value.split(";", 1)[0]
    return None


def login(username, password=PASSWORD, extra_headers=None):
    status, body, headers = request(
        "POST", "/auth/login",
        body={"username": username, "password": password},
        headers=extra_headers,
    )
    expect(status, 201, f"Login de {username}", body)
    return body["accessToken"], refresh_cookie(headers)


# ----------------------------------------------------------------------------
# Preparação
# ----------------------------------------------------------------------------

load_env()

print("\n========================================")
print(" LAMBKIN - TESTES DE SEGURANÇA")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)

OLD_IDS = mysql("SELECT GROUP_CONCAT(id) FROM users WHERE username LIKE 'sec\\_%'")
OLD_IDS = OLD_IDS if OLD_IDS and OLD_IDS != "NULL" else "0"

mysql("""
SET @cid := (SELECT id FROM congregations WHERE name = 'Congregação Teste Segurança' LIMIT 1);
DELETE FROM post_media WHERE post_id IN (SELECT id FROM posts WHERE author_user_id IN (%(ids)s));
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
DELETE FROM people WHERE preferred_name LIKE 'SEC %%';
DELETE FROM congregations WHERE id = @cid;

INSERT INTO congregations (name, status) VALUES ('Congregação Teste Segurança', 'A');
SET @cid := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@cid, 'MINISTRY', 'MALE', 'Admin Segurança', 'SEC Admin', '1990-01-01', 'secadmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sec_admin', '%(hash)s', 1, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@cid, 'ASSISTANT', 'FEMALE', 'Usuária Segurança', 'SEC User', '1992-02-02', 'secuser@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sec_user', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@cid, 'ASSISTANT', 'MALE', 'Bloqueio Segurança', 'SEC Lock', '1993-03-03', 'seclock@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sec_lock', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@cid, 'ASSISTANT', 'FEMALE', 'Reset Segurança', 'SEC Reset', '1994-04-04', 'secreset@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sec_reset', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, whatsapp, status)
VALUES (@cid, 'ASSISTANT', 'MALE', 'Sem Email Segurança', 'SEC NoEmail', '1995-05-05', '11988880001', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'sec_noemail', '%(hash)s', 0, NULL, 'A');
""".replace("%(hash)s", HASH).replace("%(ids)s", OLD_IDS).replace("%%", "%"))

CID = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Teste Segurança'"))
ADMIN_PERSON = int(mysql("SELECT id FROM people WHERE preferred_name = 'SEC Admin'"))
NOEMAIL_PERSON = int(mysql("SELECT id FROM people WHERE preferred_name = 'SEC NoEmail'"))

ADMIN, _ = login("sec_admin")
USER, _ = login("sec_user")

# ----------------------------------------------------------------------------
# Cabeçalhos de segurança
# ----------------------------------------------------------------------------

status, body, headers = request("GET", "/health")
check(headers.get("X-Content-Type-Options") == "nosniff", "1. Cabeçalho nosniff (helmet)", dict(headers))
check(headers.get("X-Powered-By") is None, "2. Sem X-Powered-By", dict(headers))

# ----------------------------------------------------------------------------
# Enumeração de contas
# ----------------------------------------------------------------------------

status, unknown, _ = request("POST", "/auth/login", body={"username": "sec_nao_existe", "password": "x"})
status2, wrong, _ = request("POST", "/auth/login", body={"username": "sec_user", "password": "errada"})
check(
    status == status2 == 401 and unknown["message"] == wrong["message"],
    "3. Login: usuário inexistente e senha errada respondem igual",
    {"unknown": unknown, "wrong": wrong},
)

status, verified, _ = request("POST", "/auth/verification/resend", body={"username": "sec_user", "channel": "EMAIL"})
status2, missing, _ = request("POST", "/auth/verification/resend", body={"username": "sec_nao_existe", "channel": "EMAIL"})
status3, nochannel, _ = request("POST", "/auth/verification/resend", body={"username": "sec_noemail", "channel": "EMAIL"})
check(
    status == status2 == status3 == 201
    and verified["message"] == missing["message"] == nochannel["message"]
    and "developmentCode" not in verified
    and "developmentCode" not in nochannel,
    "4. Reenvio de verificação não revela se a conta existe, já é verificada ou tem o canal",
    {"verified": verified, "missing": missing, "nochannel": nochannel},
)

status, body, _ = request("POST", "/auth/login", body={"username": "x" * 81, "password": "x"})
expect(status, 400, "5. Usuário maior que 80 caracteres é recusado", body)

status, body, _ = request("POST", "/auth/login", body={"username": "sec_user", "password": "x" * 129})
expect(status, 400, "6. Senha maior que 128 caracteres é recusada", body)

# ----------------------------------------------------------------------------
# Códigos: intervalo mínimo, uso único e tentativas
# ----------------------------------------------------------------------------

status, first, _ = request("POST", "/auth/password/forgot", body={"username": "sec_reset", "channel": "EMAIL"})
check(status == 201 and "developmentCode" in first, "7. Recuperação de senha gera código", first)
CODE = first["developmentCode"]

status, second, _ = request("POST", "/auth/password/forgot", body={"username": "sec_reset", "channel": "EMAIL"})
check(
    status == 201 and "developmentCode" not in second and second["message"] == first["message"],
    "8. Segundo pedido em menos de 1 minuto não gera outro código (mesma mensagem)",
    second,
)

status, body, _ = request("POST", "/auth/password/reset", body={"username": "sec_reset", "code": CODE, "newPassword": "NovaSenha1"})
expect(status, 201, "9. Código válido redefine a senha", body)

status, body, _ = request("POST", "/auth/password/reset", body={"username": "sec_reset", "code": CODE, "newPassword": "OutraSenha1"})
expect(status, 400, "10. O mesmo código não funciona duas vezes", body)

mysql("UPDATE user_tokens SET created_at = NOW(3) - INTERVAL 2 MINUTE WHERE user_id = (SELECT id FROM users WHERE username = 'sec_reset')")
status, body, _ = request("POST", "/auth/password/forgot", body={"username": "sec_reset", "channel": "WHATSAPP"})
expect(status, 400, "11a. WhatsApp não é mais canal de código", body)

status, body, _ = request("POST", "/auth/password/forgot", body={"username": "sec_reset"})
check("developmentCode" in body, "11. Depois do intervalo, novo código é gerado (canal opcional: e-mail)", body)
CODE2 = body["developmentCode"]
WRONG = "000000" if CODE2 != "000000" else "111111"

results = []

def wrong_attempt():
    s, b, _ = request("POST", "/auth/password/reset", body={"username": "sec_reset", "code": WRONG, "newPassword": "NovaSenha2"})
    results.append(s)

threads = [threading.Thread(target=wrong_attempt) for _ in range(8)]
for t in threads:
    t.start()
for t in threads:
    t.join()

attempts = int(mysql("SELECT attempts FROM user_tokens WHERE user_id = (SELECT id FROM users WHERE username = 'sec_reset') ORDER BY id DESC LIMIT 1"))
check(attempts <= 5, "12. Tentativas paralelas não passam do limite de 5", {"attempts": attempts, "results": results})

status, body, _ = request("POST", "/auth/password/reset", body={"username": "sec_reset", "code": CODE2, "newPassword": "NovaSenha2"})
expect(status, 400, "13. Código certo não vale mais depois de esgotar as tentativas", body)

# ----------------------------------------------------------------------------
# Rotação do refresh token em paralelo
# ----------------------------------------------------------------------------

_, COOKIE = login("sec_user")
refresh_results = []

def do_refresh():
    s, b, _ = request("POST", "/auth/refresh", headers={"Cookie": COOKIE})
    refresh_results.append(s)

threads = [threading.Thread(target=do_refresh) for _ in range(5)]
for t in threads:
    t.start()
for t in threads:
    t.join()

check(
    refresh_results.count(201) == 1,
    "14. Mesmo refresh token usado 5x em paralelo: só 1 vence",
    refresh_results,
)

# ----------------------------------------------------------------------------
# Bloqueio por conta
# ----------------------------------------------------------------------------

for _ in range(10):
    request("POST", "/auth/login", body={"username": "sec_lock", "password": "errada"})

status, body, _ = request("POST", "/auth/login", body={"username": "sec_lock", "password": PASSWORD})
check(
    status == 429 and body.get("code") == "ACCOUNT_TEMPORARILY_LOCKED",
    "15. Após 10 senhas erradas, a conta fica bloqueada mesmo com a senha certa (HTTP 429)",
    {"status": status, "body": body},
)

# ----------------------------------------------------------------------------
# IP da auditoria não aceita X-Forwarded-For forjado
# ----------------------------------------------------------------------------

login("sec_user", extra_headers={"X-Forwarded-For": "203.0.113.99"})
ip = mysql("SELECT ip_address FROM audit_logs WHERE user_id = (SELECT id FROM users WHERE username = 'sec_user') AND action = 'AUTH_LOGIN' ORDER BY id DESC LIMIT 1")
check(ip != "203.0.113.99", "16. Auditoria ignora X-Forwarded-For sem TRUST_PROXY", {"ip": ip})

# ----------------------------------------------------------------------------
# Validação de cadastro de pessoa
# ----------------------------------------------------------------------------

base = {
    "congregationId": CID, "role": "LAMB", "gender": "MALE",
    "fullName": "SEC Pessoa Teste", "preferredName": "SEC Pessoa", "birthDate": "2012-05-05",
}

status, body, _ = request("POST", "/people", ADMIN, {**base, "birthDate": "2999-01-01"})
expect(status, 400, "17. Nascimento no futuro é recusado", body)

status, body, _ = request("POST", "/people", ADMIN, {**base, "birthDate": "2012-02-31"})
expect(status, 400, "18. Data inexistente (31/02) é recusada", body)

status, body, _ = request("POST", "/people", ADMIN, {**base, "zipCode": "123"})
expect(status, 400, "19. CEP inválido é recusado", body)

status, body, _ = request("POST", "/people", ADMIN, {**base, "whatsapp": "abc"})
expect(status, 400, "20. WhatsApp inválido é recusado", body)

status, body, _ = request("POST", "/people", ADMIN, {**base, "fullName": "A" * 181})
expect(status, 400, "21. Nome maior que a coluna é recusado (antes virava erro 500)", body)

status, body, _ = request("POST", "/people", ADMIN, {**base, "state": "sp", "city": "  "})
expect(status, 201, "22. Cadastro válido funciona", body)
check(body["state"] == "SP" and body["city"] is None, "23. UF em maiúsculas e texto vazio vira nulo", body)

# ----------------------------------------------------------------------------
# Regras do admin
# ----------------------------------------------------------------------------

status, body, _ = request("PATCH", f"/people/{ADMIN_PERSON}", ADMIN, {"status": "I"})
expect(status, 400, "24. Admin não inativa o próprio cadastro", body)

status, body, _ = request("POST", f"/people/{NOEMAIL_PERSON}/account/verify", ADMIN, {"channel": "EMAIL"})
expect(status, 400, "25. Admin não confirma canal que o cadastro não tem", body)

status, body, _ = request("POST", f"/people/{NOEMAIL_PERSON}/account/verify", ADMIN, {"channel": "WHATSAPP"})
expect(status, 201, "26. Admin confirma canal existente", body)

# ----------------------------------------------------------------------------
# Mídias e autorização de imagem
# ----------------------------------------------------------------------------

status, post, _ = request("POST", "/posts", USER, {"caption": "SEC post"})
expect(status, 201, "27. Post criado", post)

status, body, _ = request("POST", f"/posts/{post['id']}/media", USER, {"mediaId": 1, "position": 11})
expect(status, 400, "28. Posição de mídia acima de 10 é recusada (máx. 10 por post)", body)

status, body, _ = request("GET", "/image-authorizations/999999999", USER)
expect(status, 403, "29. Autorização de pessoa inexistente responde 403 (não revela IDs)", body)

status, body, _ = request("GET", "/image-authorizations/999999999", ADMIN)
expect(status, 404, "30. Para o admin, pessoa inexistente continua 404", body)

print(f"\n[PASS] {PASSED} verificações de segurança concluídas")
