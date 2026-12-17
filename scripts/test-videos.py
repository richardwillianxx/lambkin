#!/usr/bin/env python3
"""
Lambkin — vídeos recomendados (YouTube).

Requer: API em http://localhost:3000 e o container lambkin-db.
Uso: bash scripts/test-videos.sh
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
print(" LAMBKIN - VÍDEOS")
print("========================================\n")
print("Preparando dados de teste...")

HASH = argon_hash(PASSWORD)
OLD = mysql("SELECT IFNULL(GROUP_CONCAT(id), '0') FROM users WHERE username LIKE 'vid\\_%'")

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
DELETE FROM people WHERE preferred_name LIKE 'VID %%';
DELETE FROM congregations WHERE name IN ('Congregação Vid A', 'Congregação Vid B');

INSERT INTO congregations (name, status) VALUES ('Congregação Vid A', 'A');
SET @a := LAST_INSERT_ID();
INSERT INTO congregations (name, status) VALUES ('Congregação Vid B', 'A');
SET @b := LAST_INSERT_ID();

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'MINISTRY', 'MALE', 'Ministerio Vid', 'VID Ministerio', '1980-04-04', 'vidmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'vid_min', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'ASSISTANT', 'FEMALE', 'Auxiliar Vid', 'VID Auxiliar', '1984-04-04', 'vidaux@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'vid_aux', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@a, 'GUARDIAN', 'FEMALE', 'Ana Vid', 'VID Ana', '1985-04-04', 'vidana@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'vid_ana', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'MINISTRY', 'MALE', 'Outra Vid', 'VID Outra', '1988-04-04', 'vidoutra@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'vid_other', '%(hash)s', 0, NOW(3), 'A');

INSERT INTO people (congregation_id, role, gender, full_name, preferred_name, birth_date, email, status)
VALUES (@b, 'GUARDIAN', 'MALE', 'Admin Vid', 'VID Admin', '1975-04-04', 'vidadmin@example.com', 'A');
INSERT INTO users (person_id, username, password_hash, is_system_admin, email_verified_at, status)
VALUES (LAST_INSERT_ID(), 'vid_admin', '%(hash)s', 1, NOW(3), 'A');
""".replace("%(hash)s", HASH).replace("%(old)s", OLD).replace("%%", "%"))

CA = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Vid A'"))
CB = int(mysql("SELECT id FROM congregations WHERE name = 'Congregação Vid B'"))

MIN = login("vid_min")
AUX = login("vid_aux")
ANA = login("vid_ana")
OTHER = login("vid_other")
ADMIN = login("vid_admin")

# IDs fictícios (11 caracteres). Sem internet o YouTube não responde;
# com internet, ele diz que não existem. Por isso sempre mandamos o título.
V1, V2, V3, V4 = "vidTeste001", "vidTeste002", "vidTeste003", "vidTeste004"

# --- Categorias ---------------------------------------------------------
status, body = request("POST", "/video-categories", ANA, {"name": "Hinos"})
expect(status, 403, "1. Membro comum não cria categoria", body)

status, body = request("POST", "/video-categories", MIN, {"name": "   "})
expect(status, 400, "2. Nome vazio: 400", body)

status, hist = request("POST", "/video-categories", MIN, {"name": "  Histórias bíblicas  "})
check(status == 201 and hist["name"] == "Histórias bíblicas" and hist["videoCount"] == 0,
      "3. Ministério cria categoria (sem espaços nas pontas)", hist)

status, body = request("POST", "/video-categories", AUX, {"name": "HISTÓRIAS BÍBLICAS"})
expect(status, 409, "4. Nome repetido (sem diferenciar maiúsculas): 409", body)

status, hinos = request("POST", "/video-categories", AUX, {"name": "Hinos"})
expect(status, 201, "5. Auxiliar também cria categoria", hinos)

status, outra = request("POST", "/video-categories", OTHER, {"name": "Hinos"})
expect(status, 201, "6. Outra congregação pode ter o mesmo nome", outra)

status, body = request("GET", "/video-categories", ANA)
check(status == 200 and [c["name"] for c in body] == ["Hinos", "Histórias bíblicas"],
      "7. Membro vê só as categorias da própria congregação, em ordem alfabética", body)

status, body = request("PATCH", f"/video-categories/{hinos['id']}", OTHER, {"name": "X"})
expect(status, 403, "8. Outra congregação não renomeia", body)

# --- Link ----------------------------------------------------------------
status, body = request("GET", "/videos/lookup?url=https%3A%2F%2Fvimeo.com%2F1", MIN)
expect(status, 400, "9. Link que não é do YouTube: 400", body)

