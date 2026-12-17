import { cn } from "@/lib/utils";

import type { EventOccurrence } from "@/features/agenda/api";
import {
  categoryColors,
  categoryDots,
  localDateOnly,
  localTime,
} from "@/features/agenda/event-labels";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MAX_CHIPS = 3;

/** Dias do quadro do mês: de domingo antes do dia 1 até sábado depois do fim. */
function gridDays(year: number, month: number) {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  const last = new Date(year, month + 1, 0);
  const cells = Math.ceil((first.getDay() + last.getDate()) / 7) * 7;
  return Array.from(
    { length: cells },
    (_, i) =>
      new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  );
}

/**
 * Calendário do mês. Dias com compromisso mostram os eventos (no celular,
 * bolinhas coloridas). Clicar num evento ou num dia abre os detalhes.
 */
export function MonthCalendar({
  year,
  month,
  events,
  selectedDay,
  onSelectEvent,
  onSelectDay,
}: {
  year: number;
  month: number;
  events: EventOccurrence[];
  selectedDay: string | null;
  onSelectEvent: (event: EventOccurrence) => void;
  onSelectDay: (day: string) => void;
}) {
  const todayKey = localDateOnly(new Date());
  const byDay = new Map<string, EventOccurrence[]>();
  for (const event of events) {
    const key = localDateOnly(new Date(event.start));
    byDay.set(key, [...(byDay.get(key) ?? []), event]);
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-surface shadow-[var(--shadow-card)]">
      <div className="grid grid-cols-7 border-b bg-muted/40 text-center text-xs font-semibold text-muted-foreground">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-2">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7" role="grid" aria-label="Calendário">
        {gridDays(year, month).map((date) => {
          const key = localDateOnly(date);
          const items = byDay.get(key) ?? [];
          const inMonth = date.getMonth() === month;
          const isToday = key === todayKey;
          const isPast = key < todayKey;
          const extra = items.length - MAX_CHIPS;

          return (
            <div
              key={key}
              role="gridcell"
              aria-label={`${date.getDate()}${items.length ? `, ${items.length} evento(s)` : ""}`}
              className={cn(
                "min-h-[64px] border-r border-b p-1 last:border-r-0 sm:min-h-[112px] sm:p-1.5 [&:nth-child(7n)]:border-r-0",
                !inMonth && "bg-muted/30",
                selectedDay === key && "bg-primary-soft/60",
              )}
            >
              <button
                type="button"
                onClick={() => onSelectDay(key)}
                className={cn(
                  "mb-1 grid size-7 place-items-center rounded-full text-xs font-semibold transition-colors hover:bg-muted",
                  !inMonth && "text-muted-foreground/60",
                  isPast && inMonth && "text-muted-foreground",
                  isToday &&
                    "bg-primary text-primary-foreground hover:bg-primary",
                )}
                aria-label={`Ver o dia ${date.getDate()}`}
              >
                {date.getDate()}
              </button>

              {/* Celular: bolinhas */}
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => onSelectDay(key)}
                  className="flex flex-wrap gap-1 px-1 sm:hidden"
                  aria-label={`${items.length} evento(s) no dia ${date.getDate()}`}
                >
                  {items.slice(0, 4).map((item) => (
                    <span
                      key={`${item.eventId}-${item.start}`}
                      className={cn(
                        "size-2 rounded-full",
                        categoryDots[item.category],
                      )}
                    />
                  ))}
                </button>
              )}

              {/* Tela grande: nomes */}
              <ul className="hidden space-y-1 sm:block">
                {items.slice(0, MAX_CHIPS).map((item) => (
                  <li key={`${item.eventId}-${item.start}`}>
                    <button
                      type="button"
                      onClick={() => onSelectEvent(item)}
                      className={cn(
                        "flex w-full items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-left text-[11px] leading-tight font-medium transition-opacity hover:opacity-80",
                        categoryColors[item.category],
                        isPast && "opacity-60",
                      )}
                      title={`${localTime(new Date(item.start))} ${item.title}`}
                    >
                      <span className="hidden tabular-nums opacity-75 lg:inline">
                        {localTime(new Date(item.start))}
                      </span>
                      <span className="truncate">{item.title}</span>
                    </button>
                  </li>
                ))}
                {extra > 0 && (
                  <li>
                    <button
                      type="button"
                      onClick={() => onSelectDay(key)}
                      className="px-1.5 text-[11px] font-semibold text-primary hover:underline"
                    >
                      +{extra} mais
                    </button>
                  </li>
                )}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
