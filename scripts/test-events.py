#!/usr/bin/env python3
"""
Lambkin — agenda da congregação e lembretes.

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-events.sh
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
from zoneinfo import ZoneInfo

TZ = ZoneInfo(os.environ.get("APP_TIMEZONE", "America/Sao_Paulo"))
NOW = datetime.now(TZ)

def local(dt):
    return dt.astimezone(TZ)

def iso(dt):
    return dt.astimezone(timezone.utc).isoformat()

def day(dt):
    return local(dt).date().isoformat()

print("\n========================================")
print(" LAMBKIN - AGENDA")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'evt\\_%'")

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
DELETE FROM events WHERE FIND_IN_SET(created_by_user_id, @old);
DELETE FROM user_sessions WHERE FIND_IN_SET(user_id, @old);
DELETE FROM audit_logs WHERE FIND_IN_SET(user_id, @old);
DELETE FROM users WHERE FIND_IN_SET(id, @old);
DELETE FROM people WHERE preferred_name LIKE 'EVT %%';
DELETE FROM congregations WHERE name IN ('Congregação Evt A', 'Congregação Evt B');

INSERT INTO congregations (name, status) VALUES ('Congregação Evt A', 'A');
SET @a := LAST_INSERT_ID();
INSERT INTO congregations (name, status) VALUES ('Congregação Evt B', 'A');
SET @b := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'ASSISTANT', 'FEMALE', 'Auxiliar Evt', 'EVT Auxiliar', '1990-03-03', 'evtaux@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'evt_aux', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'MINISTRY', 'MALE', 'Ministerio Evt', 'EVT Ministerio', '1980-03-03', 'evtmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'evt_min', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Membro Evt', 'EVT Membro', '1985-03-03', 'evtmembro@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'evt_member', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'ASSISTANT', 'MALE', 'Outra Evt', 'EVT Outra', '1988-03-03', 'evtoutra@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'evt_other', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'MINISTRY', 'MALE', 'Admin Evt', 'EVT Admin', '1975-03-03', 'evtadmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'evt_admin', '%(hash)s', 1, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

CA = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Evt A'"))
CB = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Evt B'"))

AUX = login("evt_aux")
MIN = login("evt_min")
MEMBER = login("evt_member")
OTHER = login("evt_other")
ADMIN = login("evt_admin")

# Próxima quarta-feira às 19h30 (horário de São Paulo)
days_ahead = (2 - NOW.weekday()) % 7 or 7
wed = (NOW + timedelta(days=days_ahead)).replace(hour=19, minute=30, second=0, microsecond=0)

culto = {
    "title": "  EVT Culto de quarta  ",
    "category": "WORSHIP",
    "startsAt": iso(wed),
    "durationMinutes": 90,
    "location": "Templo central",
    "recurrence": "WEEKLY",
}

status, body = request("POST", "/events", MEMBER, culto)
expect(status, 403, "1. Membro comum não cria evento", body)

status, ev = request("POST", "/events", AUX, culto)
expect(status, 201, "2. Auxiliar cria culto toda quarta", ev)
check(ev["title"] == "EVT Culto de quarta" and ev["recurrence"] == "WEEKLY" and ev["canManage"], "3. Título sem espaços; pode gerenciar", ev)
check(len(ev["nextOccurrences"]) == 5, "4. Mostra as próximas 5 datas", ev["nextOccurrences"])
starts = [local(datetime.fromisoformat(o["start"].replace("Z", "+00:00"))) for o in ev["nextOccurrences"]]
check(all(s.weekday() == 2 and (s.hour, s.minute) == (19, 30) for s in starts), "5. Todas na quarta às 19h30 (horário local)", [str(s) for s in starts])
check(all((b - a).days == 7 for a, b in zip(starts, starts[1:])), "6. Uma por semana")
EV = ev["eventId"]

status, body = request("GET", f"/events?from={day(wed)}&to={day(wed + timedelta(days=27))}", MEMBER)
mine = [i for i in body["items"] if i["eventId"] == EV]
check(status == 200 and len(mine) == 4, "7. Membro vê 4 quartas em 4 semanas", body)
check(mine[0]["end"] is not None, "8. Ocorrência tem horário de término", mine[0])

status, body = request("GET", f"/events?from={day(wed)}", OTHER)
check(not [i for i in body["items"] if i["eventId"] == EV], "9. Outra congregação não vê", body)

status, body = request("GET", f"/events/{EV}", OTHER)
expect(status, 403, "10. Outra congregação não abre o evento", body)

status, body = request("GET", f"/events?from={day(wed)}&congregationId={CA}", OTHER)
check(not [i for i in body["items"] if i["eventId"] == EV], "11. Não-admin não troca de congregação pelo parâmetro", body)

status, body = request("GET", f"/events?from={day(wed)}&congregationId={CA}", ADMIN)
check([i for i in body["items"] if i["eventId"] == EV], "12. Admin vê a agenda da congregação escolhida", body)

status, body = request("GET", "/events?from=2026-01-01&to=2026-12-31", MEMBER)
expect(status, 400, "13. Período maior que 100 dias: 400", body)

status, body = request("GET", "/events?from=2026-02-31", MEMBER)
expect(status, 400, "14. Data inexistente: 400", body)

status, body = request("PATCH", f"/events/{EV}", MEMBER, {"title": "x"})
expect(status, 403, "15. Membro não edita", body)

status, body = request("PATCH", f"/events/{EV}", OTHER, {"title": "x"})
expect(status, 403, "16. Auxiliar de outra congregação não edita", body)

status, body = request("PATCH", f"/events/{EV}", MIN, {"location": "", "recurrenceUntil": day(wed + timedelta(days=14))})
check(status == 200 and body["location"] is None and len(body["nextOccurrences"]) == 3,
      "17. Ministério da congregação edita: limpa o local e encerra a repetição em 2 semanas", body)

status, body = request("PATCH", f"/events/{EV}", AUX, {"recurrenceUntil": day(wed - timedelta(days=1))})
expect(status, 400, "18. Data final antes do primeiro evento: 400", body)

status, body = request("POST", "/events", AUX, {**culto, "title": " "})
expect(status, 400, "19. Título vazio: 400", body)

status, body = request("POST", "/events", AUX, {**culto, "durationMinutes": 2000})
expect(status, 400, "20. Duração acima de 24 h: 400", body)

status, body = request("POST", "/events", AUX, {**culto, "category": "FESTA"})
expect(status, 400, "21. Categoria inválida: 400", body)

status, body = request("POST", "/events", ADMIN, {**culto, "title": "EVT Ensaio regional", "congregationId": CA, "recurrence": "NONE", "category": "REHEARSAL"})
check(status == 201 and body["congregationId"] == CA, "22. Admin cria evento para outra congregação", body)

status, body = request("POST", "/events", OTHER, {**culto, "congregationId": CA})
check(status == 201 and body["congregationId"] == CB, "23. Não-admin sempre cria na própria congregação", body)
OTHER_EV = body["eventId"]

# Mensal no dia 31
status, monthly = request("POST", "/events", AUX, {
    "title": "EVT Reunião mensal", "category": "MEETING", "recurrence": "MONTHLY",
    "startsAt": iso(datetime(NOW.year + 1, 1, 31, 10, 0, tzinfo=TZ)),
})
expect(status, 201, "24. Evento mensal no dia 31", monthly)
months = [local(datetime.fromisoformat(o["start"].replace("Z", "+00:00"))).month for o in monthly["nextOccurrences"]]
check(months[:3] == [1, 3, 5], "25. Mensal pula meses sem dia 31", months)

# ------------------------------------------------------------- lembretes
soon = NOW + timedelta(minutes=40)
tomorrow = NOW + timedelta(hours=20)
status, ev_soon = request("POST", "/events", AUX, {"title": "EVT Ensaio daqui a pouco", "category": "REHEARSAL", "recurrence": "NONE", "startsAt": iso(soon)})
status, ev_tom = request("POST", "/events", AUX, {"title": "EVT Reunião amanhã", "category": "MEETING", "recurrence": "NONE", "startsAt": iso(tomorrow)})
status, ev_far = request("POST", "/events", AUX, {"title": "EVT Daqui a 3 dias", "category": "OTHER", "recurrence": "NONE", "startsAt": iso(NOW + timedelta(days=3))})

status, body = request("POST", "/admin/events/send-reminders", AUX)
expect(status, 403, "26. Só admin força os lembretes", body)

status, body = request("POST", "/admin/events/send-reminders", ADMIN)
expect(status, 201, "27. Conferência dos lembretes", body)

def reminders(token):
    return [n for n in notifications(token) if n["type"].startswith("EVENT_REMINDER")]

mem = reminders(MEMBER)
hour = [n for n in mem if n["type"] == "EVENT_REMINDER_HOUR" and n["entityId"] == ev_soon["eventId"]]
dayr = [n for n in mem if n["type"] == "EVENT_REMINDER_DAY" and n["entityId"] == ev_tom["eventId"]]
check(len(hour) == 1 and hour[0]["preview"].startswith("EVT Ensaio daqui a pouco ·"), "28. Lembrete de 1 hora para o evento em 40 min", mem)
check(len(dayr) == 1, "29. Lembrete do dia para o evento em 20 h", mem)
check(not [n for n in mem if n["entityId"] == ev_far["eventId"]], "30. Evento em 3 dias ainda não lembra", mem)
check(not [n for n in reminders(OTHER) if n["entityId"] in (ev_soon["eventId"], ev_tom["eventId"])], "31. Outra congregação não recebe")

request("POST", "/admin/events/send-reminders", ADMIN)
check(len([n for n in reminders(MEMBER) if n["entityId"] == ev_soon["eventId"]]) == 1, "32. Rodar de novo não repete")

status, body = request("DELETE", f"/events/{ev_tom['eventId']}", MEMBER)
expect(status, 403, "33. Membro não exclui", body)
status, body = request("DELETE", f"/events/{ev_tom['eventId']}", AUX)
expect(status, 200, "34. Auxiliar exclui", body)
status, body = request("GET", f"/events/{ev_tom['eventId']}", MEMBER)
expect(status, 404, "35. Evento excluído some", body)

audit = mysql(f"SELECT COUNT(*) FROM audit_logs WHERE entity_type = 'event' AND entity_id = {EV}")
check(int(audit) == 2, "36. Criar e editar ficam na auditoria", audit)

print(f"\n[PASS] {PASSED} verificações da agenda concluídas")
