# CONTEXTO.md — Handoff do projeto Lambkin

> **Objetivo deste documento:** permitir que outro desenvolvedor assuma o Lambkin sem depender do histórico de conversas anterior.
>
> **Baseline técnico verificável:** levantamento estático realizado em **01/10/2026**, sobre a referência Git **`490f843`**, incluindo alterações locais preexistentes no frontend e nas ilustrações. Esse levantamento inspecionou código, configuração, schema, migration, scripts e documentação, mas **não executou novamente banco, migrations, API, S3 ou testes** naquele momento.
>
> **Decisões posteriores ao baseline:** após esse levantamento foram definidas a arquitetura de Light/Dark Mode e o Modo Jovem/Child. A troca da identidade para verde chegou a ser decidida, mas foi **revertida em 10/12/2026**: o Lambkin mantém a identidade **azul** original (ver seção 0 e 7.22).
>
> **Atualização de 10/12/2026:** aparência (Light/Dark, Modo Jovem) implementada e frontend integrado à API. O estado atual está na **seção 0**.
>
> **Atualização de 11/12/2026:** revisão de segurança, lógica e SOLID (branch `fix/code-review`). Ver **seção 0.1**.
>
> **Atualização de 11/12/2026 (tarde):** comentários, notificações e moderação (branch `feature/comments-notifications`). Ver **seção 0.2** e o roadmap combinado.
>
> **Atualização de 15/12/2026:** códigos só por e-mail (WhatsApp fora desta versão), **Vídeos** (seção 0.10) e **designs de ficha** cadastráveis (seção 0.11).
>
> **Antes de qualquer alteração:** executar `git status`, `git branch --show-current`, `git log --oneline --decorate -10` e `git diff --stat` para confirmar o estado real do repositório. O baseline registrava alterações locais no frontend e nas ilustrações.

---

## 0.12 Ajustes de telas (17/12/2026)

- **Perfil** estilo Instagram (topo com números, abas Publicações/Curtidas em grade e Meus dados). Publicações não tem mais "Todas/Minhas".
- **Início:** faixa de destaques (quiz aberto, próximo evento, enquete para votar, vídeo em destaque), data de hoje, aviso "Novas publicações" (confere a cada minuto) e animação leve. Feed ordenado por id (combina com o cursor do "Carregar mais").
- **Enquete com link público:** quem gerencia gera um link (`/enquete/:token`, abre com ou sem login). Quem não tem conta escreve o nome e vota; um voto por nome (sem diferenciar acento/maiúsculas). Os votos de fora somam no resultado e aparecem para quem gerencia como "Nome (fora)". Desligar o link invalida o antigo; religar gera outro. Migration `20261217140000_poll_guest_votes` (`polls.public_token`, `poll_guest_voters`, `poll_guest_votes`). Rotas: `POST|DELETE /polls/:id/public-link`, `GET /public/polls/:token`, `POST /public/polls/:token/vote` (limite por IP). Testes: `scripts/test-poll-link.sh` (28).
- **Quiz:** antes de começar aparece um aviso ("Antes de começar") com confirmação. Durante o quiz, trocar de aba, minimizar, atualizar a página, sair por um link (o app pergunta antes) ou "Sair do quiz" **cancela** a tentativa: ela conta no limite e não entra no ranking. Tabela `quiz_cancellations` (migration `20261217120000_quiz_cancellations`), rota `POST /quizzes/:id/attempts/cancel` (`reason`: `LEFT_PAGE`, `TAB_HIDDEN`, `GAVE_UP`). `myAttemptsCount` = respondidas + canceladas; `myCancelledCount` à parte. Testes: `scripts/test-quiz-cancel.sh` (14).

---

## 0.10 Vídeos recomendados (15/12/2026)

- Banco (migration `20261215120000_videos`): `video_categories` (nome único por congregação), `videos` (ID do YouTube, título, descrição, canal, público `CHILDREN`/`YOUTH`/`ALL`, destaque, ordem) e `video_category_links` (um vídeo tem uma ou mais categorias).
- Regras: cada congregação tem os seus vídeos e categorias (o Admin escolhe a congregação). **Ministério, Auxiliar ou Admin** cadastram, editam, organizam e excluem; todos da congregação assistem. O mesmo vídeo não entra duas vezes na congregação. Uma categoria não pode ser excluída se algum vídeo ficaria sem categoria.
- YouTube: o link é lido por `videos/youtube.ts` (watch, youtu.be, shorts, embed, live, nocookie; com testes). Título e canal vêm do oEmbed público do YouTube (sem chave de API); `VIDEO_OEMBED=off` desliga (sem internet, quem cadastra escreve o título). Vídeo privado/removido ou que o dono não deixa tocar fora do YouTube é recusado.
- API: `GET /videos?tab=children|recommended|all&categoryId&search&page&limit`, `GET /videos/lookup?url=` (prévia do link), `GET|POST /videos`, `PATCH|DELETE /videos/:id`, `POST /videos/reorder`, `GET|POST /video-categories`, `PATCH|DELETE /video-categories/:id`. Tudo na auditoria (`VIDEO_*`).
- Abas: **Para crianças** = Crianças + Todos; **Recomendados** = Jovens + Todos. Destaques sempre primeiro, depois a ordem escolhida.
- Web: menu "Vídeos" (`features/videos`): abas, filtro por categoria, busca, paginação; o vídeo toca dentro do app em `youtube-nocookie.com` com `rel=0`; no Modo Jovem abre direto em "Para crianças". Cadastro colando o link (busca título e capa), público, categorias (cria na hora), destaque; tela "Organizar" com setas; diálogo de categorias.
- Testes: `scripts/test-videos.sh` (47).

---

## 0.11 Designs da ficha de recitativo (15/12/2026)

