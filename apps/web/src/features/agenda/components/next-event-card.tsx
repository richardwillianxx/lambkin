import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useEvents } from "@/features/agenda/api";
import {
  capitalizeFirst,
  localDateOnly,
  timeRange,
} from "@/features/agenda/event-labels";

/** Próximo evento da agenda (coluna lateral do Início). */
export function NextEventCard() {
  const today = new Date();
  const inAMonth = new Date(today.getTime() + 30 * 86_400_000);
  const events = useEvents(localDateOnly(today), localDateOnly(inAMonth));

  if (events.isPending) return <Skeleton className="h-[86px] rounded-2xl" />;

  const next = events.data?.items.find(
    (item) => new Date(item.end ?? item.start) >= today,
  );

  return (
    <Link to={next ? `/agenda/${next.eventId}` : "/agenda"} className="block">
      <Card className="gap-0 border-border/80 py-0 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)]">
        <CardContent className="flex items-start gap-3 p-4">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <CalendarDays className="size-[17px]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">
              {next ? "Próximo na agenda" : "Agenda"}
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold">
              {next ? next.title : "Nada marcado"}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {next
                ? `${capitalizeFirst(format(new Date(next.start), "EEE, dd/MM", { locale: ptBR }))} · ${timeRange(next.start, next.end)}`
                : "Veja a agenda da congregação"}
            </p>
          </div>
          <ChevronRight className="mt-1 size-4 text-muted-foreground" />
        </CardContent>
      </Card>
    </Link>
  );
}