status, body = request("GET", f"/videos/lookup?url=https%3A%2F%2Fyoutu.be%2F{V1}", ANA)
expect(status, 403, "10. Membro comum não consulta link", body)

status, body = request("GET", f"/videos/lookup?url=https%3A%2F%2Fyoutu.be%2F{V1}%3Fsi%3Dx", MIN)
check(
    (status == 200 and body["youtubeId"] == V1 and body["thumbnailUrl"].endswith(f"/vi/{V1}/hqdefault.jpg"))
    or status == 400,
    "11. Consulta do link extrai o ID (ou o YouTube diz que não existe)", body,
)

# --- Cadastro -------------------------------------------------------------
base = {
    "url": f"https://www.youtube.com/watch?v={V1}&t=10s",
    "title": "  VID Davi e Golias  ",
    "description": "  Para os pequenos  ",
    "audience": "CHILDREN",
    "categoryIds": [hist["id"]],
}

status, body = request("POST", "/videos", ANA, base)
expect(status, 403, "12. Membro comum não cadastra vídeo", body)

status, body = request("POST", "/videos", MIN, {**base, "categoryIds": []})
expect(status, 400, "13. Sem categoria: 400", body)

status, body = request("POST", "/videos", MIN, {**base, "categoryIds": [outra["id"]]})
expect(status, 400, "14. Categoria de outra congregação: 400", body)

status, body = request("POST", "/videos", MIN, {**base, "audience": "ADULTOS"})
expect(status, 400, "15. Público inválido: 400", body)

status, body = request("POST", "/videos", MIN, {**base, "url": "https://evil.com/watch?v=" + V1})
expect(status, 400, "16. Link de outro site: 400", body)

status, v1 = request("POST", "/videos", MIN, base)
check(
    status == 201 and v1["youtubeId"] == V1 and v1["title"] == "VID Davi e Golias"
    and v1["description"] == "Para os pequenos" and v1["audience"] == "CHILDREN"
    and [c["name"] for c in v1["categories"]] == ["Histórias bíblicas"]
    and v1["featured"] is False and v1["canManage"] is True
    and v1["watchUrl"] == f"https://www.youtube.com/watch?v={V1}",
    "17. Ministério cadastra vídeo infantil", v1,
)

status, body = request("POST", "/videos", AUX, {**base, "url": f"https://youtu.be/{V1}"})
expect(status, 409, "18. Mesmo vídeo duas vezes na congregação: 409", body)

status, body = request("POST", "/videos", OTHER, {**base, "categoryIds": [outra["id"]]})
expect(status, 201, "19. Outra congregação pode ter o mesmo vídeo", body)
OTHER_VIDEO = body["id"]

status, v2 = request("POST", "/videos", AUX, {
    "url": f"https://www.youtube.com/shorts/{V2}", "title": "VID Hino 5", "audience": "YOUTH",
    "categoryIds": [hinos["id"]], "featured": True,
})
expect(status, 201, "20. Auxiliar cadastra vídeo para jovens, em destaque", v2)

status, v3 = request("POST", "/videos", MIN, {
    "url": V3, "title": "VID Parábola do semeador", "audience": "ALL",
    "categoryIds": [hist["id"], hinos["id"]],
})
check(status == 201 and len(v3["categories"]) == 2, "21. Vídeo para todos com duas categorias", v3)

status, v4 = request("POST", "/videos", ADMIN, {
    "url": f"https://youtu.be/{V4}", "title": "VID Admin escolhe", "audience": "ALL",
    "categoryIds": [hinos["id"]], "congregationId": CA,
})
check(status == 201 and v4["congregationId"] == CA, "22. Admin cadastra em outra congregação", v4)

# --- Listas e abas --------------------------------------------------------
def titles(token, query=""):
    status, body = request("GET", "/videos" + query, token)
    check(status == 200, f"Lista {query}", body)
    return [v["title"] for v in body["items"]], body

names, body = titles(ANA, "?tab=children")
check(set(names) == {"VID Davi e Golias", "VID Parábola do semeador", "VID Admin escolhe"} and body["canManage"] is False,
      "23. Aba crianças: Crianças + Todos (e membro não gerencia)", body)

names, body = titles(ANA, "?tab=recommended")
check(names[0] == "VID Hino 5" and set(names) == {"VID Hino 5", "VID Parábola do semeador", "VID Admin escolhe"},
      "24. Aba recomendados: Jovens + Todos, destaque primeiro", body)

names, body = titles(ANA, f"?categoryId={hist['id']}")
check(set(names) == {"VID Davi e Golias", "VID Parábola do semeador"}, "25. Filtro por categoria", body)

