#!/usr/bin/env python3
"""
Lambkin — aniversariantes do mês e aviso no dia.

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-birthdays.sh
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

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

TODAY = datetime.now(ZoneInfo(os.environ.get("APP_TIMEZONE", "America/Sao_Paulo"))).date()
TOMORROW = TODAY + timedelta(days=1)
OTHER_MONTH = 1 if TODAY.month != 1 else 6

def born(day, years_ago=30):
    # Mesmo dia/mês, ano passado (29/02 vira 28/02 se preciso)
    try:
        return day.replace(year=day.year - years_ago).isoformat()
    except ValueError:
        return day.replace(year=day.year - years_ago, day=28).isoformat()

print("\n========================================")
print(" LAMBKIN - ANIVERSARIANTES")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'bday\\_%'")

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
DELETE FROM notifications WHERE FIND_IN_SET(user_id, @old) OR FIND_IN_SET(actor_user_id, @old)
   OR (type = 'BIRTHDAY' AND entity_id IN (SELECT id FROM people WHERE preferred_name LIKE 'BDAY %%'));
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'BDAY %%';
DELETE FROM congregations WHERE name IN ('Congregação Bday A', 'Congregação Bday B');

INSERT INTO congregations (name, status) VALUES ('Congregação Bday A', 'A');
SET @a := LAST_INSERT_ID();
INSERT INTO congregations (name, status) VALUES ('Congregação Bday B', 'A');
SET @b := LAST_INSERT_ID();

-- Aniversariante de hoje, com conta
INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'ASSISTANT', 'FEMALE', 'Bia Aniversário', 'BDAY Bia', '%(today)s', 'bdaybia@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'bday_bia', '%(hash)s', 0, NOW(3), 'A');

-- Colega da mesma congregação
INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'MALE', 'Caio Colega', 'BDAY Caio', '%(other)s', 'bdaycaio@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'bday_caio', '%(hash)s', 0, NOW(3), 'A');

-- Criança sem conta que faz aniversário hoje
INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, status)
VALUES (@a, 'LAMB', 'MALE', 'Davi Criança Silva', 'BDAY Davi', '%(kid)s', 'A');

-- Amanhã (mesma congregação) e inativo hoje
INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, status)
VALUES (@a, 'LAMB', 'FEMALE', 'Eva Amanhã', 'BDAY Eva', '%(tomorrow)s', 'A');
INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, status)
VALUES (@a, 'LAMB', 'MALE', 'Inativo Hoje', 'BDAY Inativo', '%(today)s', 'I');

-- Outra congregação, aniversário hoje
INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'ASSISTANT', 'MALE', 'Fabio Outra', 'BDAY Fabio', '%(today)s', 'bdayfabio@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'bday_fabio', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'MINISTRY', 'MALE', 'Admin Bday', 'BDAY Admin', '%(other)s', 'bdayadmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'bday_admin', '%(hash)s', 1, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD)
   .replace("%(today)s", born(TODAY)).replace("%(kid)s", born(TODAY, 8))
   .replace("%(tomorrow)s", born(TOMORROW, 7))
   .replace("%(other)s", date(1990, OTHER_MONTH, 10).isoformat())
   .replace("%%", "%"))

CA = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Bday A'"))
CB = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Bday B'"))
DAVI = int(mysql("SELECT id FROM people WHERE preferred_name = 'BDAY Davi'"))
BIA = int(mysql("SELECT id FROM people WHERE preferred_name = 'BDAY Bia'"))

BIA_T = login("bday_bia")
CAIO = login("bday_caio")
FABIO = login("bday_fabio")
ADMIN = login("bday_admin")

status, body = request("GET", "/birthdays", CAIO)
expect(status, 200, "1. Lista do mês", body)
names = [i["name"] for i in body["items"]]
check(body["month"] == TODAY.month, "2. Padrão é o mês atual", body["month"])
check("BDAY Bia" in names and "BDAY Davi" in names, "3. Inclui quem faz aniversário hoje (com e sem conta)", names)
check("BDAY Inativo" not in names, "4. Não mostra pessoa inativa", names)
check("BDAY Fabio" not in names, "5. Não mostra outra congregação", names)
if TOMORROW.month == TODAY.month:
    check("BDAY Eva" in names, "6. Inclui o resto do mês", names)
else:
    check("BDAY Eva" not in names, "6. Amanhã já é outro mês: não aparece", names)

bia = next(i for i in body["items"] if i["name"] == "BDAY Bia")
check(bia["isToday"] is True and bia["day"] == TODAY.day, "7. Marca quem é hoje", bia)
check(set(bia.keys()) == {"personId", "name", "day", "month", "isToday"}, "8. Sem ano nem idade (privacidade)", bia)
days = [i["day"] for i in body["items"]]
check(days == sorted(days), "9. Ordenado por dia", days)

status, body = request("GET", f"/birthdays?month={OTHER_MONTH}", CAIO)
check(any(i["name"] == "BDAY Caio" for i in body["items"]), "10. Outro mês pelo parâmetro month", body)

status, body = request("GET", "/birthdays?month=13", CAIO)
expect(status, 400, "11. Mês inválido: 400", body)

status, body = request("GET", f"/birthdays?congregationId={CB}", CAIO)
check(not any(i["name"] == "BDAY Fabio" for i in body["items"]), "12. Não-admin não vê outra congregação pelo parâmetro", body)

status, body = request("GET", f"/birthdays?congregationId={CB}", ADMIN)
check(any(i["name"] == "BDAY Fabio" for i in body["items"]), "13. Admin escolhe a congregação", body)

status, body = request("POST", "/admin/birthdays/notify-today", CAIO)
expect(status, 403, "14. Só admin dispara a conferência manual", body)

status, body = request("POST", "/admin/birthdays/notify-today", ADMIN)
expect(status, 201, "15. Conferência dos avisos de hoje", body)

def bday_notes(token):
    return [n for n in notifications(token) if n["type"] == "BIRTHDAY"]

caio_notes = {n["preview"] for n in bday_notes(CAIO)}
check({"BDAY Bia", "BDAY Davi"} <= caio_notes, "16. Colega recebe aviso dos aniversariantes da congregação", caio_notes)
check("BDAY Fabio" not in caio_notes and "BDAY Inativo" not in caio_notes, "17. Nada de outra congregação nem inativo", caio_notes)

bia_notes = {n["preview"] for n in bday_notes(BIA_T)}
check("BDAY Bia" not in bia_notes and "BDAY Davi" in bia_notes, "18. A aniversariante não recebe aviso de si mesma", bia_notes)

check("BDAY Fabio" not in {n["preview"] for n in bday_notes(FABIO)}, "19. Fábio (outra congregação) não é avisado do próprio aniversário")

request("POST", "/admin/birthdays/notify-today", ADMIN)
count = int(mysql(f"SELECT COUNT(*) FROM notifications WHERE type = 'BIRTHDAY' AND entity_id = {DAVI} AND user_id = (SELECT id FROM users WHERE username = 'bday_caio')"))
check(count == 1, "20. Rodar de novo não repete o aviso", count)

note = next(n for n in bday_notes(CAIO) if n["preview"] == "BDAY Davi")
check(note["entityType"] == "person" and note["entityId"] == DAVI and note["actor"] is None, "21. Aviso aponta para a pessoa, sem autor", note)

print(f"\n[PASS] {PASSED} verificações de aniversariantes concluídas")
