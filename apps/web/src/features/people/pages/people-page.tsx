import { ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/shared/empty-state";
import { NativeSelect } from "@/components/shared/native-select";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { SearchInput } from "@/components/shared/search-input";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCongregations } from "@/features/congregations/api";
import { usePeople, type PeopleFilters } from "@/features/people/api";
import type { PersonRole, RecordStatus } from "@/lib/api/types";
import { roleLabels } from "@/lib/format";

export function PeoplePage() {
  const [filters, setFilters] = useState<PeopleFilters>({ status: "A" });
  const people = usePeople(filters);
  const congregations = useCongregations();

  return (
    <PageContainer size="wide">
      <PageHeader
        backTo="/admin"
        backLabel="Administração"
        title="Pessoas"
        description="Membros cadastrados. Uma pessoa pode existir sem conta de acesso."
        actions={
          <Button asChild>
            <Link to="/admin/people/new">
              <Plus className="size-4" />
              Nova pessoa
            </Link>
          </Button>
        }
      />

      <div className="mb-5 grid gap-3 md:grid-cols-[1fr_200px_180px_150px]">
        <SearchInput
          value={filters.search ?? ""}
          onChange={(search) =>
            setFilters((current) => ({
              ...current,
              search: search || undefined,
            }))
          }
          placeholder="Buscar por nome, e-mail ou usuário"
        />
        <NativeSelect
          aria-label="Congregação"
          value={filters.congregationId ?? ""}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              congregationId: event.target.value
                ? Number(event.target.value)
                : undefined,
            }))
          }
        >
          <option value="">Todas as congregações</option>
          {congregations.data?.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Função"
          value={filters.role ?? ""}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              role: (event.target.value || undefined) as PersonRole | undefined,
            }))
          }
        >
          <option value="">Todas as funções</option>
          {Object.entries(roleLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Situação"
          value={filters.status ?? ""}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              status: (event.target.value || undefined) as
                RecordStatus | undefined,
            }))
          }
        >
          <option value="A">Ativas</option>
          <option value="I">Inativas</option>
          <option value="">Todas</option>
        </NativeSelect>
      </div>

      {people.isPending ? (
        <ListSkeleton />
      ) : people.isError ? (
        <QueryError error={people.error} onRetry={() => people.refetch()} />
      ) : people.data.length === 0 ? (
        <EmptyState
          title="Ninguém encontrado"
          description="Ajuste os filtros ou cadastre uma nova pessoa."
        />
      ) : (
        <Card className="border-border/80 py-0 shadow-[var(--shadow-card)]">
          <CardContent className="p-2">
            <ul>
              {people.data.map((person) => (
                <li key={person.id}>
                  <Link
                    to={`/admin/people/${person.id}`}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted"
                  >
                    <UserAvatar name={person.full_name} seed={person.id} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {person.full_name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {roleLabels[person.role]} · {person.age} anos ·{" "}
                        {person.congregations.name}
                      </p>
                    </div>
                    <div className="hidden flex-wrap justify-end gap-1.5 sm:flex">
                      {person.account ? (
                        <StatusBadge
                          tone={
                            person.account.status === "A"
                              ? "primary"
                              : "neutral"
                          }
                        >
                          @{person.account.username}
                        </StatusBadge>
                      ) : (
                        <StatusBadge>Sem conta</StatusBadge>
                      )}
                      {person.status === "I" && (
                        <StatusBadge tone="danger">Inativa</StatusBadge>
                      )}
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      {people.data && (
        <p className="mt-3 text-xs text-muted-foreground">
          {people.data.length} pessoa(s)
        </p>
      )}
    </PageContainer>
  );
}