names, body = titles(ANA, "?search=semeador")
check(names == ["VID Parábola do semeador"], "26. Busca pelo título", body)

names, body = titles(ANA, "?tab=all&limit=2&page=2")
check(body["total"] == 4 and body["totalPages"] == 2 and len(names) == 2, "27. Paginação", body)

names, body = titles(OTHER, "?tab=all")
check(names == ["VID Davi e Golias"] and body["items"][0]["id"] == OTHER_VIDEO,
      "28. Outra congregação só vê os vídeos dela", body)

status, body = request("GET", f"/videos/{v1['id']}", OTHER)
expect(status, 403, "29. Vídeo de outra congregação: 403", body)

names, body = titles(ADMIN, f"?tab=all&congregationId={CA}")
check(len(names) == 4 and body["canManage"] is True, "30. Admin escolhe a congregação", body)

status, body = request("GET", "/videos?tab=adultos", ANA)
expect(status, 400, "31. Aba inválida: 400", body)

# --- Edição ---------------------------------------------------------------
status, body = request("PATCH", f"/videos/{v1['id']}", ANA, {"title": "X"})
expect(status, 403, "32. Membro comum não edita", body)

status, body = request("PATCH", f"/videos/{v1['id']}", OTHER, {"title": "X"})
expect(status, 403, "33. Outra congregação não edita", body)

status, body = request("PATCH", f"/videos/{v1['id']}", AUX, {"categoryIds": []})
expect(status, 400, "34. Edição não deixa vídeo sem categoria", body)

status, body = request("PATCH", f"/videos/{v1['id']}", AUX, {
    "title": "VID Davi venceu Golias", "categoryIds": [hist["id"], hinos["id"]], "featured": True, "description": "",
})
check(status == 200 and body["title"] == "VID Davi venceu Golias" and len(body["categories"]) == 2
      and body["featured"] is True and body["description"] is None,
      "35. Auxiliar edita título, categorias, destaque e limpa a descrição", body)

# --- Ordem ----------------------------------------------------------------
status, body = request("POST", "/videos/reorder", MIN, {"ids": [v3["id"], OTHER_VIDEO]})
expect(status, 400, "36. Ordem com vídeo de outra congregação: 400", body)

status, body = request("POST", "/videos/reorder", ANA, {"ids": [v3["id"]]})
expect(status, 403, "37. Membro comum não organiza", body)

status, body = request("POST", "/videos/reorder", MIN, {"ids": [v2["id"], v1["id"], v4["id"], v3["id"]]})
expect(status, 201, "38. Ministério salva a ordem", body)

names, body = titles(ANA, "?tab=all")
check(names == ["VID Hino 5", "VID Davi venceu Golias", "VID Admin escolhe", "VID Parábola do semeador"],
      "39. Lista segue destaques e depois a ordem escolhida", body)

# --- Exclusões ------------------------------------------------------------
status, body = request("DELETE", f"/video-categories/{hinos['id']}", MIN)
check(status == 409 and "2 vídeos" in body["message"], "40. Categoria única de 2 vídeos não pode ser excluída", body)

status, body = request("DELETE", f"/videos/{v2['id']}", ANA)
expect(status, 403, "41. Membro comum não exclui vídeo", body)

status, body = request("DELETE", f"/videos/{v2['id']}", AUX)
expect(status, 200, "42. Auxiliar exclui vídeo", body)

status, body = request("PATCH", f"/videos/{v4['id']}", MIN, {"categoryIds": [hist["id"]]})
expect(status, 200, "43. Troca a categoria do último vídeo que só tinha Hinos", body)

status, body = request("DELETE", f"/video-categories/{hinos['id']}", MIN)
expect(status, 200, "44. Agora a categoria pode ser excluída", body)

status, body = request("GET", f"/videos/{v3['id']}", ANA)
check([c["name"] for c in body["categories"]] == ["Histórias bíblicas"], "45. A categoria saiu dos vídeos", body)

status, body = request("PATCH", f"/video-categories/{hist['id']}", AUX, {"name": "Bíblia para crianças"})
check(status == 200 and body["videoCount"] == 3, "46. Renomear mantém os vídeos", body)

count = mysql(f"SELECT COUNT(*) FROM audit_logs WHERE action LIKE 'VIDEO%%' AND user_id IN (SELECT id FROM users WHERE username LIKE 'vid\\_%%')".replace("%%", "%"))
check(int(count) >= 10, "47. Cadastros, edições e exclusões ficam na auditoria", count)

print(f"\n[PASS] {PASSED} verificações de vídeos concluídas")
