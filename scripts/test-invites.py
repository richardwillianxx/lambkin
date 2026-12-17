#!/usr/bin/env python3
"""
Lambkin — convite por link (cadastro com aprovação).

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-invites.sh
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
print(" LAMBKIN - CONVITES")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'inv\\_%'")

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
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM user_tokens WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old)
   OR (entity_type = 'invite_request' AND entity_id IN (SELECT id FROM invite_requests WHERE username LIKE 'inv\\_%%'));
DELETE FROM invite_requests WHERE username LIKE 'inv\\_%%';
DELETE FROM invites WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'INV %%';
DELETE FROM congregations WHERE name = 'Congregação Convite';

INSERT INTO congregations (name, status) VALUES ('Congregação Convite', 'A');
SET @a := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'MINISTRY', 'MALE', 'Admin Convite', 'INV Admin', '1980-01-01', 'invadmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'inv_admin', '%(hash)s', 1, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Membro Convite', 'INV Membro', '1985-01-01', 'invmembro@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'inv_member', '%(hash)s', 0, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

CA = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Convite'"))
ADMIN = login("inv_admin")
MEMBER = login("inv_member")

status, body = request("POST", "/admin/invites", MEMBER, {"congregationId": CA, "role": "GUARDIAN", "validDays": 7, "maxUses": 2})
expect(status, 403, "1. Só admin cria convite", body)

status, body = request("POST", "/admin/invites", ADMIN, {"congregationId": CA, "role": "GUARDIAN", "validDays": 31, "maxUses": 2})
expect(status, 400, "2. Validade acima de 30 dias: 400", body)

status, invite = request("POST", "/admin/invites", ADMIN, {"congregationId": CA, "role": "GUARDIAN", "validDays": 7, "maxUses": 2, "note": "Família Souza"})
check(status == 201 and invite["token"] and invite["state"] == "ACTIVE" and invite["uses"] == 0, "3. Admin cria convite para 2 pessoas", invite)
TOKEN = invite["token"]
INV = invite["id"]

stored = mysql(f"SELECT token_hash FROM invites WHERE id = {INV}")
check(stored != TOKEN and len(stored) == 64, "4. No banco fica só o hash do token")

status, body = request("GET", "/admin/invites", ADMIN)
check(all("token" not in item for item in body), "5. A lista nunca mostra o token de novo", body[:1])

status, body = request("GET", f"/invites/{TOKEN}")
check(status == 200 and body["congregationName"] == "Congregação Convite" and body["role"] == "GUARDIAN", "6. Link aberto sem login mostra a congregação", body)

status, body = request("GET", "/invites/tokeninvalido1234567890abc")
expect(status, 404, "7. Token inexistente: 404", body)

person = {
    "fullName": "  Júlia Souza Convite ", "preferredName": "INV Júlia", "birthDate": "1995-03-10",
    "gender": "FEMALE", "email": "JULIA.INV@example.com", "whatsapp": "(11) 98888-7777",
    "username": "inv_julia", "password": "senha123",
}

status, body = request("POST", f"/invites/{TOKEN}/accept", None, {**person, "birthDate": "2018-01-01"})
expect(status, 400, "8. Menor de 12 anos não se cadastra sozinho", body)

status, body = request("POST", f"/invites/{TOKEN}/accept", None, {**person, "username": "inv_member"})
expect(status, 409, "9. Usuário já existente: 409", body)

status, body = request("POST", f"/invites/{TOKEN}/accept", None, {**person, "email": "invmembro@example.com"})
expect(status, 409, "10. E-mail já cadastrado: 409", body)

status, body = request("POST", f"/invites/{TOKEN}/accept", None, {**person, "password": "123"})
expect(status, 400, "11. Senha curta: 400", body)

status, body = request("POST", f"/invites/{TOKEN}/accept", None, person)
check(status == 201 and "aprovar" in body["message"], "12. Júlia envia o cadastro", body)

status, body = request("POST", "/auth/login", None, {"username": "inv_julia", "password": "senha123"})
expect(status, 401, "13. Antes da aprovação, não entra", body)

status, body = request("POST", f"/invites/{TOKEN}/accept", None, {**person, "email": "outra@example.com", "preferredName": "INV Outra"})
expect(status, 409, "14. Mesmo usuário em outro pedido pendente: 409", body)

status, body = request("POST", f"/invites/{TOKEN}/accept", None, {**person, "username": "inv_pedro", "email": "pedro.inv@example.com", "preferredName": "INV Pedro", "fullName": "Pedro Convite", "gender": "MALE", "whatsapp": None})
expect(status, 201, "15. Segunda pessoa usa o mesmo link", body)

status, body = request("POST", f"/invites/{TOKEN}/accept", None, {**person, "username": "inv_ana", "email": "ana.inv@example.com", "preferredName": "INV Ana", "whatsapp": None})
expect(status, 410, "16. Terceira pessoa: o link já foi usado 2 vezes (410)", body)

status, body = request("GET", f"/invites/{TOKEN}")
expect(status, 410, "17. Abrir o link esgotado: 410", body)

check(any(n["type"] == "INVITE_REQUEST" for n in notifications(ADMIN)), "18. Admin é avisado no sininho")

status, body = request("GET", "/admin/invite-requests/pending-count", ADMIN)
check(body["count"] >= 2, "19. Contador de pedidos pendentes", body)

status, reqs = request("GET", "/admin/invite-requests", ADMIN)
julia = next(r for r in reqs["items"] if r["username"] == "inv_julia")
pedro = next(r for r in reqs["items"] if r["username"] == "inv_pedro")
check(julia["email"] == "julia.inv@example.com" and julia["whatsapp"] == "11988887777" and julia["fullName"] == "Júlia Souza Convite"
      and julia["congregation"]["id"] == CA and "password" not in json.dumps(julia).lower(),
      "20. Pedido mostra os dados normalizados e nunca a senha", julia)

status, body = request("GET", "/admin/invite-requests", MEMBER)
expect(status, 403, "21. Não-admin não vê pedidos", body)

status, body = request("POST", f"/admin/invite-requests/{julia['id']}/approve", ADMIN)
check(status == 201 and body["personId"], "22. Admin aprova a Júlia", body)

created = mysql(f"SELECT p.role, p.congregation_id, u.username, u.email_verified_at IS NULL FROM people p JOIN users u ON u.person_id = p.id WHERE p.id = {body['personId']}")
check(created.split("\t") == ["GUARDIAN", str(CA), "inv_julia", "1"], "23. Virou pessoa + conta, na congregação e função do convite", created)

status, body = request("POST", "/auth/login", None, {"username": "inv_julia", "password": "senha123"})
check(status == 401 and body.get("code") == "ACCOUNT_NOT_VERIFIED", "24. Login pede a confirmação do e-mail (como toda conta nova)", body)

status, body = request("POST", f"/admin/invite-requests/{julia['id']}/approve", ADMIN)
expect(status, 404, "25. Aprovar de novo: 404", body)

status, body = request("POST", f"/admin/invite-requests/{pedro['id']}/reject", ADMIN)
expect(status, 201, "26. Admin recusa o Pedro", body)
check(mysql(f"SELECT password_hash FROM invite_requests WHERE id = {pedro['id']}") == "", "27. Senha do pedido recusado é apagada")

status, inv2 = request("POST", "/admin/invites", ADMIN, {"congregationId": CA, "role": "ASSISTANT", "validDays": 1, "maxUses": 5})
status, body = request("DELETE", f"/admin/invites/{inv2['id']}", ADMIN)
check(status == 200 and body["state"] == "REVOKED", "28. Admin cancela um convite", body)
status, body = request("GET", f"/invites/{inv2['token']}")
expect(status, 410, "29. Link cancelado não abre", body)

audit = mysql("SELECT COUNT(*) FROM audit_logs WHERE action IN ('INVITE_CREATE','INVITE_REVOKE','INVITE_REQUEST_APPROVE','INVITE_REQUEST_REJECT') AND user_id = (SELECT id FROM users WHERE username = 'inv_admin')")
check(int(audit) >= 5, "30. Ações do admin ficam na auditoria", audit)

print(f"\n[PASS] {PASSED} verificações de convites concluídas")