- Banco (migration `20261215140000_sheet_designs`): `sheet_designs` com `kind` `CONFIGURABLE` ou `BACKGROUND`, `config` (JSON validado pela API) e a imagem de fundo (`MEDIUMBLOB`, até 2 MB, PNG/JPG/WebP conferidos pela assinatura do arquivo). `congregation_id` nulo = vale para todas as congregações (só o Admin cria).
- Quem cuida: **Auxiliar** da congregação ou **Admin**. Todos da congregação veem e usam na impressão.
- **Montado** (opção A): cabeçalho, alinhamento, fonte (simples, com serifa, arredondada, escrita à mão), cores (texto, rótulos, linhas, fundo), borda e enfeite (cordeirinho, borboleta, abelha, florzinha, variar ou nenhum) com lado.
- **Imagem de fundo** (opção B): o navegador reduz a imagem (até 2000 px, JPG) e envia; cada campo (nome, livro, capítulo, versos, após, dia, mês, ano, auxiliar) tem posição em % da ficha, largura, tamanho de letra, alinhamento e "mostrar". No editor os campos são arrastados na prévia (ou movidos com as setas).
- A configuração é validada em `sheet-designs/design-config.ts` (com testes); o web espelha em `features/recitatives/print/design-config.ts`. Prévia no tamanho real (210 × 99 mm) reduzida para caber na tela.
- API: `GET|POST /sheet-designs`, `GET|PATCH|DELETE /sheet-designs/:id`, `PUT /sheet-designs/:id/background` (multipart, campo `image`), `GET /sheet-designs/:id/background`. Na auditoria (`SHEET_DESIGN_*`).
- Web: "Designs de ficha" na tela de Recitativos (Auxiliar/Admin); impressão lista a Clássica + os designs cadastrados.
- **Ficha igual ao papel (17/12/2026):** toda ficha tem 105 × 59,4 mm (A4 em 2 colunas × 5 linhas, `print/card-size.ts`). A Clássica reproduz o papel da CCB: cabeçalho centralizado em negrito, Arial, rótulos em maiúsculas e linhas pretas (NOME, LIVRO, CAPÍTULO/VERSOS/AO, APÓS, RECITATIVO PARA O DIA __/__/____, AUXILIAR), sem enfeite. Estrutura comum em `print/card-body.tsx` (grade de 7 faixas iguais). Impressão: "10 por folha (igual ao papel)" ou "2 por folha (ampliadas)", com linhas finas de recorte. Designs montados partem dessa ficha e ganham `photoPosition` (ao lado do cabeçalho de um ou dos dois lados, coluna à esquerda/direita, marca d'água) e `photoShape`; a foto usa a mesma imagem do design (`PUT /sheet-designs/:id/background`, agora aceito nos dois tipos). As posições padrão do design com imagem de fundo foram medidas na Clássica. Configuração salva antiga é completada com os padrões ao ler (`readStoredConfig`).
- Testes: `scripts/test-sheet-designs.sh` (29).

---

## 0.9 Administração e conta (12/12/2026)

### Encerrar sessões

- Banco (migration `20261212040000_session_devices`): `user_sessions.user_agent`, `ip_address`, `last_used_at` (gravados no login e a cada renovação).
- `GET /me/sessions` (aparelho e navegador legíveis, IP, último uso, `current`), `DELETE /me/sessions/:id`, `POST /me/sessions/revoke-others`. Vale na hora (o guard confere a sessão no banco). Fica na auditoria.
- Web: card "Onde você está conectado" no perfil, com "Sair" por aparelho e "Sair dos outros". Testes: `scripts/test-sessions.sh` (13).

### Paginação

- `GET /people` e `GET /users` aceitam `page` e `limit` (máx. 100): com `page`, a resposta vem como a da auditoria (`{ page, limit, total, totalPages, items }`); sem `page`, continua a lista inteira (seletores e buscas usam assim).
- Web: Pessoas e Contas com "página X de Y" (`components/shared/pagination-bar.tsx`), voltando à página 1 ao mudar filtro. Testes: `scripts/test-pagination.sh` (10).

### Convite por link

- Banco (migration `20261212060000_invites`): `invites` (só o **hash** do token; congregação, função, validade até 30 dias, até 200 usos, observação) e `invite_requests` (cadastro enviado, com a senha já em hash argon2id, aguardando decisão).
- Fluxo: admin gera o link (o token aparece uma única vez) → a pessoa abre `/convite/:token` sem login e preenche o próprio cadastro (12 anos ou mais; crianças continuam sendo cadastradas pelo admin com responsável) → admin aprova (cria pessoa + conta na congregação/função do convite) ou recusa (a senha do pedido é apagada). No primeiro login, a pessoa confirma o e-mail com o código, como qualquer conta.
- Usuário, e-mail, WhatsApp e apelido não podem repetir (nem entre pedidos pendentes). Cada uso do link é contado de forma atômica. Rotas públicas com limite por IP.
- API: `GET /invites/:token`, `POST /invites/:token/accept` (públicas); `GET|POST /admin/invites`, `DELETE /admin/invites/:id`, `GET /admin/invite-requests?status=`, `GET /admin/invite-requests/pending-count`, `POST /admin/invite-requests/:id/approve|reject`. Admins recebem `INVITE_REQUEST` no sininho.
- Web: "Convites" na administração (com contador), abas Aguardando/Aprovados/Recusados/Links; página pública do convite. Testes: `scripts/test-invites.sh` (32).

### Exportar planilhas

- Dependência nova na API: `exceljs`. Planilhas `.xlsx` (cabeçalho fixo, filtro, colunas em português): `GET /admin/exports/people.xlsx?congregationId=&status=`, `ranking.xlsx?congregationId=`, `recitatives.xlsx?congregationId=&from=&to=`. Só admin; cada exportação vai para a auditoria (`EXPORT_SPREADSHEET`). Valores entram como texto/número (um nome começando com "=" não vira fórmula).
- CORS expõe `Content-Disposition` (nome do arquivo). Web: botão "Exportar planilha" em Pessoas (com os filtros da tela), Ranking e Recitativos (admin). Testes: `scripts/test-exports.sh` (12).
- Presença ainda não existe; quando existir, ganha planilha também.

---

## 0.8 Ficha de recitativo (12/12/2026)

- Banco (migration `20261212020000_recitative_verses`): `recitatives.verse_start` e `verse_end` (preenchidos a partir do `bible_verse` existente). `bible_verse` continua como texto pronto ("1-4").
- API aceita `verseStart`/`verseEnd` (novo) ou `bibleVerse` (antigo); devolve as três colunas coerentes (`recitatives/verses.ts`, com testes). DTO ganhou limites de tamanho.
- Decisões do dono: **Auxiliar = quem cadastrou**; gênero, conjunto e quantidade de recitantes continuam no sistema (não saem na ficha).
- Web: formulário com "Do verso / Ao verso" e "Após"; detalhe mostra "Após" e "Auxiliar"; botão **Imprimir ficha** (uma) e **Imprimir fichas** na lista (escolhe a data).
- Impressão (`/recitatives/print?ids=` ou por data): modelo "Clássica" igual ao papel da Congregação Cristã no Brasil, enfeite (cordeirinho, borboleta, abelha ou variando), 3 fichas por A4 com linha de corte ou 1 por folha. "Salvar como PDF" na janela de impressão.
- **Novos designs**: agora são cadastrados pela tela (seção 0.11). A Clássica continua no código (`print/classic-sheet.tsx`).
- Testes: `scripts/test-recitative-sheet.sh` (11).

---

## 0.7 Minhas curtidas (12/12/2026)

- Sem tabela nova: usa `post_reactions`. `GET /posts/reacted?type=HEART|CLAP&before=` lista as publicações em que a pessoa reagiu, da reação mais recente para a mais antiga (cursor = `reactionId`).
- Web: no perfil, abas "Minhas publicações" e "Minhas curtidas", com filtro Todas/Amei/Aplausos. Tirar a reação tira o post da lista. Testes: `scripts/test-liked.sh` (10).

---

## 0.6 Enquetes (12/12/2026)

- Banco (migration `20261212000000_polls`): `polls`, `poll_options` (2 a 10, na ordem) e `poll_votes` (um voto por pessoa em cada opção).
- Aba própria "Enquetes" (fora do feed). Ministério, Auxiliar ou Admin criam; a congregação recebe `POLL_CREATED` no sininho. Só quem é da congregação vota; o Admin de fora acompanha.
- Escolha única ou múltipla; dá para mudar ou tirar o voto enquanto está aberta. Encerra manualmente ou sozinha na data (até 90 dias).
- Resultado: "depois de votar" (padrão), "sempre" ou "só quando encerrar". Quem gerencia sempre vê. **Votos anônimos**: a API nunca devolve quem votou.
- API: `GET /polls?status=open|closed`, `GET /polls/:id`, `POST /polls`, `POST|DELETE /polls/:id/vote`, `POST /polls/:id/close`, `DELETE /polls/:id`. Testes: `scripts/test-polls.sh` (40).

---

## 0.5 Agenda da congregação (11/12/2026)

- Banco (migration `20261211220000_events`): `events` (título, tipo, local, descrição, início, duração, repetição `NONE`/`WEEKLY`/`BIWEEKLY`/`MONTHLY`, data final opcional) e `event_reminders` (lembretes já enviados, um por ocorrência e tipo, índice único).
- Quem gerencia: Ministério e Auxiliar da congregação (qualquer um deles) ou Admin (`Permissions.canManageEvents`). Quem vê: só a própria congregação; o Admin escolhe qual. Aba geral fica para depois.
- As datas repetidas são calculadas na hora (`events/occurrences.ts`, com testes): seguem o horário "de parede" de `APP_TIMEZONE`; mensal pula meses sem o dia (ex.: 31).
- API: `GET /events?from=&to=` (até 100 dias, ocorrências já expandidas), `GET /events/:id` (com as próximas 5 datas), `POST`, `PATCH`, `DELETE /events/:id`.
- Lembretes no sininho: `EVENT_REMINDER_DAY` (até 24 h antes) e `EVENT_REMINDER_HOUR` (1 h antes), conferidos a cada 5 min. `EVENT_REMINDERS=off` desliga; `POST /admin/events/send-reminders` força a conferência.
- Decisões do dono: **sem** "vou participar", sem WhatsApp e sem "adicionar ao calendário".
- Web: item "Agenda" no menu; mês com navegação, eventos agrupados por dia, detalhe com próximas datas, formulário com repetição; card "Próximo na agenda" no Início. Testes: `scripts/test-events.sh` (41) + unitários de ocorrências.
- **Calendário e foto (17/12/2026):** a lista virou um calendário do mês (domingo primeiro, hoje destacado, eventos coloridos por tipo, até 3 por dia + "+N mais"; no celular, bolinhas). Clicar num evento abre uma janela com foto, horário, local, repetição e descrição; clicar num dia mostra a lista do dia ao lado (ou abaixo) e "Novo evento" já vem com essa data (`/agenda/new?date=AAAA-MM-DD`). Foto opcional por evento: tabela `event_covers` (MEDIUMBLOB, até 2 MB, PNG/JPG/WebP pelos bytes), rotas `PUT|DELETE|GET /events/:id/cover`, `coverVersion` no evento; o navegador reduz a foto antes de enviar (`lib/images/prepare-image.ts`, também usado no fundo das fichas). Validação de imagem comum em `apps/api/src/common/image-upload.ts`. Teste: `scripts/test-event-cover.sh` (19).
- **Lembretes do meu jeito (17/12/2026):** cada pessoa escolhe em "Meus lembretes" (na Agenda e nas Notificações) quando quer o aviso no sininho — 1 semana, 1 dia e/ou 1 hora antes — e de quais tipos de evento. Sem escolha = padrão antigo (1 dia e 1 hora, todos os tipos). Tabela `event_reminder_preferences` (migração `20261217180000_event_reminder_preferences`, também adiciona `WEEK` em `event_reminders.kind`); rotas `GET|PUT /me/event-reminders`; regras puras em `apps/api/src/events/reminder-rules.ts` (vale só o aviso mais próximo: evento marcado em cima da hora não dispara os anteriores). Nova notificação `EVENT_REMINDER_WEEK`. Teste: `scripts/test-event-reminder-prefs.sh` (22).

---

## 0.4 Aniversariantes (11/12/2026)

- Sem tabela nova: usa `people.birth_date`. Mostra **só dia e mês** (sem ano nem idade).
- `GET /birthdays?month=` → aniversariantes do mês na sua congregação (admin pode passar `congregationId`).
- Aviso `BIRTHDAY` no sininho no dia, para a congregação da pessoa (ela mesma não recebe). Roda ao subir a API e a cada hora; não repete (janela de 48 h) mesmo com reinícios ou várias instâncias. 29/02 é lembrado em 28/02 nos anos não bissextos. `POST /admin/birthdays/notify-today` força a conferência.
- Fuso: `APP_TIMEZONE` (padrão `America/Sao_Paulo`). `BIRTHDAY_NOTIFICATIONS=off` desliga os avisos automáticos.
- Web: card "Aniversariantes · mês" na coluna do Início (hoje em destaque, depois os próximos); no celular, faixa "Hoje é aniversário de..." só no dia. Testes: `scripts/test-birthdays.sh` (25).

---

## 0.3 Avisos fixados (11/12/2026)

- Banco (migration `20261211200000_pinned_posts`): `posts.pinned_until`, `pinned_at`, `pinned_by_user_id`.
- Só publicações feitas **em nome da congregação** podem ser fixadas, por Ministério/Auxiliar dela ou Admin (`Permissions.canPinPost`). Prazo: até 30 dias; sai do topo sozinho no fim do dia escolhido.
- `GET /posts/pinned` (máx. 3, da própria congregação; admin vê todas), `POST /posts/:id/pin {until}`, `DELETE /posts/:id/pin`. O feed geral não repete os avisos fixados de quem está vendo.
- Ao fixar pela primeira vez, a congregação recebe `PINNED_NOTICE` no sininho (mudar a data não avisa de novo). Fixar/desafixar vai para a auditoria.
- Web: menu "..." → Fixar no topo / Alterar aviso / Desafixar; avisos aparecem no topo do Início com a faixa "Aviso fixado · até dd/mm". Testes: `scripts/test-pinned.sh` (34).

---

## 0.2 Comentários, notificações e moderação (11/12/2026)

Verificação: `test-all.sh` com `SKIP_S3=1` → **452 verificações** (nova suíte `test-social.sh`, 54); teste no navegador cobrindo comentar, denunciar, sininho, fila do admin e ocultar.

### Banco (migration `20261211180000_comments_notifications_reports`)

- `post_comments`: comentário (até 1000 caracteres). `status I` = apagado; `moderated_at` preenchido = ocultado pela moderação.
- `posts.moderated_at`: publicação ocultada pela moderação.
- `notifications`: sininho. `type`, quem causou (`actor_user_id`), item (`entity_type`/`entity_id`), `preview` e `read_at`.
- `content_reports`: denúncia de `POST` ou `COMMENT`, motivo, detalhes, `PENDING`/`HIDDEN`/`KEPT`, quem decidiu. Uma denúncia por pessoa por item.

### API

| Rota | Quem | O que faz |
| --- | --- | --- |
| `GET/POST /posts/:id/comments` | todos | lista (ordem de criação, cursor `after`) e cria (máx. 10 por minuto por pessoa) |
| `DELETE /posts/:id/comments/:commentId` | autor ou admin | apaga |
| `GET /notifications`, `GET /notifications/unread-count` | todos | sininho (cursor `before`) |
| `POST /notifications/:id/read`, `POST /notifications/read-all` | todos | marcar como lida |
| `POST /reports` | todos | denunciar (10 por minuto por IP; não denuncia o próprio conteúdo) |
| `GET /admin/reports?status=`, `GET /admin/reports/pending-count`, `POST /admin/reports/resolve` | admin | fila agrupada por conteúdo; `HIDE` oculta e avisa o autor, `KEEP` arquiva |

Quando o sininho avisa: comentário no seu post, primeira reação de cada pessoa no seu post, quiz publicado (todos), conteúdo seu ocultado, denúncia nova (admins). Ninguém é avisado da própria ação. Falha ao notificar nunca derruba a ação principal.

Para criar um aviso novo: `InAppNotificationsService` (global) com `notify`, `notifyOnce` ou `notifyMany`; tipo novo em `notifications/in-app-notification.types.ts` e o texto em `web/src/features/notifications/notification-text.ts`.

### Web

- Comentários na página da publicação; no feed, botão com o total que abre direto nos comentários.
- Menu "..." do post: Editar/Excluir (autor ou admin) e Denunciar (quem não é o autor). Comentário: Apagar e Denunciar.
- Sininho: item "Notificações" com contador na barra lateral; no celular, sino no cabeçalho. Contador atualiza a cada minuto e ao voltar para a aba.
- Admin: "Moderação" com contador de pendências; abas Aguardando, Ocultados e Mantidos.

### Testes

Os scripts de teste antigos agora também limpam `notifications`, `content_reports` e `post_comments` dos usuários de teste (um quiz publicado notifica todos os usuários).

### Roadmap combinado com o dono do projeto

1. ~~Comentários, notificações e moderação~~ (feito)
2. ~~Avisos fixados e aniversariantes~~ (feito)
3. ~~Agenda da congregação~~ (feito): Ministério e Auxiliar criam; evento único ou repetido; só a própria congregação vê (aba geral no futuro); lembrete no sininho 1 dia e 1 hora antes. **Sem** "vou participar", sem WhatsApp e sem "adicionar ao calendário".
4. ~~Enquetes numa aba própria~~ (feito)
5. ~~"Minhas curtidas" no perfil~~ (feito)
6. ~~Ficha de recitativo~~ (feito): versos "do ... ao ..." em dois campos; Auxiliar = quem cadastrou; "Após" aparece no detalhe; ficha para imprimir no modelo da Congregação Cristã no Brasil, com estrutura para cadastrar outros designs de ficha depois. Gênero, conjunto e quantidade de recitantes continuam no sistema.
7. ~~Paginação na administração, convite por link (com aprovação), exportar planilha, encerrar sessões~~ (feito)
8. ~~Código por WhatsApp~~: **fora desta versão** (15/12/2026). Códigos só por e-mail; WhatsApp fica só como contato.
9. Seção **Vídeos** (YouTube) e **designs de ficha** cadastráveis: ver seções 0.10 e 0.11.
10. Depois: landing page. Presença **não** vai existir.

---

## 0.1 Revisão de código (11/12/2026) — segurança, lógica e SOLID

Nada foi para produção. Verificação: build, lint e testes unitários (14) da API; `test-all.sh` com `SKIP_S3=1` → **396 verificações** (inclui a nova suíte `test-security.sh`, com 34); web com `tsc`, lint e build; teste no navegador (Playwright) passando.

### Segurança corrigida

| Problema | Correção |
| --- | --- |
| Login sem usuário respondia mais rápido (revelava quais usuários existem) | Compara com um hash falso quando o usuário não existe |
| `resend` de verificação revelava "conta já verificada" e "canal indisponível" | Sempre a mesma mensagem genérica |
| `developmentCode` vazava se `NODE_ENV` estivesse vazio | Só aparece com `NODE_ENV=development` ou `test` |
| Pedidos de código ilimitados por conta | 1 código do mesmo tipo por minuto e no máximo 5 por hora (somando os tipos); acima disso a resposta é a mesma, sem gerar código |
| Tentativas de código em paralelo passavam do limite de 5; mesmo código podia ser usado duas vezes | Incremento e consumo atômicos no banco; comparação com `timingSafeEqual` |
| Reset de senha e verificação aceitavam conta inativa | Exigem conta e pessoa ativas |
| Refresh token em paralelo: duas renovações com o mesmo token | Rotação atômica (`updateMany` com o hash antigo); só uma vence. O web tenta de novo uma vez (caso de duas abas) |
| Força bruta distribuída numa conta | 10 senhas erradas em 15 min bloqueiam a conta por até 15 min (HTTP 429, `ACCOUNT_TEMPORARILY_LOCKED`) |
| IP da auditoria podia ser forjado com `X-Forwarded-For` | Usa `request.ip`, que só confia no cabeçalho com `TRUST_PROXY=true` |
| Sem cabeçalhos de segurança | `helmet` + sem `X-Powered-By` |
| URL de upload do S3 aceitava arquivo de qualquer tamanho | URL assinada com `Content-Length` e `Content-Type`; arquivo recusado na confirmação é apagado do S3 |
| Sem limite de mídias por post | Máximo de 10 (posição 1–10) |
| Cadastro de pessoa sem limites (texto maior que a coluna dava 500) | Tamanhos iguais às colunas, CEP, UF, WhatsApp e nascimento (1900 até hoje, data real) validados |
| Erros do Prisma viravam 500 (ex.: e-mail duplicado em corrida) | Filtro global: P2002 → 409, P2025 → 404, P2000/P2003 → 400; 500 sem detalhes internos |
| Admin podia inativar o próprio cadastro | Bloqueado |
| Admin confirmava canal que o cadastro não tinha | Exige o contato existente |
| Autorização de imagem: 404 × 403 revelava IDs de pessoas | Para não-admin, pessoa inexistente responde 403 |
| Limites de tamanho em login, senha (≤128) e respostas de quiz | Adicionados |

### Lógica corrigida

- Editar post: a nova mídia ia para "última posição + 1" e podia passar de 10 depois de remover uma foto. Agora preenche as posições livres.
- Atualizar pessoa com `state: null` não limpava a UF; textos vazios agora viram `null`.
- `canManage` do quiz agora é igual à regra da API (criador que ainda pode criar quizzes, ou Admin).
- Web: logout com sessão vencida não mostra mais "sessão expirou"; reenviar código mostra contagem de 60 s; redirecionamento pós-login só aceita caminhos internos.

### SOLID

- O `JwtAuthGuard` monta `AuthenticatedUser` com `role` e `congregationId` vindos do banco (além de `isSystemAdmin`).
- Regras de permissão em um só lugar: `apps/api/src/common/permissions.ts` (funções puras, com testes), espelhando `apps/web/src/lib/permissions`. Quizzes, posts e recitativos deixaram de consultar papel/congregação no banco a cada checagem.
- `select` duplicado da listagem de quizzes virou constante; validadores reutilizáveis em `common/validators.ts`.

### Decisões e pendências da revisão

- Senha mínima continua com 6 caracteres (decisão de produto; pode subir para 8).
- Sessão é deslizante (30 dias renovados a cada uso), sem tempo máximo absoluto.
- Mudar o nascimento de uma pessoa não revalida vínculos de responsável/consentimento.
- `test-security.py` depende de `NODE_ENV=development` (usa `developmentCode`).

---

## 0. Estado atual (10/12/2026) — V1 integrada

> **Leia esta seção primeiro.** As seções 4 a 8 descrevem o levantamento de 01/10 e foram mantidas como histórico. Onde houver conflito, vale esta seção.

### Resumo

O frontend deixou de ser demonstração: **todas as telas usam a API real**, com sessão, rotas protegidas e permissões. Os mocks foram removidos. A API ganhou os endpoints que faltavam para a UI, auditoria automática, rate limit, envio de código por e-mail e script de primeiro admin.

### Verificação feita

- API: build, lint, testes unitários e e2e (health) passando.
- Integração: `scripts/test-all.sh` com `SKIP_S3=1` → **360 verificações** passando em MySQL 8.0 (inclui a nova suíte `test-v1-api.sh`, com 88 verificações). A suíte de S3 não foi executada (sem acesso à AWS no ambiente de verificação).
- Web: `tsc`, lint e build passando. Bundle principal caiu de ~741 kB para ~406 kB (code splitting por rota; aviso de 500 kB resolvido).
- Teste ponta a ponta no navegador (Playwright): login, boas-vindas, feed, publicação, reação, quiz (criar → perguntas → publicar → responder → revisão), ranking, recitativo, cadastro de pessoa e conta, verificação de primeiro acesso, bloqueio de não-admin, sessão mantida após recarregar, celular em modo escuro.
- **Não verificado:** upload real para o S3 pelo navegador (precisa do bucket com CORS) e envio real de e-mail.

### Backend — o que mudou

| Área | Mudança |
|---|---|
| Primeiro acesso | `pnpm --filter api bootstrap:admin` cria congregação + System Admin (interativo ou via `BOOTSTRAP_*`). Recusa se já houver admin, salvo `--force`. |
| Dados de exemplo (só local) | `pnpm --filter api seed:demo` enche a congregação do admin (`DEMO_ADMIN_USERNAME`, padrão `admin`) com pessoas, crianças, publicações, quizzes, recitativos, agenda, enquetes, vídeos reais do YouTube, designs, convites, denúncias, auditoria e notificações, mais uma 2ª congregação. Contas `demo_*` com a senha `DEMO_PASSWORD` (padrão `Lambkin2026`). `-- --reset` recria; `-- --remove` apaga só o que é de exemplo (marcado com `[exemplo]`). Recusa `NODE_ENV=production`. |
| Configuração | Validação do `.env` na subida; `.env.example` na raiz e em `apps/web`. |
| Health | `GET /health` testa o banco. `GET /` retorna `{ name, status }`. |
| `start:prod` | Corrigido para `node dist/src/main` (item 8.27). |
| Sessão | `/auth/login`, `/auth/refresh` e `/auth/me` retornam `fullName`, `gender`, `birthDate` e `congregation`. Login de conta não verificada responde `code: "ACCOUNT_NOT_VERIFIED"`. |
| Admin no token | O guard sobrescreve `isSystemAdmin` com o valor do banco a cada requisição (item 8.16 resolvido). |
| Rate limit | `@nestjs/throttler`: 300/min geral; login, códigos, reset e troca de senha com `AUTH_RATE_LIMIT` (10/min em produção, 100/min fora). |
| Códigos | `NotificationService`: só e-mail via SMTP (`SMTP_*`). O campo `channel` das rotas de código é opcional e só aceita `EMAIL`. Quem só tem WhatsApp é confirmado manualmente pelo admin. |
| Congregações | `GET/POST/PATCH /congregations` (escrita só admin; usuário comum vê só ativas). |
| Perfil | `GET/PATCH /me` (contatos e endereço), `GET /me/dependents`, `POST /me/password` (mantém a sessão atual e encerra as outras). |
| Pessoas | `GET /people` e `GET /people/:id` agora **só admin** (item 8.19). Filtros `search`, `congregationId`, `role`, `status`. `PATCH` aceita `status`; inativar encerra sessões. Detalhe traz responsáveis com nome, dependentes e autorização de imagem. |
| Contas | `GET /users` (admin). `PATCH /people/:id/account` aceita `status` (inativar encerra sessões). Novos: `POST /people/:id/account/password` (admin redefine) e `POST /people/:id/account/verify` (confirmação manual). Admin não pode inativar nem rebaixar a si mesmo. |
| Feed | `GET /posts?limit&before&authorUserId` (cursor; ainda retorna array). Cada post traz `reactionCounts`, `myReaction`, `canManage`, nome da congregação e `media.url` assinada (1 h). |
| Mídia | URL de leitura válida por 1 h. Remoção marca o banco antes de apagar no S3 (item 8.20). |
| Quizzes | Listagem/detalhe trazem `questionCount`, `totalPoints`, `myAttemptsCount`, `myBestScore`, `canManage`. Novo `GET /quizzes/:id/attempts/:attemptId` (revisão). Envio de tentativa trava a linha do usuário (`FOR UPDATE`, item 8.15). |
| Ranking geral | `GET /ranking?congregationId&limit`: soma da melhor tentativa por quiz publicado, calculada em SQL (window function), com a posição do usuário em `me`. |
| Auditoria | Eventos registrados automaticamente (lista em `apps/web/src/features/administration/audit-labels.ts`), com IP. Falha ao auditar não derruba a operação. Senhas e códigos nunca entram. |
| Segurança | `argon2` atualizado para 0.45.2 (a 0.45.1 tinha bug de codificação de hash). Vínculos de responsável filtram `status = 'A'` (item 8.18). |
| Testes | `scripts/test-v1-api.sh` (novo) e `test-people-users.sh` ajustado (usuário comum recebe 403 em `/people`). `test-all.sh` aceita `SKIP_S3=1`. |

### Frontend — o que mudou

- **Infraestrutura:** `lib/api/client.ts` (fetch com refresh automático e fila única de renovação; access token só em memória), TanStack Query (`lib/api/query-client.ts`), `AuthProvider` (`useAuth`, `useCurrentUser`), guards `RequireAuth` / `RequireGuest` / `RequireAdmin`, permissões em `lib/permissions`, formatação em `lib/format`, validação com React Hook Form + Zod.
- **Rotas:** carregadas sob demanda; página de erro de rota (inclusive "nova versão disponível" após deploy).
- **Shell:** sidebar com área de Administração só para admin; no celular, barra com Início, Publicações, Quiz, Ranking e **Mais** (Recitativos, Perfil, Administração, Aparência e Sair).
- **Telas integradas:** login, verificação de primeiro acesso, recuperação de senha, boas-vindas (uma vez por navegador), feed, publicações (criar com fotos/vídeos, editar, excluir, reagir, publicar como congregação), quizzes (listas, gerenciar, editor de perguntas, jogar, conclusão, revisão, ranking do quiz), ranking geral, recitativos, perfil (contatos, senha, autorização de imagem própria e dos dependentes), administração (visão geral, pessoas, contas, congregações, autorizações, auditoria).
- **Modo Jovem:** a regra dos 14 anos usa a data de nascimento da sessão. Botões e campos usam `--control-height` e ficam maiores no Modo Jovem.
- **Correções:** componentes do shadcn importavam `cn` do pacote npm errado (`"cn"`); agora usam `@/lib/utils`. Cores fixas (`bg-white`, hex) trocadas por tokens para funcionar no escuro.
- **Removidos:** `src/mocks`, Redux Toolkit e react-redux (não usados), telas que dependiam de modelos inexistentes (formulário de conta separado, "Top 5"/conquistas persistidas, CRUD de autorização pelo admin).

### Decisões de produto tomadas nesta etapa

1. **Ranking:** o geral soma a melhor tentativa de cada quiz publicado; também existe ranking por quiz. Sem tabela de conquistas: a tela de conclusão comemora quando a pessoa gabarita.
2. **Datas de quiz:** removidas da UI. Disponibilidade = estado (rascunho → disponível → encerrado).
3. **Gabarito:** a revisão só mostra a resposta correta quando acabam as tentativas ou o quiz é encerrado.
4. **Dados pessoais:** lista e detalhe de pessoas só para admin. Cada um vê e edita os próprios dados em `/me`; nome, nascimento e função só o admin altera.
5. **Contas:** criadas pelo admin a partir da pessoa. Primeiro acesso exige confirmação por código; o admin pode confirmar manualmente enquanto não houver e-mail configurado.
6. **Autorização de imagem:** dada pela própria pessoa (12+) ou pelo responsável, no perfil. O admin só consulta. Continua **sem bloqueio automático** de mídia (item 5.9: depende de marcar pessoas nas fotos, recurso futuro).
7. **Recitativos:** nome de quem recita é texto livre (como a API já guardava). Admin escolhe a congregação; Auxiliar cadastra para a própria.
8. **Publicar pela congregação:** opção no formulário para Admin, Ministério e Auxiliar.

### Pendências conhecidas

- ~~Provedor de WhatsApp para códigos~~: retirado desta versão (só e-mail).
- **CORS do bucket S3** liberando `PUT`/`GET` para a origem do app (necessário para o upload pelo navegador).
- Marcar pessoas em mídias e aplicar a autorização de imagem automaticamente.
- Paginação nas listas administrativas (hoje carregam tudo; adequado para centenas de registros).
- Limpeza de uploads não confirmados no S3.
- Dockerfiles/CI/deploy.
- `FRONTEND-QA.md` descreve a fase de mocks e está desatualizado.

### Onde adicionar funcionalidades

- **API:** crie um módulo em `apps/api/src/<dominio>`, proteja com `JwtAuthGuard`, use `ensureSystemAdmin` (em `common/system-admin.ts`) para rotas de admin, ponha regras de permissão novas em `common/permissions.ts` (e no espelho `web/src/lib/permissions`) e chame `AuditService.log()` nas escritas.
- **Web:** crie `features/<dominio>/api.ts` com os hooks do TanStack Query (siga o padrão de chaves dos outros módulos), as páginas em `features/<dominio>/pages` e registre a rota em `app/router/index.tsx` com `page(() => import(...), "Nome")`. Tipos das respostas ficam em `lib/api/types.ts`.

---

## 1. Objetivo do projeto e público-alvo

O **Lambkin** é uma aplicação privada voltada a **comunidades/congregações**, com foco em convivência, conteúdo, participação e atividades internas. O produto mistura elementos de rede social, administração de membros e gamificação leve.

O sistema reúne, no mesmo produto:

- pessoas/membros da comunidade;
- contas de acesso;
- responsáveis por menores;
- congregações;
- publicações sociais;
- fotos e vídeos;
- reações a publicações;
- autorização de imagem;
- quizzes bíblicos;
- ranking de quizzes;
- recitativos;
- perfil;
- administração;
- auditoria.

### Público-alvo

A aplicação deve atender desde usuários jovens até adultos. A direção visual atual busca evitar dois extremos:

1. **não parecer um ERP/dashboard corporativo pesado**;
2. **não parecer uma aplicação excessivamente infantil** para adolescentes e adultos.

Foi definida uma arquitetura de experiência com dois modos:

- **Standard**: experiência principal, pensada para usuários a partir de 14 anos e adultos;
- **Child / Modo Jovem**: experiência mais visual, simples e espaçada.

Regra de produto definida posteriormente:

- usuário com **menos de 14 anos**: Modo Jovem obrigatório;
- usuário com **14 anos ou mais**: Standard por padrão, podendo ativar Modo Jovem manualmente;
- Light/Dark é independente do modo de experiência;
- o Modo Jovem **não altera permissões ou regras de negócio**, apenas apresentação/UX.

Essa regra de 14 anos é uma decisão de experiência visual. Ela **não substitui** as regras já existentes de menoridade usadas em autorização de imagem e responsáveis.

### Posicionamento visual desejado

O Lambkin deve parecer uma **rede social privada, comunitária, acolhedora e moderna**, não um sistema administrativo tradicional.

A direção visual usa:

- a identidade **azul** original do Lambkin (decisão confirmada em 10/12/2026, ver 7.22);
- superfícies claras;
- tipografia simples;
- cards discretos;
- Lambkin como personagem contextual;
- pouco ruído visual;
- sombras leves;
- ilustrações em momentos relevantes, não como decoração constante.

---

## 2. Stack e versões

> As versões de frameworks abaixo refletem os manifests inspecionados no baseline. As versões de Node/npm/pnpm/Git foram confirmadas anteriormente no ambiente de desenvolvimento e devem ser revalidadas no novo ambiente.

### Ambiente de desenvolvimento anteriormente confirmado

| Ferramenta | Versão |
|---|---:|
| Node.js | `24.19.0` |
| npm | `11.17.0` |
| pnpm | `11.22.0` |
| Git | `2.43.0` |

### Backend

| Tecnologia | Versão/faixa | Uso |
|---|---|---|
| Node.js | 24.x no ambiente anterior | Runtime |
| NestJS | 11 | API HTTP |
| TypeScript | `^5.7.3` | Backend |
| Express | adapter do Nest | HTTP |
| `@nestjs/config` | conforme manifest | Configuração |
| `class-validator` | conforme manifest | Validação de DTOs |
| `class-transformer` | conforme manifest | Transformação de DTOs |
| Prisma | `^7.9.1` | ORM/client |
| Prisma MariaDB adapter | `^7.9.1` | Adapter usado pelo PrismaService |
| MySQL | `8.4` | Banco de dados |
| `@nestjs/jwt` | conforme manifest | JWT |
| Argon2 | conforme manifest | Hash de senha |
| `cookie-parser` | conforme manifest | Refresh token em cookie |
| AWS SDK v3 | conforme manifest | S3 |
| S3 presigner | conforme manifest | URLs assinadas |

### Frontend

| Tecnologia | Versão/faixa | Uso |
|---|---|---|
| React | 19 | SPA |
| TypeScript | `~6.0.2` | Frontend |
| Vite | 8 | Build/dev server |
| React Router | 7 | Rotas |
| Tailwind CSS | 4 | Estilos/utilitários |
| shadcn/Radix | conforme manifest | Componentes base |
| Lucide | conforme manifest | Ícones |
| Motion | conforme manifest | Animações |
| Sonner | conforme manifest | Toasts |
| Geist | — | Fonte principal |

### Dependências instaladas, mas sem uso efetivo encontrado no frontend no baseline

- Redux Toolkit;
- `react-redux`;
- React Hook Form;
- resolvers;
- Zod.

Isso é importante: **não assumir que a presença no `package.json` significa que a arquitetura já utiliza essas bibliotecas**.

---

## 3. Arquitetura e estrutura de pastas

### Visão geral

O repositório é um monorepo pnpm:

```text
lambkin/
├── apps/
│   ├── api/
│   │   ├── src/                  # Módulos NestJS
│   │   ├── prisma/               # schema.prisma + migrations
│   │   ├── generated/prisma/     # Prisma Client gerado; ignorado pelo Git
│   │   ├── test/                 # E2E básico do Nest
│   │   └── prisma.config.ts
│   │
│   └── web/
│       ├── src/app/              # Router, layouts e páginas gerais
│       ├── src/features/         # Funcionalidades/telas por domínio
│       ├── src/components/       # UI e componentes compartilhados
│       ├── src/mocks/            # Dados de demonstração
│       ├── src/assets/           # Ilustrações/assets
│       ├── src/dev/              # Mapa de frontend/QA
│       └── FRONTEND-QA.md        # Registro anterior de QA visual
│
├── packages/                     # Atualmente vazio
├── scripts/                      # Testes de integração shell
├── docker-compose.yml            # MySQL
├── pnpm-workspace.yaml
└── pnpm-lock.yaml
```

### Backend

Arquitetura atual: **monólito modular NestJS**.

Fluxo típico:

```text
HTTP request
   ↓
Controller
   ↓
DTO / ValidationPipe
   ↓
Service de negócio
   ↓
PrismaService
   ↓
MySQL
```

Quando mídia está envolvida:

```text
Service
   ↓
MediaStorageService
   ↓
AWS S3
```

Não existe camada formal de repositories entre services e Prisma. Também não é uma arquitetura de microserviços.

### Frontend

Fluxo atual:

```text
React SPA
   ↓
React Router
   ↓
Pages / Features
   ↓
Mocks + estado local
```

A integração futura deve se tornar:

```text
React SPA
   ↓
cliente HTTP / sessão
   ↓
NestJS API
```

No baseline não havia:

- cliente HTTP centralizado;
- chamadas `fetch`/Axios reais para a API;
- RTK Query em uso;
- store Redux em uso;
- proteção real de rotas;
- sessão autenticada real;
- persistência real de formulários;
- upload real do browser para S3.

### Router e layout

O frontend utiliza `createBrowserRouter`.

`App.tsx` fornece:

- `RouterProvider`;
- `Toaster`.

`AppLayout` reúne:

- sidebar desktop;
- cabeçalho mobile;
- navegação inferior mobile;
- `Outlet`.

O baseline encontrou **49 declarações de `path`**, cobrindo login, feed, posts, quizzes, ranking, recitativos, perfil, administração, pessoas, usuários, autorizações e estados especiais.

Principais grupos:

```text
/
/login
/onboarding

/auth/forgot-password
/auth/verify-code
/auth/reset-password
/auth/password-success

/feed
/posts
/posts/new
/posts/:postId
/posts/:postId/edit

/quizzes
/quizzes/new
/quizzes/new/questions
/quizzes/:quizId
/quizzes/:quizId/edit
/quizzes/:quizId/questions
/quizzes/:quizId/play
/quizzes/:quizId/completed
/quizzes/:quizId/result

/ranking
/achievement

/recitatives
/recitatives/new
/recitatives/:recitativeId
/recitatives/:recitativeId/edit

/profile
/profile/edit
/profile/password

/admin
/admin/audit
/admin/people
/admin/people/new
/admin/people/:personId
/admin/people/:personId/edit
/admin/users
/admin/users/new
/admin/users/:userId
/admin/users/:userId/edit
/admin/image-authorizations
/admin/image-authorizations/new
/admin/image-authorizations/:authorizationId
/admin/image-authorizations/:authorizationId/edit

/loading
/403
/design-system
/dev/frontend-map
*
```

`/dev/frontend-map` é condicionado ao modo DEV. `/design-system` estava disponível também no router normal.

---

## 4. O que já está pronto e funcionando

> “Pronto” aqui significa “há implementação no repositório”. O baseline de 01/10 não certificou que todos os serviços estavam executando naquele exato ambiente naquele dia.

### 4.1 Banco e persistência

Banco principal:

- MySQL 8.4;
- container: `lambkin-db`;
- banco: `lambkin_db`;
- porta host `3308` → container `3306`;
- volume: `lambkin_mysql_data`.

Há uma migration inicial:

```text
apps/api/prisma/migrations/0_init/migration.sql
```

Ela contém 18 tabelas:

```text
congregations
people
users
person_guardians
image_authorizations
posts
media
post_media
post_reactions
quizzes
quiz_questions
quiz_options
quiz_attempts
quiz_answers
recitatives
user_sessions
user_tokens
audit_logs
```

### 4.2 Autenticação backend

Implementado:

- login;
- access JWT;
- refresh token;
- rotação do refresh;
- sessão persistida;
- `/auth/me`;
- logout;
- verificação por código;
- recuperação de senha;
- reset de senha.

Access token:

- validade: **15 minutos**.

Refresh token:

- token aleatório;
- hash SHA-256 persistido;
- cookie `lambkin_refresh_token`;
- HTTP-only;
- `sameSite=lax`;
- `path=/auth`;
- `secure` em produção;
- validade: **30 dias**.

Senha:

- Argon2id;
- mínimo de 6 caracteres nos fluxos que criam/resetam senha.

Códigos de verificação/reset:

- 6 dígitos;
- válidos por 10 minutos;
- hash HMAC-SHA256;
- 5 tentativas erradas invalidam o token.

### 4.3 Pessoas, contas e responsáveis

Implementado no backend:

- cadastro de pessoa;
- consulta;
- edição;
- criação/edição de conta associada à pessoa;
- vínculo de responsável;
- desvínculo de responsável.

Princípio central de domínio:

> **Pessoa e usuário são entidades diferentes.**

Uma pessoa pode existir sem login. Uma conta pertence a uma pessoa e há no máximo uma conta por pessoa.

### 4.4 Posts e reações

Implementado:

- criar post;
- listar;
- detalhar;
- editar;
- remoção lógica;
- reações.

Reações suportadas:

- `HEART`;
- `CLAP`.

Há uma reação por combinação usuário/post. Reagir novamente atualiza/reativa o registro.

### 4.5 Mídia + S3

Implementado no backend:

1. geração de URL PUT assinada;
2. upload direto esperado do cliente para S3;
3. confirmação via `HeadObject`;
4. persistência da mídia;
5. associação ao post;
6. URL GET assinada;
7. remoção.

Chave S3 no formato aproximado:

```text
media/{userId}/{ano}/{mes}/{uuid}.{ext}
```

Expiração de URLs assinadas:

- 300 segundos.

Tipos aceitos:

- JPEG;
- PNG;
- WebP;
- MP4.

Limites:

- imagem: 10 MiB;
- vídeo: 100 MiB.

### 4.6 Autorizações de imagem

Implementado:

- consentimento;
- consulta;
- revogação.

Existe um registro por pessoa. Reautorizar atualiza dados do registro existente.

### 4.7 Quizzes

Implementado no backend:

- criação;
- listagem;
- detalhe;
- edição;
- estrutura de perguntas/opções;
- mudança de estado;
- tentativas;
- correção no servidor;
- `my-attempts`;
- ranking por quiz;
- remoção lógica.

Estados:

```text
DRAFT → ACTIVE → CLOSED
```

Sem reabertura implementada.

A correção e score são calculados no servidor.

### 4.8 Ranking

Backend calcula ranking **por quiz**.

Critérios de ordenação:

1. score desc;
2. acertos desc;
3. data asc;
4. ID asc.

Mantém a melhor/primeira tentativa relevante por usuário e permite filtro por congregação.

### 4.9 Recitativos

Implementado:

- criar;
- listar;
- detalhar;
- editar;
- remoção lógica;
- escopo de congregação;
- regras por papel/criador.

### 4.10 Auditoria — consulta

Implementado:

- `GET /admin/audit-logs`;
- `GET /admin/audit-logs/:id`;
- filtros;
- paginação;
- `AuditService.log()`.

A consulta é restrita a System Admin.

### 4.11 Frontend estrutural

Já existem telas para praticamente todo o produto:

- login;
- recuperação/reset;
- onboarding;
- feed;
- posts;
- criação/edição/detalhe;
- quizzes;
- criação/editor/jogo/resultado/conclusão;
- ranking;
- conquista;
- recitativos;
- perfil;
- admin;
- pessoas;
- usuários;
- autorizações;
- auditoria;
- loading;
- 403;
- 404;
- design system;
- mapa de desenvolvimento.

As páginas de detalhe usam IDs das rotas e mostram 404 quando o ID não existe nos mocks.

### 4.12 Componentes compartilhados e ilustrações

Há componentes como:

- `FormField`;
- `FormSection`;
- `PasswordInput`;
- `ConfirmDialog`;
- `LambkinState`;
- `EmptyState`.

Existem 11 PNGs principais de ilustração:

```text
login/lambkin-welcome.png
login/lambkin-family.png
login/lambkin-love.png
states/lambkin-onboarding.png
states/lambkin-loading.png
states/lambkin-empty.png
states/lambkin-not-found.png
states/lambkin-forbidden.png
states/lambkin-success.png
states/lambkin-quiz-completed.png
states/lambkin-achievement.png
```

### 4.13 Scripts de teste existentes

```text
scripts/test-auth.sh
scripts/test-people-users.sh
scripts/test-posts-media.sh
scripts/test-media-s3.sh
scripts/test-quizzes-ranking.sh
scripts/test-recitatives.sh
scripts/test-admin-audit.sh
scripts/test-all.sh
```

Os scripts integram com API/banco reais e, no caso de S3, manipulam objetos reais.

---

## 5. O que está pela metade

### 5.1 Frontend ainda é uma demonstração funcional, não o produto integrado

A maior parte das telas existe, mas ainda usa:

- mocks;
- dados fixos dentro de páginas;
- estado local;
- toasts simulando salvamento;
- navegação local;
- resultados de demonstração.

Não existe integração real com API.

Exemplos:

- login mostra feedback e navega, mas não autentica;
- logout mostra confirmação/toast, mas não revoga sessão real pelo frontend;
- novo post adiciona dados de exemplo ao estado;
- upload é placeholder/pré-visualização;
- quiz usa perguntas demo;
- ranking é fixo;
- recitativos não persistem;
- admin opera sobre mocks;
- perfil usa dados estáticos.

Importante: há dados fixos também dentro das páginas/layout. **Remover apenas `src/mocks` não é suficiente para integrar o frontend.**

### 5.2 Remodelagem visual — fase atual

Esta é a fase em que o projeto parou conceitualmente.

O frontend usa a identidade **azul** original. Uma troca para off-white/verde chegou a ser definida, mas foi revertida em 10/12/2026 (ver 7.22). Os objetivos de remodelagem continuam:

- visual social/comunitário;
- menos aparência de dashboard;
- mais consistência entre desktop e mobile.

#### Base visual — implementada em `theme.css` (`feature/appearance-modes`)

**Standard Light** (valores originais do projeto):

```text
background          #F7F9FD
surface             #FFFFFF
surface-subtle      #EEF3FA
primary             #638ECB
primary-hover       #557FBD
primary-active      #395886
primary-soft        #E4ECF8
primary-soft-hover  #D5DEEF
text                #202A39
text-secondary      #657185
text-muted          #7D8799
border              #D6E0EF
border-strong       #C3D0E3
highlight           #C9A66B
success             #4F7865
warning             #A87536
danger              #B95454
brand-50…500        #F0F3FA #D5DEEF #B1C9EF #8AAEE0 #638ECB #395886
```

**Standard Dark** (criado em 10/12/2026, mesma identidade azul):

```text
background          #0F141C
surface             #161D28
surface-subtle      #1C2532
primary             #8AAEE0
primary-foreground  #0F1A2B
primary-hover       #A3C0E8
primary-soft        #1F2D44
text                #EEF2F8
text-secondary      #B4BFD0
text-muted          #8A96A8
border              #283345
border-strong       #36435A
highlight           #D2B477
success             #7DB59B
warning             #D4A45D
danger              #E07B7B
```

Atenção: no Light, `primary #638ECB` com texto branco tem contraste abaixo de 4.5:1. Para texto pequeno sobre fundo primário, preferir `primary-active #395886` ou revisar na validação de acessibilidade.

#### Tipografia definida

- fonte: **Geist**;
- Display: 32 px / 650–700;
- H1: 28 px / 650;
- H2: 24 px / 650;
- H3: 20 px / 600;
- Body Large: 16 px;
- Body: 15 px;
- Body Small: 14 px;
- Label: 14 px / 550;
- Caption: 12 px / 450.

#### Espaçamento definido

```text
4, 8, 12, 16, 20, 24, 32, 40, 48, 64
```

#### Radius definido (implementado)

```text
Classe Tailwind   Standard   Child
rounded-sm        8px        10px
rounded-md        10px       14px   input/button
rounded-lg        12px       16px   small card
rounded-xl        16px       20px   normal card
rounded-2xl       20px       24px   large card/modal
rounded-3xl       24px       28px
avatar/pill       9999px     9999px
```

Também há `--control-height` (44 px / 48 px), `--control-height-sm` (40 px / 44 px) e `--icon-size` (18 px / 22 px) por experiência, ainda não usados pelos componentes.

#### Modos de aparência — fundação implementada em 10/12/2026

```ts
type ThemeMode = 'SYSTEM' | 'LIGHT' | 'DARK'
type ExperienceMode = 'STANDARD' | 'CHILD'
```

Arquitetura desejada:

```text
AppearanceProvider
├── themeMode
│   ├── SYSTEM
│   ├── LIGHT
│   └── DARK
└── experienceMode
    ├── STANDARD
    └── CHILD
```

No DOM, algo como:

```html
<html data-theme="dark" data-experience="standard">
```

Implementado conforme a seção 0. Falta aplicar às telas (Shell, Feed e demais módulos).

### 5.3 ApplicationShell precisa ser remodelado

Próximo grande componente visual.

Desktop pretendido:

```text
┌──────────────┬──────────────────────────┬───────────────┐
│              │                          │               │
│   SIDEBAR    │        CONTEÚDO          │   CONTEXTO    │
│   ~240 px    │        principal         │   opcional    │
│              │                          │   ~280 px      │
└──────────────┴──────────────────────────┴───────────────┘
```

Sidebar planejada:

```text
Logo

Início
Publicações
Quiz
Ranking
Recitativos

Administração (se permitido)

Usuário / Configurações
```

Mobile planejado:

```text
Header compacto
Conteúdo
Bottom navigation
```

Bottom nav proposta:

```text
Início
Publicações
Quiz
Ranking
Mais
```

`Mais`:

- Recitativos;
- Perfil;
- Administração, se permitido;
- Configurações.

### 5.4 Feed precisa ser a tela-piloto do novo design

O Feed é a primeira tela que deve validar a linguagem visual final.

Deve conter:

- saudação;
- composer;
- posts;
- mídia;
- HEART/CLAP;
- destaque de quiz;
- contexto lateral no desktop quando útil;
- versão mobile.

Depois de Shell + Feed, deve ser feita uma validação explícita: o Standard precisa funcionar para um usuário de 14–17 anos **sem parecer infantil**, e para adultos **sem parecer juvenil demais**.

### 5.5 Dark Mode

Tokens e seletor implementados em 10/12/2026 (seção 0). As telas ainda têm cores fixas (`bg-white`, `text-white`, gradientes) que precisam virar tokens.

O Dark Mode deve continuar sendo aplicado a partir dos tokens, e não com estilos soltos por página.

### 5.6 Modo Jovem / Child

Fundação implementada em 10/12/2026: tokens de forma por `data-experience`, variante `child:`, fonte base maior e trava por idade no `AppearanceProvider`. Ainda falta aplicar às telas (Lambkin mais presente, feedback mais explícito etc.).

Diferenças desejadas em relação ao Standard:

| Elemento | Standard | Child |
|---|---|---|
| Lambkin | Contextual | Mais presente |
| Cards | Sóbrio | Maior/mais visual |
| Radius | 12–20 | 16–24 |
| Texto | Normal | Mais direto/simples |
| Ícones | Normal | Um pouco maiores |
| Botões | 40–44 px | 44–48 px |
| Densidade | Normal | Menor |
| Feedback | Discreto | Mais explícito |
| Conquistas | Moderadas | Mais celebrativas |

Não duplicar páginas (`ChildFeedPage`, `StandardFeedPage`). A preferência é usar os mesmos componentes com tokens/variantes.

### 5.7 Auditoria existe, mas não está conectada aos fluxos

`AuditService.log()` existe, porém o baseline não encontrou chamadas nos serviços de:

- auth;
- pessoas;
- posts;
- mídia;
- quizzes;
- recitativos.

Portanto a tela/consulta de auditoria não significa que eventos reais do sistema estejam sendo registrados automaticamente.

### 5.8 Autenticação por código não tem provider de entrega

Em ambiente não produção, a API retorna `developmentCode`.

Em produção, o código deixa de ser retornado, mas **não há provider de e-mail/WhatsApp implementado**.

Ou seja: o backend gera o código, mas o usuário não tem como recebê-lo em produção até existir um serviço de entrega.

### 5.9 Consentimento de imagem não está acoplado à mídia/post

A autorização existe como domínio, mas:

- post/media não consultam automaticamente a autorização;
- não existe relação “pessoas retratadas nesta mídia”;
- logo o sistema não bloqueia automaticamente publicação de pessoa sem consentimento.

Isso precisa de decisão funcional antes de ser considerado completo.

---

## 6. O que ainda falta fazer — ordem de prioridade

### Prioridade 0 — antes de codificar

1. Confirmar estado Git real.
2. Confirmar branch atual e alterações locais.
3. Rodar build/lint/testes do estado atual para obter baseline reproduzível.
4. Confirmar banco/migration/S3 configurados no novo ambiente.

### Prioridade 1 — fechar a remodelagem visual base

1. ~~Implementar tokens Light/Dark.~~ Feito em 10/12/2026 (azul).
2. ~~Criar `AppearanceProvider` ou arquitetura equivalente.~~ Feito.
3. ~~Implementar `themeMode` (`SYSTEM`, `LIGHT`, `DARK`).~~ Feito.
4. ~~Implementar `experienceMode` (`STANDARD`, `CHILD`).~~ Feito (fundação).
5. ~~Persistir temporariamente a preferência no frontend enquanto API de preferência não existe.~~ Feito (`localStorage`).
6. Remodelar `ApplicationShell` desktop/mobile.
7. Remodelar Feed desktop/mobile.
8. Validar Standard para 14+.
9. Aplicar Dark Mode ao Shell + Feed.
10. Aplicar Modo Jovem ao Shell + Feed.
11. Só criar novas imagens do Lambkin quando uma necessidade concreta aparecer.

### Prioridade 2 — espalhar o redesign

Aplicar o sistema validado em:

1. Posts;
2. Quiz;
3. Ranking;
4. Recitativos;
5. Perfil;
6. Admin;
7. Auth/Login;
8. estados especiais.

Não alterar regras de negócio nessa etapa, exceto quando uma inconsistência bloquear a UX.

### Prioridade 3 — alinhar frontend e API

Esta etapa é obrigatória antes de substituir mocks.

Diferenças já conhecidas:

#### Recuperação de senha

- UI pede contato livre;
- API pede `username` + `channel`;
- UI atual não transporta/valida o código real entre etapas.

#### Cadastro de pessoa

- API exige `gender`;
- formulário atual não oferece corretamente esse campo.

#### Nova conta

- API exige senha inicial;
- formulário atual de usuário não possui o campo adequado;
- UI trabalha com IDs de usuário, enquanto criação/edição de conta ocorre por `personId` em `/people/:id/account`.

#### Editar/inativar conta

- UI oferece status/função;
- DTO de conta aceita apenas username e flag de admin em parte dos fluxos.

#### Perfil

- UI permite editar contatos/trocar senha;
- API não tem todos os endpoints próprios esperados pela tela.

#### Quiz

- UI possui datas de disponibilidade/encerramento;
- schema/API atuais não têm essas datas;
- API exige `maxAttempts`;
- estrutura real usa pontos/posições.

#### Resultado do quiz

- UI possui revisão detalhada por pergunta;
- API retorna resumo e não possui endpoint atual para detalhe completo de uma tentativa.

#### Ranking/conquista

- UI sugere ranking geral e “Top 5”;
- backend atual calcula ranking por quiz;
- não existem conquistas persistidas.

#### Posts

- UI usa um modelo visual simplificado;
- API usa `caption`, entidades, reações e IDs reais de mídia;
- precisa ficar explícito quando o post é pessoal ou institucional/congregação.

#### Autorizações

- UI navega por `authorizationId`;
- API trabalha por `personId`;
- UI permite campos que a API deriva da sessão/servidor;
- não há endpoint de listagem geral equivalente ao mock atual.

#### Recitativos

- UI seleciona pessoa/auxiliar;
- API persiste `name` textual e passagem em campos separados;
- criador é derivado da sessão.

### Prioridade 4 — integração web ↔ API

Implementar:

- cliente HTTP centralizado;
- base URL configurável;
- envio de cookies/credentials;
- login real;
- refresh automático/controlado;
- logout real;
- `/auth/me`;
- guards de rota;
- permissões de UI;
- tratamento padrão de 401/403/404/422/500;
- loading states reais;
- retry onde fizer sentido;
- cache/estado de servidor;
- migração dos mocks para requests reais.

### Prioridade 5 — mídia ponta a ponta

No browser:

1. selecionar arquivo;
2. solicitar upload URL;
3. PUT para S3;
4. confirmar na API;
5. criar/atualizar post;
6. associar mídia;
7. resolver URL de leitura;
8. lidar com expiração/renovação;
9. exclusão;
10. erro/retry.

### Prioridade 6 — completar backend exigido pela UI

Avaliar/implementar:

- perfil próprio;
- alteração autenticada de senha;
- inativação/reativação de conta;
- consultas administrativas faltantes;
- congregações;
- preferências de aparência;
- ranking/conquistas definitivos;
- detalhe de tentativa se a revisão continuar na UI.

### Prioridade 7 — autenticação em produção

Implementar provider real para:

- e-mail;
- WhatsApp;
- ou ambos, conforme decisão de produto.

Sem isso, verification/password reset não fecha em produção.

### Prioridade 8 — auditoria real

Adicionar `AuditService.log()` aos eventos que precisam ser rastreados.

Definir política:

- ações auditadas;
- metadata;
- IP;
- informações sensíveis que **não** devem ir ao log.

### Prioridade 9 — qualidade

- testes unitários de domínio;
- integração em ambiente isolado;
- frontend component tests;
- E2E frontend;
- CI;
- revisar lint;
- reduzir bundle;
- validar acessibilidade;
- testar mobile real.

### Prioridade 10 — deploy/produção

- corrigir entrypoint de produção se necessário;
- criar estratégia de migrations;
- criar bootstrap de primeira congregação/admin;
- documentar `.env`;
- Dockerfiles ou pipeline de deploy;
- CI/CD;
- configuração de domínio/origem/CORS;
- S3/IAM de produção;
- health check real.

---

## 7. Decisões técnicas tomadas e motivos

### 7.1 Monorepo pnpm

**Decisão:** `apps/api` + `apps/web` no mesmo repositório.

**Motivo:** manter backend e frontend próximos, simplificar desenvolvimento e versionamento enquanto o produto ainda é um único sistema.

### 7.2 Monólito modular NestJS

**Decisão:** uma API NestJS modular, não microserviços.

**Motivo:** o escopo não justificava complexidade operacional de microserviços. O domínio pode ser separado em módulos sem distribuir infraestrutura.

### 7.3 Prisma + MySQL

**Decisão:** Prisma com datasource MySQL, usando MySQL 8.4.

**Motivo:** persistência relacional combina com o domínio, que possui muitos vínculos, unicidades e regras de integridade.

### 7.4 Pessoa separada de conta

**Decisão:** `people` e `users` são entidades diferentes.

**Motivo:** nem toda pessoa/membro precisa ter login; crianças e outros participantes podem existir no cadastro sem conta.

### 7.5 System Admin não é role

**Decisão:** `users.is_system_admin` é independente de `people.role`.

Roles de pessoa:

```text
MINISTRY
ASSISTANT
GUARDIAN
LAMB
```

**Motivo:** administração global é uma capacidade transversal, não uma função comunitária/congregacional.

### 7.6 Soft delete

**Decisão:** várias entidades usam `status = 'A'/'I'` e remoção lógica.

**Motivo:** preservar histórico e evitar destruição de registros relacionados.

Exceção relevante: desvincular responsável faz delete físico no vínculo atual.

### 7.7 JWT curto + refresh persistido

**Decisão:** access token curto + refresh em sessão persistida.

**Motivo:** poder revogar sessão e rotacionar refresh sem depender apenas de JWT stateless de longa duração.

### 7.8 Refresh em cookie HTTP-only

**Motivo:** reduzir exposição do refresh token ao JavaScript do browser.

### 7.9 Argon2id

**Decisão:** hash de senha com Argon2id.

**Motivo:** algoritmo adequado para armazenamento de senha.

### 7.10 S3 privado + URLs assinadas

**Decisão:** arquivos ficam privados; browser usa URLs temporárias.

**Motivo:** evitar objetos públicos e manter controle de acesso.

### 7.11 Upload direto para S3

**Decisão:** API gera URL e o browser envia o binário diretamente.

**Motivo:** API não vira proxy de arquivos grandes.

### 7.12 Ranking calculado no servidor

**Decisão:** score/acertos/ranking não dependem da UI.

**Motivo:** evitar manipulação pelo cliente e garantir consistência.

### 7.13 Frontend primeiro em mocks

**Decisão:** construir navegação, fluxos e telas antes da integração.

**Motivo:** permitir fechar UX/UI sem travar o trabalho visual em contratos de API ainda em evolução.

Consequência: hoje existe uma dívida de alinhamento entre UI e backend.

### 7.14 Remodelagem antes da integração final

**Decisão:** terminar a identidade visual e congelar UI antes de substituir os mocks.

**Motivo:** evitar integrar duas vezes telas que ainda seriam redesenhadas.

### 7.15 Tema separado de experiência

**Decisão:** `themeMode` e `experienceMode` são dimensões diferentes.

```text
Theme: SYSTEM | LIGHT | DARK
Experience: STANDARD | CHILD
```

**Motivo:** permitir combinações como Standard+Dark e Child+Dark sem duplicar aplicação.

### 7.16 Modo Jovem não altera autorização

**Decisão:** Child é apenas apresentação.

**Motivo:** permissão deve depender de role, admin, congregação e regras de negócio — não do tema/UX escolhido.

### 7.17 Não duplicar páginas para Child

**Decisão:** reutilizar os mesmos componentes com variantes/tokens.

**Motivo:** evitar duas bases de código visuais divergentes.

### 7.18 Geist mantida como fonte

**Motivo:** já está no projeto e atende a linguagem visual; não há ganho proporcional em trocar.

### 7.19 Git simples, sem Git Flow pesado

Branches principais de trabalho:

```text
feature/*
chore/*
```

Exemplos históricos:

```text
feature/auth
feature/people-users
feature/posts-media
feature/quizzes-ranking
feature/recitatives
feature/admin-audit
feature/frontend
```

**Motivo:** poucos desenvolvedores e blocos grandes; evitar overhead de `develop/release/hotfix` permanente.

### 7.20 Convenção de commits

Conventional Commits simplificado:

```text
feat:
fix:
chore:
docs:
test:
refactor:
```

Commits em inglês, curtos e descritivos.

Exemplos:

```text
feat: add JWT authentication
fix: validate guardian relationship
refactor: centralize frontend mock data
test: add authentication integration tests
```

### 7.21 Pull Requests

Padrão adotado:

- título em inglês, no estilo Conventional Commit;
- corpo em português;
- explicar resumo, implementações, regras, permissões, testes e observações;
- PR contra `main`;
- após merge, apagar branch.

Exemplo de estrutura:

```markdown
## Resumo

...

## O que foi implementado

- ...

## Regras e validações

- ...

## Segurança e permissões

- ...

## Testes

- ...

## Observações

- ...
```

Não foi consolidada uma regra histórica obrigatória entre `Squash and merge`, `Rebase and merge` ou merge commit. O novo responsável deve manter consistência com o histórico real do repositório.

### 7.22 Identidade azul mantida (10/12/2026)

**Decisão:** o Lambkin continua com a identidade azul original. A troca para off-white/verde profundo, definida em conversa anterior, foi aplicada por engano e revertida no mesmo dia.

**O que permanece da remodelagem:** Light/Dark, Modo Jovem, tokens centralizados, radius/espaçamento/tipografia e os objetivos de visual social e menos "dashboard".

**Consequência:** a paleta Dark foi criada nova, derivada do azul (seção 5.2).

---

## 8. Bugs conhecidos, gambiarras e pontos frágeis

### 8.1 Frontend sem proteção real de rotas

A existência de `/403` não protege nada. Admin e rotas privadas precisam de guarda real baseado em sessão/permissão.

### 8.2 Links de administração aparecem sem checagem real

`AppLayout` mostra área administrativa sem autorização efetiva no frontend atual.

### 8.3 Formulários não têm validação uniforme

Muitos usam:

- `defaultValue`;
- estado local;
- toast;
- validação visual parcial.

`FormField.required` desenha asterisco, mas não garante validação do input filho.

### 8.4 RHF/Zod instalados não significa que estão integrados

Não assumir infraestrutura de forms pronta.

### 8.5 Ranking frontend é fake

As abas “Geral” e “Minha congregação” podem mudar apenas seleção visual e manter os mesmos dados.

“Top 5”/conquistas são demonstrativos.

### 8.6 Quiz frontend usa dados demo compartilhados

O fluxo de participação usava as mesmas perguntas de mock em diferentes quizzes. Resultado pode usar `location.state` e fallback mock em acesso direto.

### 8.7 Score visual não representa necessariamente o backend

A UI demo calculava algo como acertos × 10, enquanto backend usa pontos definidos na estrutura.

### 8.8 Posts/mídia no frontend são placeholders

Não existe upload real integrado no browser.

### 8.9 `PostPreview` não corresponde diretamente ao contrato da API

Será necessária camada de adaptação/DTO de frontend.

### 8.10 Auditoria não é emitida automaticamente

Ter `audit_logs` e `AuditService.log()` não significa que os fluxos estejam auditados.

### 8.11 Provider de código ausente

Produção gera códigos de verificação/reset sem canal implementado para entregá-los.

### 8.12 Consentimento não bloqueia mídia

Não existe mecanismo de aplicação automática de autorização de imagem sobre objetos S3/posts.

### 8.13 Sem paginação na maioria das listagens

Potencial problema de escala.

### 8.14 Ranking carrega tentativas em memória

Precisa ser avaliado conforme volume esperado.

### 8.15 Concorrência em `max_attempts`

A contagem e a criação de tentativa ocorrem em transação, mas sem lock explícito/isolamento garantido para serializar submissões simultâneas por usuário/quiz. Verificar race condition.

### 8.16 `isSystemAdmin` no JWT pode ficar desatualizado

Alguns fluxos confiam no payload. O guard consulta sessão/conta, mas o efeito de revogar admin durante a validade do access token deve ser revisado.

### 8.17 Sem rate limiting

Não foi encontrado rate limiting de:

- login;
- reenvio de código;
- reset de senha.

### 8.18 Responsáveis e status

Algumas consultas de vínculos de responsável não filtram explicitamente `status='A'`. Hoje o desvínculo apaga fisicamente, mas dados inconsistentes podem causar comportamento inesperado.

### 8.19 Dados pessoais expostos a qualquer autenticado

`GET /people` e detalhe estavam disponíveis amplamente. Confirmar se usuários comuns realmente devem enxergar esses dados.

### 8.20 Consistência S3 × banco

Remoção de objeto pode ocorrer antes da atualização transacional no banco. Falhas intermediárias podem deixar inconsistência.

Também não há job de limpeza para uploads não confirmados.

### 8.21 MIME é validado por metadata

Não há inspeção real do binário/transcodificação. Não assumir que `Content-Type` informado garante conteúdo seguro.

### 8.22 DTOs × schema

Alguns DTOs não reproduzem todos os limites de nulabilidade/comprimento/intervalo do banco.

### 8.23 `updated_at`

Migration usa `ON UPDATE CURRENT_TIMESTAMP(3)`, enquanto o schema Prisma não usa necessariamente `@updatedAt`. O comportamento depende do DDL aplicado.

### 8.24 CHECK constraints

Existem no MySQL, mas o Prisma Client não representa automaticamente toda a semântica dessas CHECKs.

### 8.25 Setup de ambiente incompleto

Não havia `.env.example` consolidado nem validação centralizada de configuração.

### 8.26 Vite sem proxy/base API configurados

O frontend ainda não possui infraestrutura de URL base de API concluída.

### 8.27 `api start:prod` possivelmente divergente

Manifest apontava para algo como:

```text
node dist/main
```

mas artefatos locais observados estavam em:

```text
dist/src/main.js
```

Validar com build novo antes de deploy.

### 8.28 Docker Compose sobe apenas o banco

Não há containers de app completos, pipeline CI/CD ou deploy versionados no baseline.

### 8.29 READMEs ainda genéricos

READMEs de API/web eram majoritariamente templates do Nest/Vite.

### 8.30 Lint/bundle do frontend

`FRONTEND-QA.md` registrava anteriormente:

- erros de `react-refresh/only-export-components` em `button.tsx` e `badge.tsx`;
- warning de bundle acima de 500 kB.

**Atualização 10/12/2026:** o erro de lint foi resolvido (regra desligada só em `src/components/ui/**`). O aviso de bundle continua (~741 kB); tratar com code-splitting por rota.

### 8.31 Conflito antigo de variáveis MySQL no shell

Houve um problema de desenvolvimento em que variáveis globais no `~/.bashrc` (`MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_HOST`, `MYSQL_PORT`) sobrescreviam o ambiente esperado do projeto e afetavam Docker/Prisma. Em um novo ambiente, evite variáveis genéricas conflitantes e prefira configuração explícita do projeto.

---

## 9. Como instalar e rodar localmente

> Este procedimento é o melhor handoff possível com base no repositório inspecionado. O baseline não verificou uma instalação “do zero” completa; portanto, **confirme migration history e bootstrap do primeiro admin antes de aplicar alterações em banco existente**.

### 9.1 Pré-requisitos

Instalar:

- Git;
- Node.js 24.x (ou versão compatível confirmada pelos manifests);
- pnpm 11.22.x;
- Docker + Docker Compose;
- acesso à AWS/S3 se for testar mídia real.

### 9.2 Clonar o repositório

```bash
git clone <URL_DO_REPOSITORIO>
cd lambkin
```

### 9.3 Confirmar estado Git

```bash
git status
git branch --show-current
git log --oneline --decorate -10
```

Se houver handoff por branch específica, mudar para ela antes de seguir.

### 9.4 Instalar dependências

```bash
pnpm install
```

### 9.5 Criar/configurar `.env`

O repositório não deve conter segredos.

Configurar as variáveis listadas na seção 10.

### 9.6 Subir o MySQL

```bash
docker compose up -d db
```

Confirmar:

```bash
docker compose ps
```

Esperado no setup anterior:

```text
container: lambkin-db
MySQL: 8.4
host port: 3308
container port: 3306
database: lambkin_db
```

### 9.7 Gerar Prisma Client

```bash
pnpm --filter api exec prisma generate
```

O client gerado fica em `apps/api/generated/prisma` e é ignorado pelo Git.

### 9.8 Conferir migrations antes de aplicar

Para banco novo ou ambiente desconhecido, primeiro verificar o estado:

```bash
pnpm --filter api exec prisma migrate status
```

Existe a migration inicial `0_init`. Em banco realmente novo e depois de confirmar que o histórico está consistente, aplicar as migrations usando o fluxo Prisma apropriado do projeto (normalmente `prisma migrate deploy`). **Não aplicar cegamente `0_init` em banco que já possua as tabelas.**

### 9.9 Bootstrap de dados

Não havia seed/bootstrap versionado completo para primeira congregação + primeiro System Admin no baseline.

Portanto, antes de considerar o ambiente utilizável, será necessário:

- confirmar se existe procedimento novo no repositório;
- caso não exista, criar/documentar um bootstrap seguro;
- não reutilizar scripts de teste como seed de produção.

### 9.10 Iniciar API

```bash
pnpm --filter api start:dev
```

Padrão esperado:

```text
http://localhost:3000
```

Não existe prefixo global `/api` no baseline.

### 9.11 Iniciar frontend

Em outro terminal:

```bash
pnpm --filter web dev
```

Padrão esperado do Vite:

```text
http://localhost:5173
```

### 9.12 CORS

`WEB_ORIGIN` deve corresponder à origem do frontend. O padrão observado era:

```text
http://localhost:5173
```

A API usa CORS com credenciais.

### 9.13 Builds

```bash
pnpm --filter api build
pnpm --filter web build
```

Atenção ao entrypoint do backend de produção descrito na seção de pontos frágeis.

### 9.14 Testes

Backend/unit/E2E básicos:

```bash
pnpm --filter api test
pnpm --filter api test:e2e
```

Lint do frontend:

```bash
pnpm --filter web lint
```

Suítes de integração shell:

```bash
bash scripts/test-all.sh
```

Atenção:

- os scripts usam API real em `localhost:3000`;
- usam o container `lambkin-db`;
- executam SQL/fixtures;
- alteram dados;
- a suíte S3 manipula objetos reais;
- não rodar contra banco/bucket de produção.

### 9.15 Lint da API

Cuidado: `pnpm --filter api lint` usava ESLint com `--fix`, portanto **não é leitura somente**. Verifique diff depois de executá-lo.

---

## 10. Variáveis de ambiente necessárias

> Apenas nomes. Não registrar valores reais neste arquivo nem em commits.

### Banco / Docker / Prisma

```text
DATABASE_URL
MYSQL_ROOT_PASSWORD
MYSQL_USER
MYSQL_PASSWORD
```

Dependendo da evolução do `docker-compose.yml`, verificar se há variáveis adicionais para nome de banco/host. O baseline explicitamente registrava as quatro acima.

### Autenticação

```text
JWT_ACCESS_SECRET
AUTH_CODE_SECRET
NODE_ENV
```

### API / CORS

```text
PORT
WEB_ORIGIN
```

### AWS / S3

```text
AWS_REGION
AWS_S3_BUCKET
```

O AWS SDK resolve credenciais pela cadeia padrão. Se o ambiente usar credenciais por variáveis, nomes usuais são:

```text
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
AWS_SESSION_TOKEN
```

Alternativamente podem ser usados perfil local, IAM Role ou outro provider suportado pelo SDK.

### Variável futura recomendada para o frontend

Ainda não havia uma base URL da API consolidada no Vite. Durante a integração, criar uma variável clara, por exemplo:

```text
VITE_API_URL
```

Esse nome é recomendação de handoff, não uma variável confirmada no baseline.

---

## 11. Regras de negócio importantes que não estão óbvias no código

### 11.1 Pessoa ≠ usuário

Uma pessoa pode existir sem conta.

Isso é essencial para:

- crianças;
- membros sem acesso;
- participantes de atividades;
- responsáveis.

### 11.2 Uma conta por pessoa

`users` tem vínculo único com pessoa.

### 11.3 System Admin é flag, não role

```text
users.is_system_admin
```

É independente de:

```text
MINISTRY
ASSISTANT
GUARDIAN
LAMB
```

### 11.4 Menores de 12 anos — contato/consentimento

Para autorização de imagem:

- 12 anos ou mais: a própria pessoa pode consentir;
- abaixo de 12: responsável vinculado deve consentir.

Para criação/verificação de conta de menor, o backend também usa a relação com responsável e contato disponível conforme idade.

### 11.5 Menores de 14 anos — experiência visual

Decisão de produto posterior:

- `< 14`: Modo Jovem obrigatório;
- `>= 14`: Standard por padrão, Child opcional.

Não confundir esse corte com a regra de consentimento de 12 anos.

### 11.6 Modo Jovem não altera permissões

Nunca usar `experienceMode === CHILD` como regra de autorização.

### 11.7 Publicação pessoal × institucional

Usuário autenticado pode publicar pessoalmente.

Publicar pela congregação exige:

- System Admin; ou
- `MINISTRY`/`ASSISTANT` da mesma congregação ativa.

### 11.8 Editar/remover post

Somente:

- autor; ou
- System Admin.

### 11.9 Reações

Uma reação por usuário/post.

Tipos:

```text
HEART
CLAP
```

### 11.10 Quiz — quem cria

Pode criar:

- System Admin;
- `MINISTRY`;
- `ASSISTANT`.

Gerenciamento depende de criador/permissão e estado.

### 11.11 Quiz — estados

```text
DRAFT → ACTIVE → CLOSED
```

Sem retorno/reabertura implementados.

### 11.12 Quiz — tentativa

Para participar, conta/pessoa/congregação devem estar ativas, quiz deve estar ativo e tentativas disponíveis.

Score é do servidor.

### 11.13 Ranking

É **por quiz** no backend atual.

Não existe ranking global persistido nem conquista real “Top 5”.

### 11.14 Recitativo — criação

- System Admin pode criar informando congregação;
- `ASSISTANT` cria para sua própria congregação.

### 11.15 Recitativo — leitura

- System Admin vê todos;
- demais usuários veem a própria congregação.

### 11.16 Recitativo — edição/remoção

- criador; ou
- System Admin.

### 11.17 Auditoria

Consulta é de System Admin. Porém emissão automática dos eventos ainda precisa ser ligada.

### 11.18 Autorização de imagem não é automaticamente aplicada a posts

Não assumir que o simples fato de existir `image_authorizations` protege upload/publicação.

### 11.19 Soft delete

Muitas entidades usam `A/I` em vez de delete físico. Sempre verificar `status` antes de criar lógica nova.

### 11.20 Username

Deve ser único de forma compatível com a collation/semântica case-insensitive do banco. Evitar criar validação client-side que trate `Richard` e `richard` como contas diferentes.

### 11.21 Datas de recitativos

A API espera `YYYY-MM-DD` e faz validação de calendário/conversão UTC.

### 11.22 Mídia

A API não recebe o arquivo diretamente no fluxo normal. O browser envia para a URL assinada.

### 11.23 URLs de S3 expiram

Não persistir URL assinada como URL definitiva da mídia. Persistir/usar `storage_key`/ID e buscar acesso quando necessário.

---

## 12. Contratos HTTP existentes

### Raiz

```http
GET /
```

Retorna `Hello World!`; **não é health check completo**.

### Auth

```http
POST /auth/login
POST /auth/refresh
POST /auth/logout
POST /auth/verification/resend
POST /auth/verification/confirm
POST /auth/password/forgot
POST /auth/password/reset
GET  /auth/me
```

### Pessoas/contas/responsáveis

```http
GET    /people
POST   /people
GET    /people/:id
PATCH  /people/:id
POST   /people/:id/account
PATCH  /people/:id/account
POST   /people/:id/guardians
DELETE /people/:id/guardians/:guardianId
```

### Posts

```http
GET    /posts
POST   /posts
GET    /posts/:id
PATCH  /posts/:id
DELETE /posts/:id
POST   /posts/:id/reaction
DELETE /posts/:id/reaction
POST   /posts/:id/media
DELETE /posts/:id/media/:mediaId
```

### Mídia

```http
POST   /media/upload-url
POST   /media/confirm
GET    /media/:id/access
DELETE /media/:id
```

### Autorizações de imagem

```http
GET    /image-authorizations/:personId
POST   /image-authorizations/:personId
DELETE /image-authorizations/:personId
```

### Quizzes

```http
GET    /quizzes
POST   /quizzes
GET    /quizzes/:id
PATCH  /quizzes/:id
DELETE /quizzes/:id
PUT    /quizzes/:id/structure
PATCH  /quizzes/:id/state
POST   /quizzes/:id/attempts
GET    /quizzes/:id/my-attempts
GET    /quizzes/:id/ranking?congregationId=...
```

### Recitativos

```http
GET    /recitatives
POST   /recitatives
GET    /recitatives/:id
PATCH  /recitatives/:id
DELETE /recitatives/:id
```

### Auditoria

```http
GET /admin/audit-logs
GET /admin/audit-logs/:id
```

### Endpoints importantes que **não existiam** no baseline

Não foram encontrados controllers próprios para:

- congregações;
- CRUD independente completo de usuários;
- perfil próprio completo;
- feed agregado;
- notificações;
- ranking global;
- conquistas.

---

## 13. Modelos e regras de banco — resumo

### `congregations`

Congregação, endereço, status.

### `people`

Pessoa, papel, gênero, nascimento, contatos/endereço, congregação.

Pode existir sem conta.

### `users`

Conta, username, hash de senha, `is_system_admin`, verificação e pessoa alternativa para contato.

### `person_guardians`

Dependente ↔ responsável, parentesco/status.

### `image_authorizations`

Autorização por pessoa, versão dos termos, autor/data do consentimento.

### `posts`

Autor, congregação opcional, caption/status.

### `media`

Metadados do objeto S3, uploader, `storage_key`, MIME, tamanho.

### `post_media`

Associação ordenada post ↔ mídia.

### `post_reactions`

Uma reação por post/usuário.

### `quizzes`

Título, descrição, estado, `max_attempts`, criador.

### `quiz_questions`

Perguntas ordenadas, pontos, quiz.

### `quiz_options`

Alternativas ordenadas e correta.

### `quiz_attempts`

Tentativa, score, acertos, total, congregação registrada.

### `quiz_answers`

Resposta por pergunta/tentativa.

### `recitatives`

Nome textual, conjunto, passagem, gênero, data, congregação, criador.

### `user_sessions`

Refresh hash, validade/status.

### `user_tokens`

Verificação/reset, hash, validade, tentativas/uso.

### `audit_logs`

Ação, entidade, usuário, metadata, IP/data.

---

## 14. Enums relevantes

```text
people_role:
  MINISTRY
  ASSISTANT
  GUARDIAN
  LAMB

gender:
  MALE
  FEMALE

reaction:
  HEART
  CLAP

quiz_state:
  DRAFT
  ACTIVE
  CLOSED

recitative set:
  FIRST
  SECOND
  THIRD
  FOURTH

token type:
  EMAIL_VERIFICATION
  WHATSAPP_VERIFICATION
  PASSWORD_RESET
```

---

## 15. Fluxo Git/GitHub para continuidade

### `main`

Tratar como branch consolidada/estável.

### Branch por bloco grande

Preferir:

```text
feature/appearance-modes
feature/frontend-api-integration
chore/deploy
```

Evitar branch para cada botão/arquivo.

### Commits

Usar:

```text
feat:
fix:
chore:
docs:
test:
refactor:
```

Título em inglês.

Exemplo para a fase atual:

```text
feat: add appearance mode foundation
feat: add dark theme
feat: add child experience mode
feat: apply age-based child experience
refactor: centralize appearance tokens
test: add appearance mode coverage
```

### PR

Título em inglês:

```text
feat: add dark and child appearance modes
```

Corpo em português, com detalhes de regra e teste.

### Depois do merge

- atualizar `main` local;
- excluir branch remota/local;
- iniciar próximo bloco a partir da `main` atualizada.

### Segredos

O repositório é público/foi tratado como público no processo. Nunca versionar:

- `.env`;
- senhas;
- tokens;
- chaves AWS;
- segredo JWT;
- segredo HMAC;
- credenciais de banco.

---

## 16. Próximo passo recomendado para quem assumir

Não começar pela integração da API sem antes conferir o estado da remodelagem atual.

Sequência recomendada:

```text
1. Clonar / confirmar HEAD e alterações locais        ✔ 10/12
2. Fazer build/lint/test baseline                     ✔ web (build + lint)
3. Subir MySQL/API/web
4. Confirmar migration + S3
5. Inspecionar theme.css e AppLayout atuais           ✔ 10/12
6. Implementar AppearanceProvider/tokens              ✔ 10/12 (azul)
7. Remodelar ApplicationShell                         ← próximo
8. Remodelar Feed
9. Validar Standard 14+
10. Implementar/validar Dark
11. Implementar/validar Child
12. Expandir redesign para módulos restantes
13. Alinhar UI ↔ API
14. Integrar autenticação/API/S3
15. Remover mocks
16. Implementar providers de auth/auditoria pendentes
17. E2E/CI/deploy
```

### O que NÃO fazer imediatamente

- não reescrever o backend do zero;
- não criar microserviços sem necessidade;
- não duplicar páginas para Child;
- não produzir dezenas de novas ilustrações antes de existir necessidade concreta;
- não apagar mocks antes de cada tela ter contrato real definido;
- não assumir que UI e API já possuem o mesmo formato;
- não aplicar a migration inicial cegamente em banco existente;
- não usar scripts shell de integração como seed de produção.

---

## 17. Definição prática de “V1 concluída”

A primeira versão utilizável pode ser considerada concluída quando:

- remodelagem visual estiver aplicada e responsiva;
- Standard Light/Dark estiver consistente;
- Modo Jovem estiver funcional conforme regra de idade;
- login/sessão/refresh/logout forem reais no frontend;
- rotas forem protegidas;
- permissões forem respeitadas;
- feed/posts forem persistidos pela API;
- mídia fizer upload/acesso real via S3;
- quizzes usarem estrutura/tentativas reais;
- ranking refletir a regra final de produto;
- recitativos forem persistidos;
- perfil/conta tiverem os contratos necessários;
- mocks forem removidos dos fluxos de produção;
- códigos de verificação/reset tiverem canal de entrega;
- auditoria estiver ligada aos eventos definidos;
- principais fluxos tiverem E2E;
- banco/migrations/bootstrap forem reproduzíveis;
- deploy estiver documentado e testado.

---

## 18. Observação final para manutenção

O maior risco ao assumir o Lambkin é interpretar o frontend visual como se ele já representasse fielmente o backend. **Não representa.** A aplicação foi deliberadamente construída primeiro como experiência navegável em mocks e, por isso, existe uma lista conhecida de divergências entre telas e contratos HTTP.

O segundo maior risco é confundir decisões recentes de design com implementação concluída. A fundação de Light/Dark e Modo Jovem existe desde 10/12/2026 (identidade azul), mas as telas ainda não foram remodeladas para usá-la por completo.

O terceiro risco é tratar funcionalidades “existentes no backend” como certificadas em produção. O levantamento de referência foi estático. Ao assumir o projeto, estabeleça imediatamente um baseline executável: banco, migrations, API, S3, testes, build do frontend e estado Git.

Com esses três cuidados, o projeto já possui boa parte do domínio, schema, endpoints, telas e fluxos necessários para continuar sem reconstrução.
