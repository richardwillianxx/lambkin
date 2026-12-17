import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowRight, Clock, MapPin, Pencil, Repeat } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useEventCoverUrl, type EventOccurrence } from "@/features/agenda/api";
import {
  capitalizeFirst,
  categoryColors,
  categoryIcons,
  categoryLabels,
  describeRecurrence,
  localTime,
  timeRange,
} from "@/features/agenda/event-labels";
import { cn } from "@/lib/utils";

/** Detalhes de um evento ao clicar no calendário. */
export function EventQuickView({
  event,
  onClose,
}: {
  event: EventOccurrence | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={Boolean(event)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        {event && <QuickViewBody event={event} />}
      </DialogContent>
    </Dialog>
  );
}

function QuickViewBody({ event }: { event: EventOccurrence }) {
  const cover = useEventCoverUrl(event);
  const Icon = categoryIcons[event.category];
  const start = new Date(event.start);

  return (
    <>
      {cover ? (
        <img src={cover} alt="" className="h-44 w-full object-cover" />
      ) : (
        <div
          className={cn(
            "flex h-20 items-end px-5 pb-3",
            categoryColors[event.category],
          )}
        >
          <Icon className="size-7 opacity-70" />
        </div>
      )}
      <div className="space-y-4 p-5">
        <div className="pr-6">
          <span
            className={cn(
              "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold",
              categoryColors[event.category],
            )}
          >
            {categoryLabels[event.category]}
          </span>
          <DialogTitle className="mt-2 text-lg">{event.title}</DialogTitle>
        </div>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <Clock className="size-4 text-muted-foreground" />
            {capitalizeFirst(
              format(start, "EEEE, d 'de' MMMM", { locale: ptBR }),
            )}{" "}
            · {event.end ? timeRange(event.start, event.end) : localTime(start)}
          </li>
          {event.location && (
            <li className="flex items-center gap-2">
              <MapPin className="size-4 text-muted-foreground" />
              {event.location}
            </li>
          )}
          {event.recurrence !== "NONE" && (
            <li className="flex items-center gap-2">
              <Repeat className="size-4 text-muted-foreground" />
              {describeRecurrence(event.recurrence, event.recurrenceUntil)}
            </li>
          )}
        </ul>
        {event.description ? (
          <DialogDescription className="whitespace-pre-line">
            {event.description}
          </DialogDescription>
        ) : (
          <DialogDescription className="sr-only">
            Detalhes do evento.
          </DialogDescription>
        )}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {event.canManage && (
            <Button asChild variant="outline" size="sm">
              <Link to={`/agenda/${event.eventId}/edit`}>
                <Pencil className="size-4" />
                Editar
              </Link>
            </Button>
          )}
          <Button asChild size="sm">
            <Link to={`/agenda/${event.eventId}`}>
              Ver detalhes
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </>
  );
}
