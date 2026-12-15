import { Link } from "react-router-dom";

import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Mapa das telas (só em desenvolvimento). Rotas com :id usam o id 1;
 * se não existir no seu banco, a tela mostra o estado de "não encontrado".
 */
const groups: [string, [string, string][]][] = [
  [
    "Acesso",
    [
      ["Login", "/login"],
      ["Recuperar senha", "/auth/forgot-password"],
      ["Senha alterada", "/auth/password-success"],
      ["Boas-vindas", "/onboarding"],
    ],
  ],
  [
    "Comunidade",
    [
      ["Início", "/feed"],
      ["Publicações", "/posts"],
      ["Nova publicação", "/posts/new"],
      ["Publicação #1", "/posts/1"],
    ],
  ],
  [
    "Quiz",
    [
      ["Quizzes", "/quizzes"],
      ["Novo quiz", "/quizzes/new"],
      ["Quiz #1", "/quizzes/1"],
      ["Ranking", "/ranking"],
    ],
  ],
  [
    "Recitativos",
    [
      ["Agenda", "/recitatives"],
      ["Novo", "/recitatives/new"],
      ["Recitativo #1", "/recitatives/1"],
    ],
  ],
  [
    "Perfil",
    [
      ["Meu perfil", "/profile"],
      ["Editar contatos", "/profile/edit"],
      ["Alterar senha", "/profile/password"],
    ],
  ],
  [
    "Administração",
    [
      ["Visão geral", "/admin"],
      ["Pessoas", "/admin/people"],
      ["Nova pessoa", "/admin/people/new"],
      ["Contas", "/admin/users"],
      ["Congregações", "/admin/congregations"],
      ["Autorizações", "/admin/image-authorizations"],
      ["Auditoria", "/admin/audit"],
    ],
  ],
  [
    "Estados",
    [
      ["403", "/403"],
      ["404", "/nao-existe"],
      ["Design system", "/design-system"],
    ],
  ],
];

export function FrontendMapPage() {
  return (
    <PageContainer size="wide">
      <PageHeader
        eyebrow="Desenvolvimento"
        title="Mapa do frontend"
        description="Atalhos para todas as telas."
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {groups.map(([title, links]) => (
          <Card
            key={title}
            className="border-border/80 shadow-[var(--shadow-card)]"
          >
            <CardContent>
              <h2 className="mb-3 font-semibold">{title}</h2>
              <ul className="space-y-1.5">
                {links.map(([label, to]) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className="text-sm text-primary hover:underline"
                    >
                      {label}{" "}
                      <span className="text-muted-foreground">{to}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}
