import { ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/shared/empty-state";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { SearchInput } from "@/components/shared/search-input";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePeople } from "@/features/people/api";
import { formatDate } from "@/lib/format";

type Filter = "all" | "authorized" | "missing";

/**
 * Consulta administrativa. Quem autoriza é a própria pessoa (12+) ou o
 * responsável, pelo próprio perfil; o admin só acompanha.
 */
export function ImageAuthorizationsPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("missing");
  const people = usePeople({ search: search || undefined, status: "A" });

  const list = useMemo(() => {
    const data = people.data ?? [];
    if (filter === "authorized")
      return data.filter((p) => p.imageAuthorization.status === "AUTHORIZED");
    if (filter === "missing")
      return data.filter((p) => p.imageAuthorization.status !== "AUTHORIZED");
    return data;
  }, [people.data, filter]);

  return (
    <PageContainer size="wide">
      <PageHeader
        backTo="/admin"
        backLabel="Administração"
        title="Autorizações de imagem"
        description="A autorização é dada pela própria pessoa (a partir de 12 anos) ou pelo responsável, no perfil de cada um."
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Buscar pessoa"
          />
        </div>
        <div className="flex gap-2">
          {(
            [
              ["missing", "Sem autorização"],
              ["authorized", "Autorizadas"],
              ["all", "Todas"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant={filter === value ? "default" : "ghost"}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {people.isPending ? (
        <ListSkeleton />
      ) : people.isError ? (
        <QueryError error={people.error} onRetry={() => people.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState
          title="Nada por aqui"
          description="Nenhuma pessoa corresponde ao filtro."
        />
      ) : (
        <Card className="border-border/80 py-0 shadow-[var(--shadow-card)]">
          <CardContent className="p-2">
            <ul>
              {list.map((person) => (
                <li key={person.id}>
                  <Link
                    to={`/admin/people/${person.id}`}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-muted"
                  >
                    <UserAvatar name={person.full_name} seed={person.id} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {person.full_name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {person.age} anos ·{" "}
                        {person.age < 12
                          ? "autoriza: responsável"
                          : "autoriza: a própria pessoa"}
                      </p>
                    </div>
                    <StatusBadge
                      tone={
                        person.imageAuthorization.status === "AUTHORIZED"
                          ? "success"
                          : "neutral"
                      }
                    >
                      {person.imageAuthorization.status === "AUTHORIZED"
                        ? `Autorizado em ${formatDate(person.imageAuthorization.acceptedAt)}`
                        : "Não autorizado"}
                    </StatusBadge>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </PageContainer>
  );
}
