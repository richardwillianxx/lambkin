# PROJECT_CONTEXT — Lambkin

Levantamento realizado em **01/10/2026**, a partir dos arquivos presentes no workspace. Referência do Git: `490f843`, com alterações locais preexistentes no frontend e nas ilustrações. Este documento descreve esse estado local, não apenas o último commit.

A análise foi estática: código, configuração, schema, migration, scripts e documentação. Não houve consulta ao banco, execução de migrations, chamadas à API/S3, execução de testes ou nova revisão visual. Nenhum arquivo existente foi alterado para produzir este levantamento. Valores de `.env` e credenciais não foram lidos nem reproduzidos.

## 1. Estado geral

O Lambkin é uma aplicação voltada a comunidades/congregações, com pessoas, contas de acesso, responsáveis, publicações, mídia, quizzes, ranking, recitativos e autorizações de imagem.

Há duas aplicações no monorepo:

- **Backend:** API NestJS com serviços de negócio implementados, autenticação JWT, persistência Prisma/MySQL e armazenamento de mídia no AWS S3.
- **Frontend:** SPA React com telas e navegação implementadas, mas ainda baseada em mocks, dados fixos e estado local. Não consome a API nem mantém uma sessão autenticada real.

“Implementado no backend” significa que existe código para executar a operação; não representa certificação de funcionamento do ambiente atual. “Implementado no frontend” significa que a tela/fluxo existe; salvamentos e outras ações continuam simulados.

| Área                   | Backend atual                                                                   | Frontend atual                                                 |
| ---------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Autenticação           | Login, refresh, logout, sessão, verificação e recuperação de senha              | Telas e transições simuladas                                   |
| Pessoas e responsáveis | Cadastro, consulta, edição, vínculo/desvínculo                                  | Listagem, busca, formulários, detalhes e diálogos com mocks    |
| Contas de acesso       | Criação/edição pela pessoa; sem CRUD independente completo de usuários          | Listagem, detalhes, edição, inativação e redefinição simuladas |
| Publicações            | Cadastro, consulta, edição, remoção lógica e reações                            | Lista, busca, detalhe, edição e reação local                   |
| Mídia                  | Upload/acesso por URL assinada, confirmação, associação e remoção               | Placeholders e pré-visualização sem upload real                |
| Autorizações de imagem | Consentimento/consulta/revogação por pessoa                                     | CRUD visual por ID de autorização mock                         |
| Quizzes                | Estrutura, ciclo de estados, tentativas e correção no servidor                  | Editor e participação com perguntas de demonstração            |
| Ranking                | Melhor tentativa por usuário em um quiz, com filtro de congregação              | Ranking fixo, abas e conquista ilustrativa                     |
| Recitativos            | Cadastro, consulta, edição e remoção lógica com regras de acesso                | Agenda e formulários mock                                      |
| Auditoria              | Consulta paginada e método de gravação ainda sem chamadas nos fluxos de negócio | Lista mock com busca                                           |
| Perfil e feed          | Sem endpoints agregadores próprios para essas telas                             | Telas com dados fixos/mocks                                    |

## 2. Organização e stack

```text
lambkin/
├── apps/
│   ├── api/
│   │   ├── src/                  # Módulos NestJS
│   │   ├── prisma/               # Schema e migration SQL inicial
│   │   ├── generated/prisma/     # Cliente gerado, ignorado pelo Git
│   │   ├── test/                 # Teste e2e básico
│   │   └── prisma.config.ts
│   └── web/
│       ├── src/app/              # Router, layout e páginas gerais
│       ├── src/features/         # Funcionalidades e suas páginas
│       ├── src/components/       # Componentes UI e compartilhados
│       ├── src/mocks/            # Dados de demonstração
│       ├── src/assets/           # Ilustrações e assets locais
│       ├── src/dev/              # Mapa do frontend
│       └── FRONTEND-QA.md        # Relatório anterior da etapa visual
├── packages/                     # Diretório atualmente vazio
├── scripts/                      # Testes de integração shell
├── docker-compose.yml            # Somente MySQL
├── pnpm-workspace.yaml
└── pnpm-lock.yaml
```

O workspace inclui `apps/*` e `packages/*`. O `package.json` da raiz declara `pnpm@11.22.0`, sem scripts agregadores de build/dev/test. Não há pacote compartilhado de contratos, tipos ou componentes entre web e API.

Versões abaixo são as **faixas declaradas nos manifests**, não uma verificação das versões em execução:

| Camada                                             | Dependências/configuração principais                                                                       |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| API                                                | NestJS 11, TypeScript `^5.7.3`, Express pelo adapter Nest, ConfigModule, class-validator/class-transformer |
| Persistência                                       | Prisma/client/adapter MariaDB `^7.9.1`, datasource MySQL                                                   |
| Autenticação                                       | `@nestjs/jwt`, Argon2, cookie-parser, crypto do Node                                                       |
| Storage                                            | AWS SDK v3 para S3 e presigner                                                                             |
| Web                                                | React 19, TypeScript `~6.0.2`, Vite 8, React Router 7                                                      |
| UI                                                 | Tailwind 4, shadcn/Radix, Lucide, Motion, Sonner, fonte Geist                                              |
| Dependências web ainda sem uso encontrado em `src` | Redux Toolkit/react-redux, React Hook Form/resolvers, Zod                                                  |

O backend é uma única aplicação modular: controllers recebem requests, DTOs validam entradas e services acessam o Prisma diretamente. Não existe camada separada de repositórios nem arquitetura de microserviços.

