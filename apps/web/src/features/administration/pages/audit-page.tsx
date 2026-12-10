import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { NativeSelect } from "@/components/shared/native-select";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuditLogs, type AuditFilters } from "@/features/administration/api";
import {
  auditActionLabels,
  auditEntityLabels,
} from "@/features/administration/audit-labels";
import { formatDateTime } from "@/lib/format";

export function AuditPage() {
  const [filters, setFilters] = useState<AuditFilters>({ page: 1, limit: 25 });
  const logs = useAuditLogs(filters);

  function setFilter(patch: Partial<AuditFilters>) {
    setFilters((current) => ({ ...current, ...patch, page: patch.page ?? 1 }));
  }

  return (
    <PageContainer size="wide">
      <PageHeader
        backTo="/admin"
        backLabel="Administração"
        title="Auditoria"
        description="Registro automático das ações importantes. Senhas e códigos nunca são gravados."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-4">
        <NativeSelect
          aria-label="Ação"
          value={filters.action ?? ""}
          onChange={(event) =>
            setFilter({ action: event.target.value || undefined })
          }
          className="sm:col-span-2"
        >
          <option value="">Todas as ações</option>
          {Object.entries(auditActionLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
        <Input
          type="date"
          aria-label="De"
          value={filters.from?.slice(0, 10) ?? ""}
          onChange={(event) =>
            setFilter({
              from: event.target.value
                ? `${event.target.value}T00:00:00`
                : undefined,
            })
          }
        />
        <Input
          type="date"
          aria-label="Até"
          value={filters.to?.slice(0, 10) ?? ""}
          onChange={(event) =>
            setFilter({
              to: event.target.value
                ? `${event.target.value}T23:59:59`
                : undefined,
            })
          }
        />
      </div>

      {logs.isPending ? (
        <ListSkeleton rows={6} />
      ) : logs.isError ? (
        <QueryError error={logs.error} onRetry={() => logs.refetch()} />
      ) : logs.data.items.length === 0 ? (
        <EmptyState
          title="Nenhum registro"
          description="Nenhuma ação corresponde aos filtros."
        />
      ) : (
        <>
          <Card className="border-border/80 py-0 shadow-[var(--shadow-card)]">
            <CardContent className="p-0">
              <ul className="divide-y divide-border">
                {logs.data.items.map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {auditActionLabels[log.action] ?? log.action}
                        {log.entity_type && (
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            ·{" "}
                            {auditEntityLabels[log.entity_type] ??
                              log.entity_type}
                            {log.entity_id ? ` #${log.entity_id}` : ""}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {log.users
                          ? `${log.users.person.preferred_name} (@${log.users.username})`
                          : "Sistema / anônimo"}
                        {log.ip_address && ` · IP ${log.ip_address}`}
                      </p>
                    </div>
                    <time className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {formatDateTime(log.created_at)}
                    </time>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {logs.data.total} registro(s) · página {logs.data.page} de{" "}
              {Math.max(1, logs.data.totalPages)}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={logs.data.page <= 1}
                onClick={() => setFilter({ page: logs.data.page - 1 })}
              >
                <ChevronLeft className="size-4" />
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={logs.data.page >= logs.data.totalPages}
                onClick={() => setFilter({ page: logs.data.page + 1 })}
              >
                Próxima
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </PageContainer>
  );
}
