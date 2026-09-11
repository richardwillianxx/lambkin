# Navegação e interações mock — Lambkin

Implementação visual sem API, autenticação real ou RTK Query. Os componentes, a identidade visual e `src/mocks` foram preservados. As ações usam Sonner e estado local; não há persistência dos cadastros.

## Rotas

O router usa `:postId`, `:quizId`, `:recitativeId`, `:personId`, `:userId` e `:authorizationId`. Não há IDs literais nos paths. Detalhes e edição resolvem os registros mock pelo parâmetro e mostram o estado 404 para IDs desconhecidos.

| Área                          | Rotas                                                                                                                                                                                                             |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feed                          | `/` → `/feed`                                                                                                                                                                                                     |
| Posts                         | `/posts`, `/posts/new`, `/posts/:postId`, `/posts/:postId/edit`                                                                                                                                                   |
| Quiz                          | `/quizzes`, `/quizzes/new`, `/quizzes/new/questions`, `/quizzes/:quizId`, `/quizzes/:quizId/edit`, `/quizzes/:quizId/questions`, `/quizzes/:quizId/play`, `/quizzes/:quizId/result`, `/quizzes/:quizId/completed` |
| Ranking                       | `/ranking`, `/achievement`                                                                                                                                                                                        |
| Recitativos                   | `/recitatives`, `/recitatives/new`, `/recitatives/:recitativeId`, `/recitatives/:recitativeId/edit`                                                                                                               |
| Perfil                        | `/profile`, `/profile/edit`, `/profile/password`                                                                                                                                                                  |
| Administração                 | `/admin`, `/admin/audit`                                                                                                                                                                                          |
| Pessoas                       | `/admin/people`, `/admin/people/new`, `/admin/people/:personId`, `/admin/people/:personId/edit`                                                                                                                   |
| Usuários                      | `/admin/users`, `/admin/users/new`, `/admin/users/:userId`, `/admin/users/:userId/edit`                                                                                                                           |
| Autorizações                  | `/admin/image-authorizations`, `/admin/image-authorizations/new`, `/admin/image-authorizations/:authorizationId`, `/admin/image-authorizations/:authorizationId/edit`                                             |
| Auth                          | `/login`, `/auth/forgot-password`, `/auth/verify-code`, `/auth/reset-password`, `/auth/password-success`                                                                                                          |
| Estados e demonstração        | `/onboarding`, `/loading`, `/403`, `/design-system`, wildcard `*`                                                                                                                                                 |
| QA somente em desenvolvimento | `/dev/frontend-map`                                                                                                                                                                                               |

## Ações ligadas

- Listas → criação, detalhes e edição do registro selecionado. Voltar e cancelar apontam para o contexto pedido na spec.
- Quiz: filtros locais, gerenciamento visual de perguntas e alternativas, seleção da resposta correta, confirmação para ativar/encerrar/remover pergunta e feedback de salvamento. A participação usa três perguntas de demonstração, preserva respostas ao voltar e leva à conclusão e ao resultado correspondente via estado do React Router.
- Posts: ação “Ver publicação” separada dos botões internos, reação local, busca e filtro de mídia, visualizador, exclusão confirmada, adição/remoção visual de mídia e feedback para publicar/salvar. Comentários removidos do tipo, card e mocks.
- Pessoas: busca, formulário, diálogo de responsáveis reutilizado no cadastro e nos detalhes, vínculo local e remoção confirmada.
- Usuários: busca, edição, feedback para redefinir acesso e confirmação para inativar.
- Recitativos: abas locais, navegação por item, formulário e cancelamento confirmado.
- Autorizações: busca, criação, detalhes e edição da autorização selecionada.
- Perfil: edição e senha com navegação de retorno e feedback temporário.
- Feed: quiz existente, detalhes das publicações, recitativo contextual e ranking. Links contextuais também acessíveis no mobile.
- O diálogo de saída fica fora do dropdown, com abertura controlada, para manter o menu utilizável após cancelar.
- Sidebar, bottom navigation e cards administrativos conferidos. Menu do usuário disponível no desktop e mobile; saída com confirmação e retorno ao login. Notificações com toast.
- Auth: recuperação completa, reenvio simulado, entrada visual → onboarding → feed. WhatsApp fornece feedback de demonstração.
- Ranking: seleção local da aba, conquista alcançável e feedback para compartilhar.