```mermaid
flowchart LR
  Web[SPA React] --> Mocks[Mocks e estado local]
  Client[Cliente HTTP autenticado] --> API[Controllers NestJS]
  API --> Services[Services de negócio]
  Services --> Prisma[PrismaService]
  Prisma --> DB[(MySQL)]
  Services --> Storage[MediaStorageService]
  Storage --> S3[AWS S3]
  Web -. integração pendente .-> API
```

Fontes: [workspace](pnpm-workspace.yaml), [manifest API](apps/api/package.json), [manifest web](apps/web/package.json), [AppModule](apps/api/src/app.module.ts).

## 3. Frontend

### Estrutura e navegação

`src/main.tsx` monta React em `StrictMode`. `App.tsx` fornece `RouterProvider` e `Toaster`. O router usa `createBrowserRouter`, sem proteção por autenticação ou autorização. Não há store Redux, cliente HTTP, RTK Query, chamadas `fetch`/Axios ou persistência explícita em localStorage/sessionStorage em `apps/web/src`.

O `AppLayout` reúne sidebar desktop, cabeçalho mobile, navegação inferior mobile e `Outlet`. A área administrativa e seus links aparecem no layout sem avaliação de permissões reais. A página `/403` é uma tela disponível por rota; sua existência não protege as demais rotas.

Existem **49 declarações de `path`**, incluindo o redirecionamento inicial, a rota de desenvolvimento e o fallback `*`:

| Grupo                   | Rotas                                                                                                                                                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Entrada                 | `/` → `/feed`, `/login`, `/onboarding`                                                                                                                                                                            |
| Recuperação de acesso   | `/auth/forgot-password`, `/auth/verify-code`, `/auth/reset-password`, `/auth/password-success`                                                                                                                    |
| Feed/publicações        | `/feed`, `/posts`, `/posts/new`, `/posts/:postId`, `/posts/:postId/edit`                                                                                                                                          |
| Quizzes                 | `/quizzes`, `/quizzes/new`, `/quizzes/new/questions`, `/quizzes/:quizId`, `/quizzes/:quizId/edit`, `/quizzes/:quizId/questions`, `/quizzes/:quizId/play`, `/quizzes/:quizId/completed`, `/quizzes/:quizId/result` |
| Ranking                 | `/ranking`, `/achievement`                                                                                                                                                                                        |
| Recitativos             | `/recitatives`, `/recitatives/new`, `/recitatives/:recitativeId`, `/recitatives/:recitativeId/edit`                                                                                                               |
| Perfil                  | `/profile`, `/profile/edit`, `/profile/password`                                                                                                                                                                  |
| Administração           | `/admin`, `/admin/audit`                                                                                                                                                                                          |
| Pessoas                 | `/admin/people`, `/admin/people/new`, `/admin/people/:personId`, `/admin/people/:personId/edit`                                                                                                                   |
| Usuários                | `/admin/users`, `/admin/users/new`, `/admin/users/:userId`, `/admin/users/:userId/edit`                                                                                                                           |
| Autorizações            | `/admin/image-authorizations`, `/admin/image-authorizations/new`, `/admin/image-authorizations/:authorizationId`, `/admin/image-authorizations/:authorizationId/edit`                                             |
| Estados e demonstrações | `/loading`, `/403`, `/design-system`, `*` para 404                                                                                                                                                                |
| Desenvolvimento         | `/dev/frontend-map`, lazy e condicionado a `import.meta.env.DEV`                                                                                                                                                  |

As páginas de detalhe/edição buscam o ID nos mocks e exibem `NotFoundPage` quando não encontram o registro. Isso valida a navegação visual, não a existência do registro no banco.

### Funcionalidades e limites concretos

- **Auth:** submeter o login mostra feedback de demonstração e navega para `/onboarding`; “Entrar com WhatsApp” mostra um toast. Recuperação e redefinição usam links entre telas, sem validar um código ou trocar uma senha real. Logout é uma confirmação seguida de toast e retorno ao login.
- **Posts:** busca textual, filtro de mídia, reação local, navegação por publicação e diálogos de confirmação. Novo post adiciona itens de exemplo ao estado; não abre um fluxo real de upload. O visualizador apresenta um placeholder. O tipo `PostPreview` é voltado à UI e não corresponde diretamente à resposta da API. Não há comentários implementados.
- **Quizzes:** editor local de perguntas/alternativas, escolha da correta, adição/remoção e feedback de salvamento. A participação usa as mesmas três perguntas de `mockQuizResult`, independentemente do quiz mock escolhido. Respostas são preservadas ao voltar entre perguntas e o resultado passa por `location.state`; acessos diretos às telas de resultado usam fallback mock. Pontos na UI são calculados como acertos × 10.
- **Ranking:** pódio e posições fixos no próprio componente. As abas “Geral” e “Minha congregação” mudam a seleção visual, mas mantêm os mesmos dados. A conquista “Top 5” é estática.
- **Pessoas/usuários:** busca, detalhes, formulários e responsáveis. Alguns vínculos/remoções mudam somente o estado local; salvar, inativar ou redefinir acesso não modifica mocks ou banco.
- **Recitativos:** abas, detalhes, edição e cancelamento simulado. O formulário não persiste o agendamento.
- **Autorizações/auditoria:** listas filtradas sobre mocks; autorizações têm telas de criação/edição e auditoria tem busca textual local.
- **Perfil/feed:** identidade do usuário, métricas e atividades de exemplo; o feed liga a itens existentes nos mocks.
- **Formulários:** predominam inputs com `defaultValue`, estado local e botões que mostram toast. `FormField.required` apenas desenha o asterisco; não aplica validação ao input filho. A presença de RHF/Zod no manifest não significa que os formulários estejam integrados a essas bibliotecas.

