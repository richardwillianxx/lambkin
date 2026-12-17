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




load_env()

print("\n========================================")
print(" LAMBKIN - LEMBRETES DA AGENDA DO MEU JEITO")
print("========================================\n")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'erp\\_%'")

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
DELETE FROM event_reminder_preferences WHERE FIND_IN_SET(user_id, @old);
DELETE FROM user_tokens WHERE FIND_IN_SET(user_id, @old);
DELETE FROM notifications WHERE FIND_IN_SET(user_id, @old) OR FIND_IN_SET(actor_user_id, @old);
DELETE FROM poll_votes WHERE FIND_IN_SET(user_id, @old);
DELETE FROM polls WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'ERP %%';
DELETE FROM congregations WHERE name IN ('Congregação Erp A', 'Congregação Erp B');

INSERT INTO congregations (name, status) VALUES ('Congregação Erp A', 'A');
SET @a := LAST_INSERT_ID();
INSERT INTO congregations (name, status) VALUES ('Congregação Erp B', 'A');
SET @b := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'ASSISTANT', 'FEMALE', 'Auxiliar Erp', 'ERP Auxiliar', '1984-04-04', 'erpaux@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'erp_aux', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Ana Erp', 'ERP Ana', '1985-04-04', 'erpana@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'erp_ana', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Bia Erp', 'ERP Bia', '1986-04-04', 'erpbia@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'erp_bia', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'MINISTRY', 'MALE', 'Admin Erp', 'ERP Admin', '1980-04-04', 'erpadmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'erp_admin', '%(hash)s', 1, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

AUX = login("erp_aux")
ANA = login("erp_ana")
BIA = login("erp_bia")
ADMIN = login("erp_admin")

from datetime import datetime, timedelta, timezone
NOW = datetime.now(timezone.utc)
iso = lambda d: d.strftime("%Y-%m-%dT%H:%M:%S.000Z")

status, body = request("GET", "/me/event-reminders")
expect(status, 401, "1. Sem login não vê preferências", body)

status, body = request("GET", "/me/event-reminders", ANA)
check(status == 200 and body == {"week": False, "day": True, "hour": True,
      "categories": ["WORSHIP", "REHEARSAL", "MEETING", "YOUTH", "CHILDREN", "OTHER"]},
      "2. Padrão: 1 dia e 1 hora antes, todos os tipos", body)

status, body = request("PUT", "/me/event-reminders", BIA, {"week": True, "day": False, "hour": True, "categories": ["XYZ"]})
expect(status, 400, "3. Tipo de evento desconhecido é recusado", body)

status, body = request("PUT", "/me/event-reminders", BIA, {"week": True, "categories": ["WORSHIP"]})
expect(status, 400, "4. Faltando campos é recusado", body)

status, body = request("PUT", "/me/event-reminders", BIA, {"week": True, "day": False, "hour": True, "categories": ["REHEARSAL", "WORSHIP"]})
check(status == 200 and body == {"week": True, "day": False, "hour": True, "categories": ["WORSHIP", "REHEARSAL"]},
      "5. Bia escolhe: 1 semana e 1 hora, só cultos e ensaios", body)

status, body = request("GET", "/me/event-reminders", BIA)
check(body["week"] is True and body["day"] is False, "6. Preferência fica salva", body)

status, body = request("GET", "/me/event-reminders", ANA)
check(body["week"] is False and body["day"] is True, "7. Preferência de uma pessoa não muda a de outra", body)

def make(title, category, start):
    status, ev = request("POST", "/events", AUX, {"title": title, "category": category, "recurrence": "NONE", "startsAt": iso(start)})
    expect(status, 201, f"Evento {title}", ev)
    return ev["eventId"]

W3 = make("ERP Culto em 3 dias", "WORSHIP", NOW + timedelta(days=3))
R3 = make("ERP Ensaio em 3 dias", "REHEARSAL", NOW + timedelta(days=3, hours=1))
M20 = make("ERP Reunião amanhã", "MEETING", NOW + timedelta(hours=20))
W40 = make("ERP Culto daqui a pouco", "WORSHIP", NOW + timedelta(minutes=40))
F10 = make("ERP Culto em 10 dias", "WORSHIP", NOW + timedelta(days=10))

status, body = request("POST", "/admin/events/send-reminders", ADMIN)
expect(status, 201, "8. Conferência dos lembretes", body)

def got(token):
    status, body = request("GET", "/notifications?limit=50", token)
    items = body["items"] if isinstance(body, dict) else body
    return {(n["entityId"], n["type"]) for n in items if n["type"].startswith("EVENT_REMINDER")}

ana = got(ANA)
check(ana == {(M20, "EVENT_REMINDER_DAY"), (W40, "EVENT_REMINDER_HOUR")},
      "9. Ana (padrão) recebe 1 dia e 1 hora, nada da semana", ana)

bia = got(BIA)
check(bia == {(W3, "EVENT_REMINDER_WEEK"), (R3, "EVENT_REMINDER_WEEK"), (W40, "EVENT_REMINDER_HOUR")},
      "10. Bia recebe 1 semana de culto e ensaio, 1 hora do culto, nada da reunião", bia)

check(not any(e == F10 for e, _ in ana | bia), "11. Evento a mais de 7 dias não avisa ninguém", [ana, bia])

request("POST", "/admin/events/send-reminders", ADMIN)
check(got(BIA) == bia and got(ANA) == ana, "12. Rodar de novo não repete")

status, body = request("PUT", "/me/event-reminders", ANA, {"week": False, "day": False, "hour": False, "categories": []})
check(status == 200 and body["categories"] == [], "13. Dá para desligar tudo", body)

print(f"\n[PASS] {PASSED} verificações de lembretes personalizados concluídas")
