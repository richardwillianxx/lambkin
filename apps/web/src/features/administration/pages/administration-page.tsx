import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import { adminNavigation } from "@/app/layouts/navigation";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccounts, usePeople } from "@/features/people/api";
import { useCongregations } from "@/features/congregations/api";

const descriptions: Record<string, string> = {
  "/admin/people": "Cadastro de membros, responsáveis e contas de acesso.",
  "/admin/users": "Contas de login: status, verificação e permissões.",
  "/admin/congregations": "Congregações ativas e seus endereços.",
  "/admin/image-authorizations": "Quem autorizou o uso de imagem.",
  "/admin/audit": "Histórico das ações importantes no sistema.",
};

export function AdministrationPage() {
  const people = usePeople({ status: "A" });
  const accounts = useAccounts();
  const congregations = useCongregations();

  const pendingVerification =
    accounts.data?.filter(
      (account) =>
        account.status === "A" &&
        !account.email_verified_at &&
        !account.whatsapp_verified_at,
    ).length ?? 0;

  const stats = [
    { label: "Pessoas ativas", value: people.data?.length },
    { label: "Contas", value: accounts.data?.length },
    {
      label: "Aguardando verificação",
      value: accounts.data ? pendingVerification : undefined,
    },
    {
      label: "Congregações",
      value: congregations.data?.filter((item) => item.status === "A").length,
    },
  ];

  return (
    <PageContainer size="wide">
      <PageHeader
        eyebrow="Administração"
        title="Visão geral"
        description="Gerencie pessoas, contas e congregações."
      />

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="border-border/80 py-0 shadow-[var(--shadow-card)]"
          >
            <CardContent className="p-5">
              {stat.value === undefined ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <p className="text-3xl font-semibold tabular-nums">
                  {stat.value}
                </p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {adminNavigation
          .filter((item) => item.to !== "/admin")
          .map((item) => (
            <Link key={item.to} to={item.to}>
              <Card className="border-border/80 py-0 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)]">
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="flex size-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                    <item.icon className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{item.label}</p>
                    <p className="text-sm text-muted-foreground">
                      {descriptions[item.to]}
                    </p>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          ))}
      </div>
    </PageContainer>
  );
}
