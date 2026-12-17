#!/usr/bin/env python3
"""
Lambkin — enquete com link público (votos de fora).

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-poll-link.sh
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




def public(method, path, body=None):
    return request(method, path, None, body)


load_env()

print("\n========================================")
print(" LAMBKIN - ENQUETE COM LINK PÚBLICO")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'plk\\_%'")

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
DELETE FROM people WHERE preferred_name LIKE 'PLK %%';
DELETE FROM congregations WHERE name IN ('Congregação Plk A', 'Congregação Plk B');

INSERT INTO congregations (name, status) VALUES ('Congregação Plk A', 'A');
SET @a := LAST_INSERT_ID();
INSERT INTO congregations (name, status) VALUES ('Congregação Plk B', 'A');
SET @b := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'MINISTRY', 'MALE', 'Ministerio Plk', 'PLK Ministerio', '1980-04-04', 'plkmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'plk_min', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Ana Plk', 'PLK Ana', '1985-04-04', 'plkana@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'plk_ana', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'MINISTRY', 'MALE', 'Outro Plk', 'PLK Outro', '1980-04-04', 'plkoutro@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'plk_other', '%(hash)s', 0, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

MIN = login("plk_min")
ANA = login("plk_ana")
OTHER = login("plk_other")

status, poll = request("POST", "/polls", MIN, {
    "question": "PLK Onde fazer o passeio?", "options": ["Parque", "Sítio", "Lagoa"],
    "resultsVisibility": "AFTER_VOTE",
})
expect(status, 201, "1. Enquete criada", poll)
P = poll["id"]
check(poll["publicToken"] is None and poll["guests"] == [], "2. Começa sem link público", poll)

status, body = request("POST", f"/polls/{P}/public-link", ANA)
expect(status, 403, "3. Membro comum não liga o link", body)

status, body = request("POST", f"/polls/{P}/public-link", OTHER)
expect(status, 403, "4. Outra congregação não liga o link", body)

status, body = request("POST", f"/polls/{P}/public-link", MIN)
TOKEN = body.get("publicToken")
check(status == 201 and TOKEN and len(TOKEN) >= 30, "5. Ministério liga o link (token longo)", body)

status, again = request("POST", f"/polls/{P}/public-link", MIN)
check(again["publicToken"] == TOKEN, "6. Ligar de novo mantém o mesmo link", again)

status, body = request("GET", f"/polls/{P}", ANA)
check(body["publicToken"] is None, "7. Membro comum não vê o token", body)

status, view = public("GET", f"/public/polls/{TOKEN}")
check(status == 200 and view["question"] == "PLK Onde fazer o passeio?" and view["congregationName"] == "Congregação Plk A"
      and view["canSeeResults"] is False and view["options"][0]["votes"] is None,
      "8. Página pública sem login, sem resultados antes de votar", view)

status, body = public("GET", "/public/polls/token-que-nao-existe")
expect(status, 404, "9. Link inválido: 404", body)

opt = [o["id"] for o in view["options"]]

status, body = public("POST", f"/public/polls/{TOKEN}/vote", {"name": "  ", "optionIds": [opt[0]]})
expect(status, 400, "10. Sem nome: 400", body)

status, body = public("POST", f"/public/polls/{TOKEN}/vote", {"name": "12", "optionIds": [opt[0]]})
expect(status, 400, "11. Nome sem letras: 400", body)

status, body = public("POST", f"/public/polls/{TOKEN}/vote", {"name": "João", "optionIds": [opt[0], opt[1]]})
expect(status, 400, "12. Duas opções numa enquete de uma só: 400", body)

status, body = public("POST", f"/public/polls/{TOKEN}/vote", {"name": "João", "optionIds": [999999]})
expect(status, 400, "13. Opção de outra enquete: 400", body)

status, body = public("POST", f"/public/polls/{TOKEN}/vote", {"name": "  José   da Silva ", "optionIds": [opt[1]]})
check(status == 201 and body["voted"] is True and body["canSeeResults"] is True and body["totalVoters"] == 1
      and body["options"][1]["votes"] == 1, "14. Visitante vota e vê o resultado (depois de votar)", body)

status, body = public("POST", f"/public/polls/{TOKEN}/vote", {"name": "JOSE DA SILVA", "optionIds": [opt[0]]})
expect(status, 409, "15. Mesmo nome (sem acento/maiúsculas) não vota duas vezes: 409", body)

status, body = request("POST", f"/polls/{P}/vote", ANA, {"optionIds": [opt[1]]})
check(status == 201 and body["totalVoters"] == 2 and body["guestVoters"] == 1
      and [o["votes"] for o in body["options"]] == [0, 2, 0],
      "16. Resultado junta voto de dentro e de fora", body)

status, body = request("GET", f"/polls/{P}", MIN)
check(body["guests"][0]["name"] == "José da Silva (fora)" and body["guests"][0]["optionIds"] == [opt[1]],
      "17. Quem gerencia vê 'Nome (fora)' e a escolha", body["guests"])

status, body = request("GET", f"/polls/{P}", ANA)
check(body["guests"] == [], "18. Membro comum não vê os nomes de fora", body["guests"])

stored = mysql(f"SELECT voter_name FROM poll_guest_voters WHERE poll_id = {P}")
check(stored == "José da Silva", "19. No banco fica o nome como foi escrito (sem espaços extras)", stored)

status, body = request("DELETE", f"/polls/{P}/public-link", MIN)
check(status == 200 and body["publicToken"] is None, "20. Ministério desliga o link", body)

status, body = public("GET", f"/public/polls/{TOKEN}")
expect(status, 404, "21. Link desligado para de funcionar", body)

status, body = request("POST", f"/polls/{P}/public-link", MIN)
NEW = body["publicToken"]
check(NEW and NEW != TOKEN, "22. Religar gera um link novo", body)

status, body = request("POST", f"/polls/{P}/close", MIN)
status, body = public("POST", f"/public/polls/{NEW}/vote", {"name": "Maria", "optionIds": [opt[0]]})
expect(status, 400, "23. Enquete encerrada não aceita voto de fora", body)

status, view = public("GET", f"/public/polls/{NEW}")
check(view["isOpen"] is False and view["canSeeResults"] is True and view["totalVoters"] == 2,
      "24. Encerrada: a página pública mostra o resultado", view)

count = mysql(f"SELECT COUNT(*) FROM audit_logs WHERE entity_type = 'poll' AND entity_id = {P} AND action LIKE 'POLL_PUBLIC_LINK%%'".replace("%%", "%"))
check(int(count) == 3, "25. Ligar/desligar o link fica na auditoria", count)

print(f"\n[PASS] {PASSED} verificações de enquete com link público concluídas")
