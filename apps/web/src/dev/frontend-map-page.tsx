import { Link } from "react-router-dom";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { mockPosts } from "@/mocks/posts";
import { mockPeople, mockUsers, mockImageAuthorizations } from "@/mocks/admin";
import { mockQuizzes, mockRecitatives } from "@/mocks/visual-flows";

const post = `/posts/${mockPosts[0].id}`;
const quiz = `/quizzes/${mockQuizzes[0].id}`;
const recitative = `/recitatives/${mockRecitatives[0].id}`;
const person = `/admin/people/${mockPeople[0].id}`;
const user = `/admin/users/${mockUsers[0].id}`;
const authorization = `/admin/image-authorizations/${mockImageAuthorizations[0].id}`;
const groups: [string, [string, string][]][] = [
  [
    "Auth",
    [
      ["Login", "/login"],
      ["Recuperar senha", "/auth/forgot-password"],
      ["Verificar código", "/auth/verify-code"],
      ["Redefinir senha", "/auth/reset-password"],
      ["Senha alterada", "/auth/password-success"],
    ],
  ],
  ["Feed", [["Início", "/feed"]]],
  [
    "Posts",
    [
      ["Publicações", "/posts"],
      ["Nova publicação", "/posts/new"],
      ["Detalhes", post],
      ["Editar", `${post}/edit`],
    ],
  ],
  [
    "Quiz",
    [
      ["Quizzes", "/quizzes"],
      ["Novo quiz", "/quizzes/new"],
      ["Novas perguntas", "/quizzes/new/questions"],
      ["Detalhes", quiz],
      ["Editar", `${quiz}/edit`],
      ["Perguntas", `${quiz}/questions`],
      ["Participar", `${quiz}/play`],
      ["Resultado", `${quiz}/result`],
      ["Concluído", `${quiz}/completed`],
    ],
  ],
  [
    "Ranking",
    [
      ["Ranking", "/ranking"],
      ["Conquista", "/achievement"],
    ],
  ],
  [
    "Recitativos",
    [
      ["Agenda", "/recitatives"],
      ["Novo recitativo", "/recitatives/new"],
      ["Detalhes", recitative],
      ["Editar", `${recitative}/edit`],
    ],
  ],
  [
    "Perfil",
    [
      ["Perfil", "/profile"],
      ["Editar", "/profile/edit"],
      ["Alterar senha", "/profile/password"],
    ],
  ],
  ["Admin", [["Administração", "/admin"]]],
  [
    "Pessoas",
    [
      ["Lista", "/admin/people"],
      ["Nova pessoa", "/admin/people/new"],
      ["Detalhes", person],
      ["Editar", `${person}/edit`],
    ],
  ],
  [
    "Usuários",
    [
      ["Lista", "/admin/users"],
      ["Nova conta", "/admin/users/new"],
      ["Detalhes", user],
      ["Editar", `${user}/edit`],
    ],
  ],
  [
    "Autorizações",
    [
      ["Lista", "/admin/image-authorizations"],
      ["Nova autorização", "/admin/image-authorizations/new"],
      ["Detalhes", authorization],
      ["Editar", `${authorization}/edit`],
    ],
  ],
  ["Auditoria", [["Histórico", "/admin/audit"]]],
  [
    "Estados especiais",
    [
      ["Onboarding", "/onboarding"],
      ["Carregando", "/loading"],
      ["Acesso restrito", "/403"],
      ["Página não encontrada", "/pagina-inexistente"],
      ["Design system", "/design-system"],
    ],
  ],
];

export function FrontendMapPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <Button asChild variant="outline">
        <Link to="/feed">Voltar ao início</Link>
      </Button>
      <h1 className="text-3xl font-semibold">Mapa do frontend</h1>
      <p className="text-sm text-muted-foreground">
        QA temporário, disponível somente em desenvolvimento. Ações simuladas
        não persistem dados.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map(([title, links]) => (
          <Card key={title}>
            <CardContent className="space-y-3 p-5">
              <h2 className="font-semibold">{title}</h2>
              <ul className="space-y-2">
                {links.map(([label, to]) => (
                  <li key={to}>
                    <Link
                      className="text-sm text-primary hover:underline"
                      to={to}
                    >
                      {label}
                      <span className="block text-xs text-muted-foreground">
                        {to}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
      <section aria-label="Demonstração de estado vazio">
        <EmptyState
          title="Nenhum item para exibir"
          description="Demonstração do estado vazio com a ilustração oficial do Lambkin."
          action={
            <Button asChild variant="outline">
              <Link to="/feed">Voltar ao início</Link>
            </Button>
          }
        />
      </section>
    </main>
  );
}
