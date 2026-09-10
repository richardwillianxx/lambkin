import {
  BookOpen,
  ClipboardList,
  FileClock,
  ShieldCheck,
  Trophy,
  UserCog,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

import { Card, CardContent } from "@/components/ui/card";

const sections = [
  {
    title: "Pessoas",
    description: "Cadastros, membros e responsáveis.",
    icon: Users,
    to: "/admin/people",
  },
  {
    title: "Usuários",
    description: "Contas, acessos e permissões.",
    icon: UserCog,
    to: "/admin/users",
  },
  {
    title: "Autorizações de imagem",
    description: "Controle do uso de imagem dos membros.",
    icon: ShieldCheck,
    to: "/admin/image-authorizations",
  },
  {
    title: "Quizzes",
    description: "Criação e gerenciamento dos quizzes.",
    icon: Trophy,
    to: "/quizzes",
  },
  {
    title: "Recitativos",
    description: "Agenda e gerenciamento dos recitativos.",
    icon: BookOpen,
    to: "/recitatives",
  },
  {
    title: "Auditoria",
    description: "Histórico das principais ações do sistema.",
    icon: FileClock,
    to: "/admin/audit",
  },
];

export function AdministrationPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <header className="mb-9">
        <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <ClipboardList className="size-5" />
        </div>

        <h1 className="text-3xl font-semibold tracking-tight">Administração</h1>

        <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          Gerencie pessoas, permissões e os principais recursos da plataforma.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sections.map((section) => {
          const Icon = section.icon;

          return (
            <Link key={section.title} to={section.to}>
              <Card className="h-full border-border/80 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[var(--shadow-card-hover)]">
                <CardContent className="p-6">
                  <div className="flex size-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                    <Icon className="size-5" />
                  </div>

                  <h2 className="mt-5 font-semibold">{section.title}</h2>

                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {section.description}
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