Dados compartilhados ficam em `mocks/posts.ts`, `mocks/admin.ts` e `mocks/visual-flows.ts`, mas há também dados fixos dentro de páginas e do layout. Portanto, substituir somente `src/mocks` não concluirá a integração.

### UI, design system e ilustrações

Os componentes base ficam em `components/ui`; os compartilhados incluem `FormField`, `FormSection`, `PasswordInput`, `ConfirmDialog`, `LambkinState` e `EmptyState`. O tema está em `styles/theme.css`, importado por `index.css`, com paleta azul, superfícies claras, raios e sombras próprios. Existe declaração da variante CSS `dark`, mas não há tema escuro completo ou seletor de tema implementado.

`LambkinState` exige `variant` tipada e resolve imagens por imports estáticos. Mantém título, descrição, eyebrow, ações, modo compacto e classes adicionais. `EmptyState` recebe `title`, `description` e `action?`, encaminhando internamente `variant="empty"` e `compact`.

| Contexto                   | Asset em `src/assets/illustrations/`                                              |
| -------------------------- | --------------------------------------------------------------------------------- |
| Login, na ordem dos slides | `login/lambkin-welcome.png`, `login/lambkin-family.png`, `login/lambkin-love.png` |
| Onboarding                 | `states/lambkin-onboarding.png`, import direto na página                          |
| Carregamento               | `states/lambkin-loading.png`                                                      |
| Estado vazio               | `states/lambkin-empty.png`                                                        |
| 404 / acesso restrito      | `states/lambkin-not-found.png` / `states/lambkin-forbidden.png`                   |
| Senha alterada             | `states/lambkin-success.png`                                                      |
| Quiz concluído             | `states/lambkin-quiz-completed.png`                                               |
| Conquista                  | `states/lambkin-achievement.png`                                                  |

Os 11 PNGs estão presentes. As ilustrações usam `object-contain` e `alt=""`. O carousel renderiza PNGs, avança a cada seis segundos e tem controles manuais; permanece oculto abaixo de `lg`.

`/design-system` demonstra paleta, botões, campos, cards, publicação, skeletons e, ao final, **“Estado vazio”**, usando o `EmptyState` real com “Nenhuma publicação por aqui” e “Quando houver novidades, elas aparecerão neste espaço.” O mapa de desenvolvimento também demonstra `EmptyState`. O design system está disponível no router de produção; apenas o mapa é restrito a desenvolvimento.

Fontes: [router](apps/web/src/app/router/index.tsx), [App](apps/web/src/App.tsx), [layout](apps/web/src/app/layouts/app-layout.tsx), [features](apps/web/src/features), [mocks](apps/web/src/mocks), [design system](apps/web/src/app/pages/design-system-page.tsx), [LambkinState](apps/web/src/components/shared/lambkin-state.tsx).

## 4. Backend e superfície HTTP

`main.ts` instala cookie-parser, CORS com credenciais e `ValidationPipe` global com `whitelist`, `forbidNonWhitelisted` e `transform`. Porta padrão: `3000`; origem web padrão: `http://localhost:5173`. Não existe prefixo global `/api` nem versionamento de endpoints configurado.

O `ConfigModule` é global e procura `.env` e `../../.env`, conforme o diretório de execução. `PrismaModule` é global. Os módulos de domínio importam `AuthModule` para usar JWT. Exceções de negócio usam as exceptions HTTP do Nest.

São **50 handlers HTTP declarados** em nove controllers:

