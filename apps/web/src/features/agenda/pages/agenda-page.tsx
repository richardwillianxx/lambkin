import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { useCurrentUser } from "@/app/providers/use-auth";
import { EmptyState } from "@/components/shared/empty-state";
import { NativeSelect } from "@/components/shared/native-select";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useEvents, type EventOccurrence } from "@/features/agenda/api";
import { EventRow } from "@/features/agenda/components/event-row";
import { capitalizeFirst, localDateOnly } from "@/features/agenda/event-labels";
import { useCongregations } from "@/features/congregations/api";
import { canPostForCongregation, isAdmin } from "@/lib/permissions";
import { cn } from "@/lib/utils";

function monthRange(year: number, month: number) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  return { from: localDateOnly(first), to: localDateOnly(last), first };
}

function groupByDay(items: EventOccurrence[]) {
  const groups = new Map<string, EventOccurrence[]>();
  for (const item of items) {
    const key = localDateOnly(new Date(item.start));
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.entries()];
}

export function AgendaPage() {
  const user = useCurrentUser();
  const admin = isAdmin(user);
  const today = new Date();
  const [cursor, setCursor] = useState({
    year: today.getFullYear(),
    month: today.getMonth(),
  });
  const [congregationId, setCongregationId] = useState<number>(
    user.congregation.id,
  );
  const congregations = useCongregations({ enabled: admin });
  const { from, to, first } = monthRange(cursor.year, cursor.month);
  const events = useEvents(from, to, admin ? congregationId : undefined);
  const todayKey = localDateOnly(today);

  function move(delta: number) {
    setCursor(({ year, month }) => {
      const next = new Date(year, month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  const isCurrentMonth =
    cursor.year === today.getFullYear() && cursor.month === today.getMonth();

  return (
    <PageContainer>
      <PageHeader
        title="Agenda"
        description={`Cultos, ensaios e reuniões da ${user.congregation.name}. Você recebe um lembrete no sininho 1 dia e 1 hora antes.`}
        actions={
          canPostForCongregation(user) && (
            <Button asChild>
              <Link to="/agenda/new">
                <Plus className="size-4" />
                Novo evento
              </Link>
            </Button>
          )
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Mês anterior"
            onClick={() => move(-1)}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <h2 className="min-w-[160px] text-center text-base font-semibold">
            {capitalizeFirst(format(first, "MMMM 'de' yyyy", { locale: ptBR }))}
          </h2>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Próximo mês"
            onClick={() => move(1)}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        {!isCurrentMonth && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setCursor({ year: today.getFullYear(), month: today.getMonth() })
            }
          >
            Hoje
          </Button>
        )}
        {admin && (
          <NativeSelect
            aria-label="Congregação"
            className="ml-auto w-auto"
            value={congregationId}
            onChange={(event) => setCongregationId(Number(event.target.value))}
          >
            {congregations.data
              ?.filter((item) => item.status === "A")
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </NativeSelect>
        )}
      </div>

      {events.isPending ? (
        <ListSkeleton />
      ) : events.isError ? (
        <QueryError error={events.error} onRetry={() => events.refetch()} />
      ) : events.data.items.length === 0 ? (
        <EmptyState
          title="Nada marcado neste mês"
          description={
            canPostForCongregation(user)
              ? "Cadastre cultos, ensaios e reuniões em “Novo evento”."
              : "Quando o Ministério ou o Auxiliar marcar algo, aparece aqui."
          }
        />
      ) : (
        <div className="space-y-4">
          {groupByDay(events.data.items).map(([day, items]) => {
            const date = new Date(`${day}T12:00:00`);
            const past = day < todayKey;
            return (
              <Card
                key={day}
                className={cn(
                  "gap-0 border-border/80 py-0 shadow-[var(--shadow-card)]",
                  past && "opacity-60",
                  day === todayKey &&
                    "border-primary/40 ring-1 ring-primary/15",
                )}
              >
                <CardContent className="p-2">
                  <p className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {day === todayKey ? "Hoje · " : ""}
                    {format(date, "EEEE, d 'de' MMMM", { locale: ptBR })}
                  </p>
                  {items.map((item) => (
                    <EventRow
                      key={`${item.eventId}-${item.start}`}
                      event={item}
                    />
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </PageContainer>
  );
}
