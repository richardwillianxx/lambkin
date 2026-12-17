import { MapPin, Repeat } from "lucide-react";
import { Link } from "react-router-dom";

import type { EventOccurrence } from "@/features/agenda/api";
import {
  categoryIcons,
  categoryLabels,
  localTime,
} from "@/features/agenda/event-labels";

/**
 * Linha de um evento. asButton: só o visual (quem chama põe o clique),
 * para não aninhar link dentro de botão.
 */
export function EventRow({
  event,
  asButton = false,
}: {
  event: EventOccurrence;
  asButton?: boolean;
}) {
  const Icon = categoryIcons[event.category];
  const className =
    "flex items-start gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted/60";
  const content = (
    <>
      <div className="w-14 shrink-0 pt-0.5 tabular-nums">
        <p className="text-sm font-semibold text-primary">
          {localTime(new Date(event.start))}
        </p>
        {event.end && (
          <p className="text-xs text-muted-foreground">
            até {localTime(new Date(event.end))}
          </p>
        )}
      </div>
      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <Icon className="size-[17px]" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{event.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <span>{categoryLabels[event.category]}</span>
          {event.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" />
              {event.location}
            </span>
          )}
          {event.recurrence !== "NONE" && (
            <span className="inline-flex items-center gap-1">
              <Repeat className="size-3" />
              Repete
            </span>
          )}
        </p>
      </div>
    </>
  );

  return asButton ? (
    <div className={className}>{content}</div>
  ) : (
    <Link to={`/agenda/${event.eventId}`} className={className}>
      {content}
    </Link>
  );
}