| Grupo        | Endpoints                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Raiz         | `GET /` — retorna `Hello World!`; não é health check de dependências                                                                                                                                                        |
| Auth         | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/verification/resend`, `/auth/verification/confirm`, `/auth/password/forgot`, `/auth/password/reset`; `GET /auth/me`                                             |
| Pessoas      | `GET/POST /people`; `GET/PATCH /people/:id`; `POST/PATCH /people/:id/account`; `POST /people/:id/guardians`; `DELETE /people/:id/guardians/:guardianId`                                                                     |
| Publicações  | `GET/POST /posts`; `GET/PATCH/DELETE /posts/:id`; `POST/DELETE /posts/:id/reaction`; `POST /posts/:id/media`; `DELETE /posts/:id/media/:mediaId`                                                                            |
| Mídia        | `POST /media/upload-url`; `POST /media/confirm`; `GET /media/:id/access`; `DELETE /media/:id`                                                                                                                               |
| Autorizações | `GET/POST/DELETE /image-authorizations/:personId`                                                                                                                                                                           |
| Quizzes      | `GET/POST /quizzes`; `GET/PATCH/DELETE /quizzes/:id`; `PUT /quizzes/:id/structure`; `PATCH /quizzes/:id/state`; `POST /quizzes/:id/attempts`; `GET /quizzes/:id/my-attempts`; `GET /quizzes/:id/ranking?congregationId=...` |
| Recitativos  | `GET/POST /recitatives`; `GET/PATCH/DELETE /recitatives/:id`                                                                                                                                                                |
| Auditoria    | `GET /admin/audit-logs`; `GET /admin/audit-logs/:id`                                                                                                                                                                        |

Todos os controllers de domínio usam `JwtAuthGuard`. Em auth, apenas logout e me exigem access token; refresh usa o cookie. As demais rotas de auth são públicas. Fora da auditoria, as listagens não têm paginação implementada.

Não foram encontrados controllers para congregações, usuários independentes, perfil, feed agregado, notificações, ranking global ou conquistas. Isso não elimina a lógica relacionada existente em outros módulos; delimita os contratos HTTP disponíveis hoje.

## 5. Prisma e banco de dados

### Configuração e histórico

- Banco definido como **MySQL**, com serviço Docker `mysql:8.4`, container `lambkin-db`, banco `lambkin_db`, porta host `3308` → container `3306` e volume `lambkin_mysql_data`.
- `prisma.config.ts` fornece `DATABASE_URL` ao CLI e aponta para `prisma/schema.prisma` e `prisma/migrations`.
- Gerador `prisma-client`, saída `apps/api/generated/prisma`, `moduleFormat = "cjs"`. Esse cliente é ignorado pelo Git e precisa ser gerado no setup/build do ambiente.
- `PrismaService` usa `PrismaMariaDb`, extrai conexão de `DATABASE_URL`, limita o pool a cinco conexões e conecta/desconecta nos hooks do Nest.
- Há **uma migration**, `0_init/migration.sql`, com as 18 tabelas, engine InnoDB e collation `utf8mb4_0900_as_ci`. Não há seed de aplicação ou bootstrap versionado do primeiro administrador.
- O banco efetivamente instalado e a aplicação dessa migration não foram verificados nesta análise.

### Modelos e relações

| Modelo                 | Finalidade e vínculos principais                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| `congregations`        | Congregação, endereço e status; referenciada por pessoas, posts, tentativas e recitativos                     |
| `people`               | Pessoa, papel, gênero, nascimento, contatos/endereço; pertence a uma congregação; pode existir sem conta      |
| `users`                | Conta única por pessoa; username, hash de senha, flag de admin, verificação e pessoa alternativa para contato |
| `person_guardians`     | Relação pessoa dependente ↔ responsável, com parentesco e status                                              |
| `image_authorizations` | Uma autorização por pessoa; autor do consentimento, versão dos termos e data de aceite                        |
| `posts`                | Autor usuário, congregação opcional, legenda e status                                                         |
| `media`                | Metadados do objeto S3, uploader, storage key única, MIME e tamanho                                           |
| `post_media`           | Associação ordenada entre publicação e mídia                                                                  |
| `post_reactions`       | Uma reação por combinação post/usuário                                                                        |
| `quizzes`              | Título, descrição, estado, máximo de tentativas e criador                                                     |
| `quiz_questions`       | Perguntas ordenadas, pontuação e vínculo ao quiz                                                              |
| `quiz_options`         | Alternativas ordenadas, texto e indicação de correta                                                          |
| `quiz_attempts`        | Tentativa do usuário, score, acertos, total e congregação registrada na submissão                             |
| `quiz_answers`         | Resposta por pergunta/tentativa, opção escolhida, acerto e pontos atribuídos                                  |
| `recitatives`          | Nome textual, conjunto, passagem bíblica, gênero, data, congregação e criador                                 |
| `user_sessions`        | Hash do refresh token, validade e status da sessão                                                            |
| `user_tokens`          | Código de verificação/recuperação com hash, validade, uso e tentativas                                        |
| `audit_logs`           | Ação, entidade, usuário opcional, metadata JSON, IP e data                                                    |

Enums: `people_role` (`MINISTRY`, `ASSISTANT`, `GUARDIAN`, `LAMB`), gênero (`MALE`, `FEMALE`), parentesco, reações (`HEART`, `CLAP`), estado do quiz (`DRAFT`, `ACTIVE`, `CLOSED`), conjuntos (`FIRST` a `FOURTH`) e tipos de token (`EMAIL_VERIFICATION`, `WHATSAPP_VERIFICATION`, `PASSWORD_RESET`).

Padrões importantes para manutenção:

- IDs inteiros unsigned/autoincrementais; nomes de modelos/campos em snake_case. DTOs HTTP geralmente recebem camelCase; respostas frequentemente expõem snake_case e relações Prisma. Não há serialização uniforme de todos os retornos.
- `status = 'A'/'I'` é distinto de `quiz_state`. A maioria das exclusões de domínio é lógica; desvincular responsável executa `delete` físico.
- A migration mantém `updated_at` com `ON UPDATE CURRENT_TIMESTAMP(3)`. O schema exibe `@default(now())`, sem `@updatedAt`; o comportamento depende do DDL do banco.
- A migration contém CHECKs de status, pessoas diferentes no vínculo, mínimo de tentativas e capítulo bíblico positivo. Comentários do schema alertam que CHECK constraints demandam atenção ao gerar migrations.
- Unicidades relevantes: nome preferido/e-mail/WhatsApp da pessoa; username e pessoa da conta; par dependente/responsável; pessoa da autorização; storage key; post/mídia; post/usuário da reação; tentativa/pergunta da resposta.
- Recitativo armazena `name`, não uma FK para a pessoa participante. Não existem tabelas de conquistas, ranking materializado, comentários, notificações ou agenda de abertura/fechamento de quizzes.

Fontes: [schema](apps/api/prisma/schema.prisma), [migration inicial](apps/api/prisma/migrations/0_init/migration.sql), [PrismaService](apps/api/src/prisma/prisma.service.ts), [Compose](docker-compose.yml).

## 6. Autenticação e autorização

### Sessões e senha

1. Login recebe `username` e `password`, busca conta/pessoa ativas e verifica o hash Argon2. Exige ao menos `email_verified_at` ou `whatsapp_verified_at`.
2. Cria uma sessão persistida e emite access JWT de **15 minutos**. Payload: `sub`, `personId`, `sessionId`, `username`, `isSystemAdmin`.
3. Refresh é aleatório, armazenado como hash SHA-256 no banco e enviado no cookie `lambkin_refresh_token`: HTTP-only, `sameSite=lax`, `path=/auth`, `secure` em produção, duração de **30 dias**.
4. Refresh troca o hash do token e renova a expiração da mesma sessão. O token anterior deixa de corresponder ao registro após a troca.
5. O guard valida JWT e consulta sessão/conta/pessoa no banco em cada request protegido. Logout inativa a sessão e limpa o cookie; o JWT correspondente passa a ser recusado.
6. Senhas novas são gravadas com Argon2id; DTOs de criação/reset exigem mínimo de seis caracteres.

Verificação e recuperação geram código numérico de seis dígitos, válido por dez minutos, armazenado como HMAC-SHA256 associado ao ID do token. Reemissão inativa os tokens anteriores daquele tipo. Cinco erros invalidam o token. Reset consome o código e inativa as sessões ativas da conta.

O contato pode vir de `verificationPerson` ou da própria pessoa. **Não existe serviço de envio por e-mail/WhatsApp:** fora de produção a resposta contém `developmentCode`; em produção o código deixa de ser retornado, mas também não é entregue por nenhum provider implementado. Não há login OAuth/WhatsApp no backend nem cadastro público de contas.

### Regras de permissão existentes

| Operação                                            | Regra implementada                                                                     |
| --------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Consultar pessoas                                   | Qualquer usuário autenticado; sem filtro por congregação na listagem/detalhe           |
| Criar/editar pessoa, conta e vínculo de responsável | System admin                                                                           |
| Publicação pessoal                                  | Usuário autenticado                                                                    |
| Publicar por congregação                            | System admin ou `MINISTRY`/`ASSISTANT` da mesma congregação ativa                      |
| Editar/remover post                                 | Autor ou system admin                                                                  |
| Criar quiz                                          | System admin, `MINISTRY` ou `ASSISTANT`                                                |
| Gerenciar quiz                                      | System admin ou criador ainda autorizado a criar quiz; restrições de estado aplicáveis |
| Participar de quiz                                  | Conta/pessoa ativas, congregação ativa, quiz ativo e tentativas disponíveis            |
| Criar recitativo                                    | System admin informando congregação ou `ASSISTANT` da própria congregação              |
| Consultar recitativos                               | System admin vê todos; demais usuários veem a própria congregação                      |
| Editar/remover recitativo                           | Criador ou system admin                                                                |
| Consentir/revogar imagem                            | Pessoa com 12 anos ou mais consente por si; abaixo de 12, responsável vinculado        |
| Consultar autorização de imagem                     | Própria pessoa, responsável vinculado de menor de 12 ou system admin                   |
| Consultar auditoria                                 | System admin, com checagem atualizada no banco                                         |

A flag de admin é independente do papel em `people.role`. As regras estão em métodos dos controllers/services; não há um guard geral de roles. Um administrador não pode consentir imagem de outra pessoa apenas por ser administrador.

Fontes: [auth](apps/api/src/auth), [people controller](apps/api/src/people-users/people.controller.ts), [posts service](apps/api/src/posts-media/posts.service.ts), [quizzes service](apps/api/src/quizzes-ranking/quizzes.service.ts), [autorizações](apps/api/src/posts-media/image-authorization.service.ts).

## 7. Quizzes e ranking em detalhe

- Quiz nasce como `DRAFT`, com `maxAttempts >= 1`. Não possui congregação dona ou janela de disponibilidade no schema.
- Metadados, estrutura e exclusão só podem ser alterados em rascunho. Exclusão inativa o quiz.
- `PUT /quizzes/:id/structure` substitui a estrutura: em transação, inativa perguntas/alternativas antigas e cria novas. Não mantém os IDs anteriores. Bloqueia alteração se já houver tentativas ativas.
- DTO exige ao menos uma pergunta e duas alternativas por pergunta. Serviços validam posições sem repetição e exatamente uma alternativa correta. Pontos por pergunta podem ser zero ou positivos.
- Transições permitidas: **DRAFT → ACTIVE → CLOSED**. Não há reabertura ou retorno a rascunho. Ativação revalida a estrutura armazenada.
- Admin lista todos os quizzes ativos no sentido de `status`. Outros usuários listam quizzes `ACTIVE`/`CLOSED` e os próprios. Detalhe de rascunho exige permissão de gerenciamento e inclui `is_correct`; detalhe de quiz ativo/fechado omite esse campo para todos.
- A submissão envia somente IDs de perguntas/opções. O servidor verifica que todas as perguntas foram respondidas uma vez, que pertencem ao quiz e que as opções pertencem às perguntas.
- Score e acertos são calculados no servidor. Uma transação conta tentativas e grava `quiz_attempts`/`quiz_answers`. A congregação fica registrada na tentativa, preservando o contexto daquela participação.
- `my-attempts` retorna os resumos do usuário. Não existe endpoint atual para o detalhamento por pergunta de uma tentativa, apesar de as respostas estarem persistidas.
- Ranking é **por quiz**. Ordena tentativas por score decrescente, acertos decrescentes, data crescente e ID crescente; mantém a primeira/melhor por usuário e atribui posições sequenciais. O filtro opcional de congregação usa a congregação registrada na tentativa.

Não há ranking acumulado entre quizzes, cálculo de conquistas persistidas ou agendamento automático de estados. O frontend “Ranking” e “Top 5” ainda não representam essas regras reais.

Fontes: [QuizStructureService](apps/api/src/quizzes-ranking/quiz-structure.service.ts), [QuizAttemptsService](apps/api/src/quizzes-ranking/quiz-attempts.service.ts), [DTOs](apps/api/src/quizzes-ranking/dto), [participação web](apps/web/src/features/quizzes/pages/quiz-play-page.tsx).

## 8. Publicações, mídia e autorização de imagem

### Publicações

O backend exige legenda não vazia na criação/edição, embora a coluna do banco seja nullable. Post pessoal não informa congregação; post institucional valida a congregação e o papel do autor. A listagem retorna publicações com status ativo, autor, reações ativas e vínculos de mídia ativos, em ordem de criação decrescente. Não há filtro de leitura por congregação, paginação ou busca no endpoint atual.

Cada usuário tem uma reação por post: `HEART` ou `CLAP`. Reagir novamente atualiza/reativa o registro; remover reação inativa. A UI atual demonstra apenas coração e contador local.

Mídias são associadas por ID e posição. O vínculo exige gerenciamento do post e propriedade da mídia, salvo administrador. Há checagem de posição ocupada no service. Desassociar inativa o vínculo; remover post não apaga automaticamente os arquivos S3.

### Fluxo S3

1. `POST /media/upload-url` valida metadados e gera chave `media/{userId}/{ano}/{mes}/{uuid}.{ext}` e URL PUT assinada por 300 segundos.
2. O cliente faz o upload diretamente no S3, usando o `Content-Type` indicado.
3. `POST /media/confirm` verifica prefixo da chave e usa `HeadObject` para conferir existência, tamanho e Content-Type; então grava `media`.
4. `POST /posts/:id/media` associa a mídia confirmada à publicação.
5. `GET /media/:id/access` emite URL GET por 300 segundos. Permite uploader, admin ou qualquer usuário autenticado quando a mídia está vinculada a um post ativo.
6. `DELETE /media/:id` permite uploader/admin, apaga o objeto S3 e inativa mídia/vínculos no banco.

Tipos aceitos: JPEG, PNG, WebP e MP4. Limites: **10 MiB para imagens** e **100 MiB para vídeos**. Não há processamento, thumbnail, transcodificação ou leitura do conteúdo binário para confirmar o tipo. A checagem usa metadados do objeto.

`MediaStorageService` requer `AWS_REGION` e `AWS_S3_BUCKET` já na construção. A API não possui fallback local de storage; o SDK resolve credenciais pela sua configuração padrão. O Compose não fornece S3/MinIO.

### Consentimento

`image_authorizations` guarda um registro por pessoa. Reautorizar atualiza versão dos termos, autor do consentimento e data; revogar muda status para `I`. Não há histórico separado de versões de consentimento.

As autorizações **não são consultadas pelos serviços de publicação ou mídia**. Também não existe associação das pessoas retratadas a uma mídia. O registro de consentimento está implementado, mas não impõe automaticamente bloqueio de publicação ou remoção de imagens.

Fontes: [PostsService](apps/api/src/posts-media/posts.service.ts), [MediaService](apps/api/src/posts-media/media.service.ts), [MediaStorageService](apps/api/src/posts-media/media-storage.service.ts), [ImageAuthorizationService](apps/api/src/posts-media/image-authorization.service.ts).

## 9. Pessoas, recitativos e auditoria

### Pessoas e contas

Pessoas são independentes das contas. Cadastro exige congregação ativa e evita duplicidade de nome preferido/e-mail/WhatsApp. Consulta de detalhe adiciona conta selecionada sem hash de senha e vínculos de responsáveis.

Criar conta requer pessoa ativa, username único e ausência de conta anterior. Para menores de 12 anos, exige responsável vinculado com conta/pessoa ativas; se a pessoa não possui contato próprio, usa o contato do responsável para verificação. A partir de 12 anos, exige e-mail ou WhatsApp próprios. A nova conta começa sem verificação.

O vínculo de responsável exige pessoas ativas e distintas e impede duplicação; não há validação de idade/papel do responsável nesse método. Edição de conta aceita apenas username e flag de administrador. Inativação de conta/pessoa, troca autenticada de senha atual e edição autônoma do perfil não têm endpoints próprios implementados.

### Recitativos

Persistem nome, conjunto, livro/capítulo/versículo, gênero, congregação, data, criador, texto “após” e quantidade opcional. Datas são recebidas em `YYYY-MM-DD` e validadas com conversão UTC e checagem de calendário. A listagem ordena por data decrescente e ID.

Criação tem regra específica de `ASSISTANT`/admin; edição e remoção verificam autor/admin. Cancelar pela API é remoção lógica. Não há estado de negócio separado para “Agendado”/“Realizado”, nem vínculo de participante/auxiliar selecionável como apresentado no formulário mock.

### Auditoria

`AuditService.log()` grava ação, entidade, usuário, metadata e IP. `findAll` permite filtros por ação, tipo/ID de entidade, usuário e intervalo de datas; paginação padrão de 20, máximo de 100 por página. `findOne` consulta o detalhe. A autorização de admin é lida do banco, não apenas do payload JWT.

O módulo é global e exporta o serviço, mas **não existem chamadas a `AuditService.log()` nos fluxos de auth, pessoas, posts, mídia, quizzes ou recitativos**. O teste de auditoria insere logs controlados via SQL; isso testa consulta/permissão/filtros, não comprova emissão automática de eventos de negócio.

Fontes: [PeopleService](apps/api/src/people-users/people.service.ts), [RecitativesService](apps/api/src/recitatives/recitatives.service.ts), [AuditService](apps/api/src/admin-audit/audit.service.ts), [teste de auditoria](scripts/test-admin-audit.sh).

## 10. Diferenças entre a UI e os contratos reais

| Fluxo                 | Diferença a resolver na integração                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Recuperar senha       | UI pede contato livre; API pede `username` e `channel`. Etapas da UI não transportam/verificam o código real                                                                                           |
| Cadastro de pessoa    | API exige `gender`; formulário atual não fornece esse campo. A função pertence à pessoa, embora a UI a apresente na área de conta                                                                      |
| Nova conta            | API exige senha inicial; formulário de usuário não possui campo de senha. IDs de usuário da UI precisam ser relacionados ao `personId` usado em `/people/:id/account`                                  |
| Editar/inativar conta | UI oferece função/status; DTO de conta aceita somente username e flag de admin, sem status                                                                                                             |
| Perfil                | UI permite editar contatos e trocar senha atual; API só possui consulta `/auth/me`, edição administrativa de pessoa e reset por código                                                                 |
| Quiz                  | UI tem datas de disponibilidade/encerramento, ausentes no banco. API exige `maxAttempts`; editor visual não o coleta. Estrutura real exige pontos e posições                                           |
| Resultado do quiz     | UI tem revisão por pergunta e pontuação local; API retorna resumo da tentativa e não expõe endpoint de detalhe das respostas                                                                           |
| Ranking/conquista     | Tela sugere ranking geral acumulado e Top 5; API calcula ranking de um quiz específico e não persiste conquistas                                                                                       |
| Publicações           | UI usa `content`, contador e mídia de exemplo; API usa `caption`, entidades/reações e IDs de mídia reais. Deve explicitar publicação pessoal versus pela congregação                                   |
| Autorizações          | UI navega por `authorizationId`; API recebe `personId`. UI permite escolher autor/data/observação; API recebe `termsVersion` e deriva autor/data da sessão/servidor. Não há endpoint de listagem geral |
| Recitativos           | UI seleciona pessoa/auxiliar e usa passagem em campo único; API recebe nome textual, campos bíblicos separados e deriva o criador da sessão                                                            |
| Listagens             | UI filtra mocks no navegador; maioria dos endpoints não oferece busca/paginação. Consultas globais e escopo por congregação variam por módulo                                                          |

Essas diferenças exigem decisão de produto e adaptação dos contratos/telas. Não basta substituir os toasts por requests sem revisar os dados enviados e as permissões.

## 11. Ambiente e execução

| Variável/configuração                                 | Uso                                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| `DATABASE_URL`                                        | Conexão do Prisma CLI e da API; deve corresponder ao host/porta reais do MySQL |
| `MYSQL_ROOT_PASSWORD`, `MYSQL_USER`, `MYSQL_PASSWORD` | Serviço MySQL do Compose; scripts de teste usam acesso root ao container       |
| `JWT_ACCESS_SECRET`                                   | Assinatura do access token; obrigatório no AuthModule                          |
| `AUTH_CODE_SECRET`                                    | HMAC dos códigos; obrigatório no AuthCodeService                               |
| `AWS_REGION`, `AWS_S3_BUCKET`                         | Configuração obrigatória do serviço de mídia                                   |
| Credenciais AWS                                       | Resolvidas pelo SDK; não há credenciais hardcoded no serviço                   |
| `WEB_ORIGIN`                                          | Origem CORS, padrão `http://localhost:5173`                                    |
| `PORT`                                                | Porta HTTP, padrão `3000`                                                      |
| `NODE_ENV`                                            | Cookie seguro e omissão de `developmentCode` em produção                       |