## Limites intencionais

- Os oito botões de demonstração em `/design-system` podem permanecer sem ação, conforme a spec. Nenhum botão principal das demais telas ficou sem navegação, ação local ou diálogo.
- Salvamentos, exclusões administrativas, ativação/encerramento, senha, notificações e compartilhamento são simulações. Os dados não são enviados ou persistidos.
- As mídias são placeholders selecionáveis. Nenhum upload é realizado.
- As duas abas do ranking demonstram a seleção usando o mesmo conjunto mock. “Meus resultados” e “Finalizados” usam os quizzes finalizados existentes. “Realizados” informa a ausência de recitativos realizados nos mocks.
- `/loading` permanece uma prévia estática do estado de carregamento.
- O mapa é carregado por uma rota lazy condicionada a `import.meta.env.DEV`, com acesso pelo menu do usuário em desenvolvimento. Seu conteúdo não integra o bundle de produção.

## Validação

- Prettier executado em `src/**/*.{ts,tsx,css}`.
- `pnpm build` executado em `apps/web`: sucesso; TypeScript sem erros. Aviso não bloqueante de bundle JavaScript acima de 500 kB.
- Auditoria sintática de todos os `<Button>` e `<button>` em `src/app` e `src/features`: 60 de navegação, 36 ações diretas, 12 controles de diálogos/menus e 8 demonstrações; nenhum botão sem classificação.
- ESLint em `src/app`, `src/features`, `src/dev`, `src/mocks` e no `ConfirmDialog` alterado: sucesso.
- O lint global identifica dois erros preexistentes de `react-refresh/only-export-components` em `src/components/ui/button.tsx` e `src/components/ui/badge.tsx`. Esses arquivos não foram alterados.

- Chrome/Playwright: 48 links do mapa e 16 rotas adicionais com IDs distintos de `1`; fluxos de posts, mídia, quiz, responsáveis, usuários, recitativos, autorizações, recuperação de senha, perfil, menu desktop/mobile, bottom navigation, cards administrativos e saída aprovados. Nenhum erro de execução ou console.
- Build servido em modo preview: `/dev/frontend-map` exibe 404 e o menu não contém o mapa.
- IDs desconhecidos: 12 verificações de detalhes/edição nos seis grupos exibiram 404.
- `git diff --check`: sucesso.

## Arquivos alterados e criados

