import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CalendarClock,
  MapPin,
  Pencil,
  Repeat,
  Trash2,
  User,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  useDeleteEvent,
  useEvent,
  useEventCoverUrl,
} from "@/features/agenda/api";
import {
  categoryIcons,
  capitalizeFirst,
  categoryLabels,
  describeRecurrence,
  timeRange,
} from "@/features/agenda/event-labels";

export function EventDetailsPage() {
  const eventId = Number(useParams().eventId);
  const event = useEvent(eventId);
  const remove = useDeleteEvent();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <PageContainer size="narrow">
      <PageHeader
        backTo="/agenda"
        backLabel="Agenda"
        title="Evento"
        className="mb-5"
      />

      {event.isPending ? (
        <DetailSkeleton />
      ) : event.isError ? (
        <QueryError error={event.error} onRetry={() => event.refetch()} />
      ) : (
        (() => {
          const data = event.data;
          const Icon = categoryIcons[data.category];
          const next = data.nextOccurrences;

          return (
            <Card className="gap-0 overflow-hidden border-border/80 py-0 shadow-[var(--shadow-card)]">
              <EventCover event={data} />
              <CardContent className="space-y-5 p-5">
                <div className="flex items-start gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Badge variant="secondary">
                      {categoryLabels[data.category]}
                    </Badge>
                    <h1 className="mt-1.5 text-xl font-semibold tracking-tight">
                      {data.title}
                    </h1>
                  </div>
                  {data.canManage && (
                    <div className="flex gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/agenda/${data.eventId}/edit`}>
                          <Pencil className="size-4" />
                          Editar
                        </Link>
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon-sm"
                        aria-label="Excluir evento"
                        onClick={() => setConfirmOpen(true)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <dl className="space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <CalendarClock className="mt-0.5 size-4 text-muted-foreground" />
                    <dd>
                      {next[0] ? (
                        <>
                          <span className="font-medium">
                            {capitalizeFirst(
                              format(
                                new Date(next[0].start),
                                "EEEE, d 'de' MMMM",
                                {
                                  locale: ptBR,
                                },
                              ),
                            )}
                          </span>
                          {" · "}
                          {timeRange(next[0].start, next[0].end)}
                        </>
                      ) : (
                        <span className="text-muted-foreground">
                          Este evento já aconteceu.
                        </span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-start gap-3">
                    <Repeat className="mt-0.5 size-4 text-muted-foreground" />
                    <dd>
                      {describeRecurrence(
                        data.recurrence,
                        data.recurrenceUntil,
                      )}
                    </dd>
                  </div>
                  {data.location && (
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-0.5 size-4 text-muted-foreground" />
                      <dd>{data.location}</dd>
                    </div>
                  )}
                  <div className="flex items-start gap-3">
                    <User className="mt-0.5 size-4 text-muted-foreground" />
                    <dd className="text-muted-foreground">
                      Cadastrado por {data.createdBy}
                    </dd>
                  </div>
                </dl>

                {data.description && (
                  <p className="border-t pt-4 text-[15px] leading-7 whitespace-pre-line break-words">
                    {data.description}
                  </p>
                )}

                {data.recurrence !== "NONE" && next.length > 1 && (
                  <div className="border-t pt-4">
                    <p className="mb-2 text-sm font-semibold">Próximas datas</p>
                    <ul className="space-y-1.5 text-sm text-muted-foreground">
                      {next.slice(1).map((item) => (
                        <li key={item.start}>
                          {capitalizeFirst(
                            format(new Date(item.start), "EEEE, dd/MM", {
                              locale: ptBR,
                            }),
                          )}
                          {" · "}
                          {timeRange(item.start, item.end)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })()
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Excluir evento?"
        description="Se ele se repete, todas as datas saem da agenda."
        confirmLabel="Excluir"
        destructive
        onConfirm={() =>
          remove.mutate(eventId, {
            onSuccess: () => {
              toast.success("Evento excluído.");
              navigate("/agenda", { replace: true });
            },
          })
        }
      />
    </PageContainer>
  );
}

/** Foto do evento no topo do cartão (quando tem). */
function EventCover({
  event,
}: {
  event: { eventId: number; coverVersion: string | null; title: string };
}) {
  const url = useEventCoverUrl(event);
  if (!url) return null;
  return (
    <img
      src={url}
      alt={`Foto: ${event.title}`}
      className="max-h-72 w-full object-cover"
    />
  );
}