Não há `.env.example` versionado de aplicação nem validação centralizada de todo o ambiente. A configuração Vite não define proxy para a API nem variável de URL base usada pelo frontend.

Comandos disponíveis, a partir da raiz, **documentados sem execução neste levantamento**:

```bash
pnpm install
docker compose up -d db
pnpm --filter api exec prisma generate
pnpm --filter api start:dev
pnpm --filter web dev
pnpm --filter api build
pnpm --filter web build
pnpm --filter api test
pnpm --filter api test:e2e
pnpm --filter web lint
bash scripts/test-all.sh
```

Essa lista não constitui um setup completo para banco vazio: falta provisionar as tabelas conforme o histórico de migrations e criar a primeira congregação/conta administrativa. Antes de aplicar a migration inicial em um banco existente, é necessário conferir o histórico real; não foi verificado aqui.

Pontos operacionais observados:

- `pnpm --filter api lint` executa ESLint com `--fix`; não é um comando somente de leitura.
- `api start:prod` aponta para `node dist/main`, enquanto os artefatos locais preexistentes inspecionados contêm `dist/src/main.js` e não `dist/main.js`. Há uma divergência a validar/corrigir no fluxo de build/deploy; não foi produzido um build novo para confirmá-la.
- O Compose sobe apenas o banco. Não há Dockerfiles de aplicação, pipeline CI/CD ou configuração de deploy versionados encontrados.
- Os READMEs de API/web ainda são majoritariamente os templates Nest/Vite. `apps/api/.agents/skills` e `skills-lock.json` são material auxiliar de ferramentas Prisma, não módulos da aplicação nem configuração de banco PostgreSQL.

