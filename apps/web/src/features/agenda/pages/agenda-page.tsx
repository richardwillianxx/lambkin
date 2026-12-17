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
import {
  useEvents,
  useReminderPrefs,
  type EventOccurrence,
} from "@/features/agenda/api";
import { EventQuickView } from "@/features/agenda/components/event-quick-view";
import { ReminderSettingsButton } from "@/features/agenda/components/reminder-settings";
import { describeReminderPrefs } from "@/features/agenda/reminder-summary";
import { EventRow } from "@/features/agenda/components/event-row";
import { MonthCalendar } from "@/features/agenda/components/month-calendar";
import { capitalizeFirst, localDateOnly } from "@/features/agenda/event-labels";
import { useCongregations } from "@/features/congregations/api";
import { canPostForCongregation, isAdmin } from "@/lib/permissions";

function monthRange(year: number, month: number) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  return { from: localDateOnly(first), to: localDateOnly(last), first };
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
  const [selectedDay, setSelectedDay] = useState<string | null>(todayKey);
  const [opened, setOpened] = useState<EventOccurrence | null>(null);
  const canManage = canPostForCongregation(user);
  const reminderPrefs = useReminderPrefs();

  function move(delta: number) {
    setSelectedDay(null);
    setCursor(({ year, month }) => {
      const next = new Date(year, month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  const dayItems = (events.data?.items ?? []).filter(
    (item) => localDateOnly(new Date(item.start)) === selectedDay,
  );

  const isCurrentMonth =
    cursor.year === today.getFullYear() && cursor.month === today.getMonth();

  return (
    <PageContainer size="wide">
      <PageHeader
        title="Agenda"
        description={`Cultos, ensaios e reuniões da ${user.congregation.name}. ${
          reminderPrefs.data ? describeReminderPrefs(reminderPrefs.data) : ""
        }`}
        actions={
          <div className="flex flex-wrap gap-2">
            <ReminderSettingsButton />
            {canManage && (
              <Button asChild>
                <Link
                  to={
                    selectedDay && selectedDay >= todayKey
                      ? `/agenda/new?date=${selectedDay}`
                      : "/agenda/new"
                  }
                >
                  <Plus className="size-4" />
                  Novo evento
                </Link>
              </Button>
            )}
          </div>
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
            onClick={() => {
              setCursor({ year: today.getFullYear(), month: today.getMonth() });
              setSelectedDay(todayKey);
            }}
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
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
          <MonthCalendar
            year={cursor.year}
            month={cursor.month}
            events={events.data.items}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onSelectEvent={(event) => {
              setSelectedDay(localDateOnly(new Date(event.start)));
              setOpened(event);
            }}
          />

          <aside aria-label="Dia selecionado" className="space-y-3">
            {selectedDay ? (
              <>
                <h3 className="text-sm font-semibold">
                  {selectedDay === todayKey ? "Hoje · " : ""}
                  {capitalizeFirst(
                    format(
                      new Date(`${selectedDay}T12:00:00`),
                      "EEEE, d 'de' MMMM",
                      {
                        locale: ptBR,
                      },
                    ),
                  )}
                </h3>
                {dayItems.length === 0 ? (
                  <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                    Nada marcado neste dia.
                    {canManage && selectedDay >= todayKey && (
                      <>
                        {" "}
                        <Link
                          to={`/agenda/new?date=${selectedDay}`}
                          className="font-medium text-primary hover:underline"
                        >
                          Marcar um evento
                        </Link>
                      </>
                    )}
                  </p>
                ) : (
                  <Card className="gap-0 border-border/80 py-0 shadow-[var(--shadow-card)]">
                    <CardContent className="p-2">
                      {dayItems.map((item) => (
                        <button
                          key={`${item.eventId}-${item.start}`}
                          type="button"
                          className="block w-full text-left"
                          onClick={() => setOpened(item)}
                        >
                          <EventRow event={item} asButton />
                        </button>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Toque num dia para ver os compromissos.
              </p>
            )}
            {events.data.items.length === 0 && (
              <EmptyState
                title="Nada marcado neste mês"
                description={
                  canManage
                    ? "Cadastre cultos, ensaios e reuniões em “Novo evento”."
                    : "Quando o Ministério ou o Auxiliar marcar algo, aparece aqui."
                }
              />
            )}
          </aside>
        </div>
      )}

      <EventQuickView event={opened} onClose={() => setOpened(null)} />
    </PageContainer>
  );
}
