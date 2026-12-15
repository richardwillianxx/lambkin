import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/shared/empty-state";
import { NativeSelect } from "@/components/shared/native-select";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { SearchInput } from "@/components/shared/search-input";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Card, CardContent } from "@/components/ui/card";
import { useAccountsPage } from "@/features/people/api";
import type { RecordStatus } from "@/lib/api/types";
import { formatRelative, roleLabels } from "@/lib/format";

export function UsersPage() {
  const [search, setSearchState] = useState("");
  const [status, setStatusState] = useState<RecordStatus | "">("");
  const [page, setPage] = useState(1);
  const accounts = useAccountsPage(
    { search: search || undefined, status: status || undefined },
    page,
  );

  // Mudou o filtro: volta para a primeira página.
  const setSearch = (value: string) => {
    setSearchState(value);
    setPage(1);
  };
  const setStatus = (value: RecordStatus | "") => {
    setStatusState(value);
    setPage(1);
  };

  return (
    <PageContainer size="wide">
      <PageHeader
        backTo="/admin"
        backLabel="Administração"
        title="Contas"
        description="Para criar uma conta, abra o cadastro da pessoa em Pessoas."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_180px]">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por usuário ou nome"
        />
        <NativeSelect
          aria-label="Situação"
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as RecordStatus | "")
          }
        >
          <option value="">Todas</option>
          <option value="A">Ativas</option>
          <option value="I">Inativas</option>
        </NativeSelect>
      </div>

      {accounts.isPending ? (
        <ListSkeleton />
      ) : accounts.isError ? (
        <QueryError error={accounts.error} onRetry={() => accounts.refetch()} />
      ) : accounts.data.items.length === 0 ? (
        <EmptyState
          title="Nenhuma conta encontrada"
          description="Ajuste a busca ou os filtros."
        />
      ) : (
        <Card className="border-border/80 py-0 shadow-[var(--shadow-card)]">
          <CardContent className="p-2">
            <ul>
              {accounts.data.items.map((account) => {
                const verified =
                  account.email_verified_at || account.whatsapp_verified_at;
                return (
                  <li key={account.id}>
                    <Link
                      to={`/admin/people/${account.person_id}`}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted"
                    >
                      <UserAvatar
                        name={account.person.full_name}
                        seed={account.person_id}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          @{account.username}{" "}
                          <span className="font-normal text-muted-foreground">
                            · {account.person.full_name}
                          </span>
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {roleLabels[account.person.role]} ·{" "}
                          {account.person.congregations.name}
                          {account.lastSeenAt &&
                            ` · ativo ${formatRelative(account.lastSeenAt).toLowerCase()}`}
                        </p>
                      </div>
                      <div className="hidden flex-wrap justify-end gap-1.5 sm:flex">
                        {account.is_system_admin && (
                          <StatusBadge tone="warning">Admin</StatusBadge>
                        )}
                        {!verified && (
                          <StatusBadge tone="warning">
                            Não verificada
                          </StatusBadge>
                        )}
                        <StatusBadge
                          tone={account.status === "A" ? "success" : "danger"}
                        >
                          {account.status === "A" ? "Ativa" : "Inativa"}
                        </StatusBadge>
                      </div>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
      {accounts.data && accounts.data.total > 0 && (
        <PaginationBar
          page={accounts.data.page}
          totalPages={accounts.data.totalPages}
          total={accounts.data.total}
          noun={["conta", "contas"]}
          onPageChange={setPage}
        />
      )}
    </PageContainer>
  );
}