## 12. Testes e evidência disponível

| Artefato                              | Cobertura implementada no código de teste                                                 |
| ------------------------------------- | ----------------------------------------------------------------------------------------- |
| `apps/api/src/app.controller.spec.ts` | Teste unitário da resposta `Hello World!`                                                 |
| `apps/api/test/app.e2e-spec.ts`       | Teste da rota raiz, importando AppModule real; depende do ambiente da aplicação           |
| `scripts/test-auth.sh`                | Verificação, login, senha inválida, guard, refresh/rotação, logout e recuperação/reset    |
| `scripts/test-people-users.sh`        | Permissões, cadastros, duplicidades, contas e responsáveis                                |
| `scripts/test-posts-media.sh`         | Publicações, permissões por congregação, reações e autorizações de imagem                 |
| `scripts/test-media-s3.sh`            | Upload/download S3 real, confirmação, acesso, associação e remoção de mídia               |
| `scripts/test-quizzes-ranking.sh`     | Permissões, visibilidade, estrutura, transições, tentativas, pontuação, limites e ranking |
| `scripts/test-recitatives.sh`         | Cadastro, validações, escopo de congregação, edição e remoção                             |
| `scripts/test-admin-audit.sh`         | Acesso admin, filtros, datas, paginação e consulta de logs preparados por SQL             |
| `scripts/test-all.sh`                 | Executa as sete suítes shell em sequência, interrompendo no erro                          |