- [src/app/layouts/components/app-sidebar.tsx](src/app/layouts/components/app-sidebar.tsx)
- [src/app/layouts/components/mobile-header.tsx](src/app/layouts/components/mobile-header.tsx)
- [src/app/layouts/components/user-menu.tsx](src/app/layouts/components/user-menu.tsx)
- [src/app/router/index.tsx](src/app/router/index.tsx)
- [src/components/shared/confirm-dialog.tsx](src/components/shared/confirm-dialog.tsx)
- [src/dev/frontend-map-page.tsx](src/dev/frontend-map-page.tsx)
- [src/features/administration/pages/audit-page.tsx](src/features/administration/pages/audit-page.tsx)
- [src/features/administration/pages/user-details-page.tsx](src/features/administration/pages/user-details-page.tsx)
- [src/features/administration/pages/user-form-page.tsx](src/features/administration/pages/user-form-page.tsx)
- [src/features/administration/pages/users-page.tsx](src/features/administration/pages/users-page.tsx)
- [src/features/auth/pages/login-page.tsx](src/features/auth/pages/login-page.tsx)
- [src/features/auth/pages/verification-code-page.tsx](src/features/auth/pages/verification-code-page.tsx)
- [src/features/feed/pages/feed-page.tsx](src/features/feed/pages/feed-page.tsx)
- [src/features/image-authorizations/pages/image-authorization-details-page.tsx](src/features/image-authorizations/pages/image-authorization-details-page.tsx)
- [src/features/image-authorizations/pages/image-authorization-form-page.tsx](src/features/image-authorizations/pages/image-authorization-form-page.tsx)
- [src/features/image-authorizations/pages/image-authorizations-page.tsx](src/features/image-authorizations/pages/image-authorizations-page.tsx)
- [src/features/media/components/media-viewer-dialog.tsx](src/features/media/components/media-viewer-dialog.tsx)
- [src/features/people/components/guardian-dialog.tsx](src/features/people/components/guardian-dialog.tsx)
- [src/features/people/pages/people-page.tsx](src/features/people/pages/people-page.tsx)
- [src/features/people/pages/person-details-page.tsx](src/features/people/pages/person-details-page.tsx)
- [src/features/people/pages/person-form-page.tsx](src/features/people/pages/person-form-page.tsx)
- [src/features/posts/components/post-card.tsx](src/features/posts/components/post-card.tsx)
- [src/features/posts/pages/edit-post-page.tsx](src/features/posts/pages/edit-post-page.tsx)
- [src/features/posts/pages/new-post-page.tsx](src/features/posts/pages/new-post-page.tsx)
- [src/features/posts/pages/post-details-page.tsx](src/features/posts/pages/post-details-page.tsx)
- [src/features/posts/pages/posts-page.tsx](src/features/posts/pages/posts-page.tsx)
- [src/features/posts/types/post.ts](src/features/posts/types/post.ts)
- [src/features/profile/pages/change-password-page.tsx](src/features/profile/pages/change-password-page.tsx)
- [src/features/profile/pages/edit-profile-page.tsx](src/features/profile/pages/edit-profile-page.tsx)
- [src/features/profile/pages/profile-page.tsx](src/features/profile/pages/profile-page.tsx)
- [src/features/quizzes/pages/quiz-completed-page.tsx](src/features/quizzes/pages/quiz-completed-page.tsx)
- [src/features/quizzes/pages/quiz-details-page.tsx](src/features/quizzes/pages/quiz-details-page.tsx)
- [src/features/quizzes/pages/quiz-form-page.tsx](src/features/quizzes/pages/quiz-form-page.tsx)
- [src/features/quizzes/pages/quiz-play-page.tsx](src/features/quizzes/pages/quiz-play-page.tsx)
- [src/features/quizzes/pages/quiz-questions-page.tsx](src/features/quizzes/pages/quiz-questions-page.tsx)
- [src/features/quizzes/pages/quiz-result-page.tsx](src/features/quizzes/pages/quiz-result-page.tsx)
- [src/features/quizzes/pages/quizzes-page.tsx](src/features/quizzes/pages/quizzes-page.tsx)
- [src/features/ranking/pages/achievement-page.tsx](src/features/ranking/pages/achievement-page.tsx)
- [src/features/ranking/pages/ranking-page.tsx](src/features/ranking/pages/ranking-page.tsx)
- [src/features/recitatives/pages/recitative-details-page.tsx](src/features/recitatives/pages/recitative-details-page.tsx)
- [src/features/recitatives/pages/recitative-form-page.tsx](src/features/recitatives/pages/recitative-form-page.tsx)
- [src/features/recitatives/pages/recitatives-page.tsx](src/features/recitatives/pages/recitatives-page.tsx)
- [src/mocks/admin.ts](src/mocks/admin.ts)
- [src/mocks/posts.ts](src/mocks/posts.ts)
- [src/mocks/visual-flows.ts](src/mocks/visual-flows.ts)
- [FRONTEND-QA.md](FRONTEND-QA.md) — este relatório.
