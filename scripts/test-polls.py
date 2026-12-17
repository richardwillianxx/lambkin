#!/usr/bin/env python3
"""
Lambkin — enquetes.

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-polls.sh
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

from datetime import datetime, timedelta, timezone

def iso(**delta):
    return (datetime.now(timezone.utc) + timedelta(**delta)).isoformat()

print("\n========================================")
print(" LAMBKIN - ENQUETES")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'poll\\_%'")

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
DELETE FROM people WHERE preferred_name LIKE 'POLL %%';
DELETE FROM congregations WHERE name IN ('Congregação Poll A', 'Congregação Poll B');

INSERT INTO congregations (name, status) VALUES ('Congregação Poll A', 'A');
SET @a := LAST_INSERT_ID();
INSERT INTO congregations (name, status) VALUES ('Congregação Poll B', 'A');
SET @b := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'MINISTRY', 'MALE', 'Ministerio Poll', 'POLL Ministerio', '1980-04-04', 'pollmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'poll_min', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Ana Poll', 'POLL Ana', '1985-04-04', 'pollana@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'poll_ana', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'MALE', 'Beto Poll', 'POLL Beto', '1986-04-04', 'pollbeto@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'poll_beto', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'ASSISTANT', 'MALE', 'Outra Poll', 'POLL Outra', '1988-04-04', 'polloutra@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'poll_other', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'MINISTRY', 'MALE', 'Admin Poll', 'POLL Admin', '1975-04-04', 'polladmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'poll_admin', '%(hash)s', 1, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

CA = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Poll A'"))

MIN = login("poll_min")
ANA = login("poll_ana")
BETO = login("poll_beto")
OTHER = login("poll_other")
ADMIN = login("poll_admin")

base = {"question": "  POLL Qual sábado para o passeio?  ", "options": [" 14/02 ", "21/02", "28/02"]}

status, body = request("POST", "/polls", ANA, base)
expect(status, 403, "1. Membro comum não cria enquete", body)

status, body = request("POST", "/polls", MIN, {**base, "options": ["Só uma"]})
expect(status, 400, "2. Menos de 2 opções: 400", body)

status, body = request("POST", "/polls", MIN, {**base, "options": [str(i) for i in range(11)]})
expect(status, 400, "3. Mais de 10 opções: 400", body)

status, body = request("POST", "/polls", MIN, {**base, "options": ["Sim", "sim"]})
expect(status, 400, "4. Opções repetidas: 400", body)

status, body = request("POST", "/polls", MIN, {**base, "options": ["Sim", "  "]})
expect(status, 400, "5. Opção vazia: 400", body)

status, body = request("POST", "/polls", MIN, {**base, "closesAt": iso(hours=-1)})
expect(status, 400, "6. Encerramento no passado: 400", body)

status, poll = request("POST", "/polls", MIN, base)
expect(status, 201, "7. Ministério cria enquete (escolha única, resultado após votar)", poll)
check(poll["question"] == "POLL Qual sábado para o passeio?" and [o["text"] for o in poll["options"]] == ["14/02", "21/02", "28/02"],
      "8. Pergunta e opções sem espaços nas pontas, na ordem", poll)
P = poll["id"]
O = [o["id"] for o in poll["options"]]

check(any(n["type"] == "POLL_CREATED" and n["entityId"] == P for n in notifications(ANA)), "9. Congregação recebe aviso de enquete nova")
check(not any(n["type"] == "POLL_CREATED" and n["entityId"] == P for n in notifications(OTHER)), "10. Outra congregação não")

status, body = request("GET", f"/polls/{P}", ANA)
check(body["canSeeResults"] is False and body["options"][0]["votes"] is None and body["totalVoters"] is None,
      "11. Antes de votar, quem vota não vê resultado", body)

status, body = request("GET", f"/polls/{P}", MIN)
check(body["canSeeResults"] is True and body["canManage"] is True, "12. Quem gerencia sempre vê o resultado", body)

status, body = request("POST", f"/polls/{P}/vote", ANA, {"optionIds": [O[0], O[1]]})
expect(status, 400, "13. Escolha única: duas opções é 400", body)

status, body = request("POST", f"/polls/{P}/vote", ANA, {"optionIds": [999999]})
expect(status, 400, "14. Opção de outra enquete: 400", body)

status, body = request("POST", f"/polls/{P}/vote", ANA, {"optionIds": [O[0]]})
check(status == 201 and body["hasVoted"] and body["myOptionIds"] == [O[0]] and body["canSeeResults"] and body["options"][0]["votes"] == 1,
      "15. Ana vota e passa a ver o resultado", body)

status, body = request("POST", f"/polls/{P}/vote", ANA, {"optionIds": [O[1]]})
check(body["myOptionIds"] == [O[1]] and body["options"][0]["votes"] == 0 and body["options"][1]["votes"] == 1 and body["totalVoters"] == 1,
      "16. Trocar o voto não duplica", body)

request("POST", f"/polls/{P}/vote", BETO, {"optionIds": [O[1]]})
status, body = request("GET", f"/polls/{P}", ANA)
check(body["totalVoters"] == 2 and body["options"][1]["percent"] == 100, "17. Totais e porcentagem", body)
check("voters" not in json.dumps(body) and "POLL Beto" not in json.dumps(body), "18. Voto anônimo: não mostra quem votou", body)

status, body = request("GET", f"/polls/{P}", OTHER)
expect(status, 403, "19. Outra congregação não abre", body)

status, body = request("POST", f"/polls/{P}/vote", ADMIN, {"optionIds": [O[0]]})
expect(status, 403, "20. Admin de outra congregação acompanha mas não vota", body)

status, body = request("DELETE", f"/polls/{P}/vote", BETO)
check(status == 200 and not body["hasVoted"] and body["totalVoters"] is None, "21. Beto tira o voto (e volta a não ver o resultado)", body)

status, body = request("POST", f"/polls/{P}/close", ANA)
expect(status, 403, "22. Membro não encerra", body)

status, body = request("POST", f"/polls/{P}/close", MIN)
check(status == 201 and body["isOpen"] is False and body["canVote"] is False, "23. Ministério encerra", body)

status, body = request("GET", f"/polls/{P}", BETO)
check(body["canSeeResults"] is True and body["totalVoters"] == 1, "24. Encerrada: todos veem o resultado", body)

status, body = request("POST", f"/polls/{P}/vote", BETO, {"optionIds": [O[0]]})
expect(status, 400, "25. Não vota em enquete encerrada", body)

status, body = request("GET", "/polls?status=closed", ANA)
check(any(p["id"] == P for p in body), "26. Aparece em Encerradas", body)
status, body = request("GET", "/polls", ANA)
check(not any(p["id"] == P for p in body), "27. Sai das Abertas", body)

# Múltipla escolha, resultado só no fim, encerramento automático
status, multi = request("POST", "/polls", MIN, {
    "question": "POLL Quais hinos no ensaio?", "options": ["Hino 5", "Hino 12", "Hino 30"],
    "allowMultiple": True, "resultsVisibility": "AFTER_CLOSE", "closesAt": iso(days=2),
})
expect(status, 201, "28. Enquete de múltipla escolha com resultado só no fim", multi)
M = multi["id"]
MO = [o["id"] for o in multi["options"]]
status, body = request("POST", f"/polls/{M}/vote", ANA, {"optionIds": [MO[0], MO[2]]})
check(status == 201 and sorted(body["myOptionIds"]) == sorted([MO[0], MO[2]]) and body["canSeeResults"] is False,
      "29. Vota em duas e ainda não vê o resultado", body)

mysql(f"UPDATE polls SET closes_at = NOW(3) - INTERVAL 1 MINUTE WHERE id = {M}")
status, body = request("GET", f"/polls/{M}", ANA)
check(body["isOpen"] is False and body["canSeeResults"] and body["options"][0]["votes"] == 1, "30. Passou da data: encerra sozinha e mostra o resultado", body)

status, body = request("POST", "/polls", ADMIN, {**base, "question": "POLL do admin", "congregationId": CA})
check(status == 201 and body["congregationId"] == CA, "31. Admin cria para outra congregação", body)

status, body = request("DELETE", f"/polls/{body['id']}", ANA)
expect(status, 403, "32. Membro não exclui", body)
status, body = request("DELETE", f"/polls/{M}", MIN)
expect(status, 200, "33. Ministério exclui", body)
status, body = request("GET", f"/polls/{M}", ANA)
expect(status, 404, "34. Enquete excluída some", body)

audit = mysql(f"SELECT COUNT(*) FROM audit_logs WHERE entity_type = 'poll' AND entity_id = {P}")
check(int(audit) == 2, "35. Criar e encerrar ficam na auditoria", audit)

print(f"\n[PASS] {PASSED} verificações de enquetes concluídas")