Os scripts shell usam API em `http://localhost:3000`, container `lambkin-db`, SQL direto e fixtures próprias. Fazem limpeza/inserção/alteração de dados e a suíte S3 manipula objetos reais. Não são testes isolados em memória e não devem ser interpretados como seed da aplicação. O teste de auth depende de `developmentCode` e, portanto, de ambiente que não seja produção.

Não há suíte automatizada de componentes/E2E do frontend versionada encontrada. `FRONTEND-QA.md` registra uma validação anterior com build, navegação e Chrome/Playwright, além de dois erros globais de lint em `button.tsx` e `badge.tsx` por `react-refresh/only-export-components` e aviso de bundle acima de 500 kB. Esses são **registros anteriores, não resultados reexecutados em 01/10/2026**.

Nesta análise não foram executados builds ou testes, para manter a atividade restrita à leitura e à criação deste documento. Não há afirmação de que o backend esteja acessível, as migrations estejam aplicadas, o S3 esteja configurado ou as suítes estejam passando no ambiente atual.

## 13. Pendências e pontos de atenção

### Pendências confirmadas pela implementação

1. **Integrar web e API:** cliente HTTP, sessão, renovação de token, logout real, proteção de rotas/ações e tratamento de erros/carregamento/dados vazios.
2. **Alinhar os contratos da seção 10:** IDs, formatos de datas, enums, campos obrigatórios, respostas snake_case/camelCase e semântica dos fluxos.
3. **Entregar códigos de auth:** implementar provider de e-mail/WhatsApp; hoje a produção gera códigos sem canal de entrega implementado.
4. **Conectar auditoria:** registrar eventos nos serviços de negócio e definir quais metadados/IP devem ser gravados.
5. **Completar operações exigidas pelas telas:** perfil próprio, troca autenticada de senha, inativação/reativação de contas, consultas administrativas e congregações, se esses fluxos forem mantidos no produto.
6. **Integrar o fluxo de mídia completo:** seleção de arquivo, upload S3, confirmação, associação, URL de leitura e renovação; definir tratamento de consentimento para pessoas retratadas.
7. **Definir ranking/conquistas e revisão de respostas:** decidir se a UI será adaptada ao ranking por quiz ou se haverá agregação global; expor o detalhe de tentativa se a revisão real for necessária.
8. **Provisionamento reproduzível:** documentação própria, exemplo de variáveis, geração do Prisma Client, estratégia de migrations e criação inicial de administrador/congregação.
9. **Validar execução de produção:** resolver divergência de entrypoint, preparar deploy e configurar o acesso web/API/S3.
10. **Consolidar qualidade:** testes unitários de domínio, integração em ambiente isolado, testes automatizados web e CI; revisar os problemas de lint/bundle já documentados.

