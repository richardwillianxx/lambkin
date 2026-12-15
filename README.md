# Lambkin

Rede social privada para congregações: publicações com fotos e vídeos, quizzes bíblicos com ranking, agenda de recitativos, perfis, responsáveis por menores, autorização de imagem e área administrativa com auditoria.

- `apps/api` — API NestJS 11 + Prisma 7 + MySQL 8.4 + AWS S3
- `apps/web` — React 19 + Vite 8 + Tailwind 4 + TanStack Query
- Contexto completo, decisões e regras de negócio: [CONTEXTO.md](./CONTEXTO.md)

## Rodando localmente

Pré-requisitos: Node 24, pnpm 11, Docker.

```bash
pnpm install
cp .env.example .env                 # preencha senhas e segredos
docker compose up -d db              # MySQL na porta 3308
pnpm --filter api prisma:generate
pnpm --filter api prisma:migrate:status
```

Banco novo: aplique a migration inicial com `pnpm --filter api prisma:migrate:deploy`. Banco que já tem as tabelas: **não** aplique de novo; veja a seção 9.8 do CONTEXTO.md.

Primeiro acesso: crie a primeira congregação e o primeiro administrador.

```bash
pnpm --filter api bootstrap:admin    # pergunta os dados no terminal
```

Suba a API e o app em terminais separados:

```bash
pnpm --filter api start:dev          # http://localhost:3000 (health: /health)
pnpm --filter web dev                # http://localhost:5173
```

## Fluxo de contas

1. O admin cadastra a **pessoa** (Administração → Pessoas) e depois cria a **conta** com usuário e senha inicial.
2. No primeiro login, a pessoa confirma a conta com um código enviado por e-mail (precisa de `SMTP_*`). Sem e-mail configurado, o admin pode usar **Confirmar manualmente** no cadastro da pessoa. Em desenvolvimento, o código aparece na tela.
3. Menores de 12 anos precisam de um responsável com conta. Menores de 14 usam sempre o Modo Jovem.

## Testes

```bash
pnpm --filter api test               # unitários
pnpm --filter api test:e2e           # health com banco real
pnpm --filter api lint
pnpm --filter web lint
pnpm --filter web build
bash scripts/test-all.sh             # integração (API rodando + banco de teste)
SKIP_S3=1 bash scripts/test-all.sh   # sem a suíte que usa o S3 de verdade
```

Os scripts de integração apagam e recriam dados de teste. Nunca rode contra o banco de produção.

## Produção (resumo)

- `pnpm --filter api build` e `pnpm --filter api start:prod` (entrada: `dist/src/main.js`).
- `pnpm --filter web build` gera `apps/web/dist` (site estático; configure fallback para `index.html`).
- O app e a API precisam estar no mesmo site (ex.: `app.dominio.com` e `api.dominio.com`) para o cookie de sessão funcionar. Use HTTPS, `NODE_ENV=production`, `WEB_ORIGIN` e `TRUST_PROXY=true` atrás de proxy.
- O bucket S3 precisa de CORS liberando `PUT` e `GET` para a origem do app.