### Revisões técnicas recomendadas, ainda sem reprodução dinâmica

Os itens abaixo são inferências a partir de padrões do código, não falhas demonstradas por testes nesta análise:

- **Concorrência em tentativas:** a contagem e criação ocorrem em transação, mas sem lock explícito ou nível de isolamento declarado que serialize submissões por usuário/quiz. Verificar se requests simultâneos podem ultrapassar `max_attempts`.
- **Atualização de privilégios:** vários serviços confiam em `isSystemAdmin` do JWT; o guard consulta a conta, mas mantém o payload original. Revisar efeito de retirar a flag de admin enquanto o JWT ainda está válido. Auditoria já revalida a flag no banco.
- **Códigos e sessões:** revisar concorrência no consumo/reenvio/refresh, política de revalidação para contas inativas e limitação de requests. Há limite de cinco erros por código, mas não foi encontrado rate limiting de login/reenvio/reset.
- **Vínculos de responsáveis:** criação de conta de menor e verificações de consentimento consultam vínculos sem filtrar `status='A'`. O fluxo atual de desvínculo apaga o registro, mas dados inativos inseridos por outros meios merecem avaliação.
- **Leitura de dados pessoais:** `GET /people` e detalhe estão disponíveis a qualquer usuário autenticado e retornam dados pessoais sem escopo por congregação. Confirmar se esse é o comportamento desejado antes da integração administrativa.
- **Consistência S3/banco:** remoção do objeto precede a transação de inativação. Upload sem confirmação e falhas intermediárias podem exigir reconciliação; não há job de limpeza implementado.
- **Validação de entrada:** alguns DTOs não refletem limites de comprimento/nulabilidade/intervalos do schema. Revisar respostas a violações de unicidade e concorrência, pois muitas verificações são consultas anteriores à gravação.
- **Escala:** listas sem paginação e ranking carregando tentativas em memória devem ser avaliados conforme o volume esperado.

Esses pontos não foram corrigidos neste trabalho. O contexto deve ser atualizado quando a integração começar, mantendo explícita a distinção entre comportamento persistido na API, demonstrações do frontend e decisões ainda pendentes.
