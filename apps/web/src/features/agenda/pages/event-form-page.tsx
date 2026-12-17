import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import { useCurrentUser } from "@/app/providers/use-auth";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { NativeSelect } from "@/components/shared/native-select";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  useEvent,
  useEventCoverUrl,
  useRemoveEventCover,
  useSaveEvent,
  useSetEventCover,
} from "@/features/agenda/api";
import { prepareImageUpload } from "@/lib/images/prepare-image";
import {
  categoryLabels,
  localDateOnly,
  localTime,
  recurrenceLabels,
} from "@/features/agenda/event-labels";
import { useCongregations } from "@/features/congregations/api";
import { canPostForCongregation, isAdmin } from "@/lib/permissions";

const TIME = /^\d{2}:\d{2}$/;

function minutes(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

const schema = z
  .object({
    title: z.string().trim().min(2, "Dê um nome ao evento.").max(150),
    category: z.enum([
      "WORSHIP",
      "REHEARSAL",
      "MEETING",
      "YOUTH",
      "CHILDREN",
      "OTHER",
    ]),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data."),
    startTime: z.string().regex(TIME, "Informe o horário."),
    endTime: z.union([z.literal(""), z.string().regex(TIME)]),
    location: z.string().trim().max(150),
    description: z.string().trim().max(5000),
    recurrence: z.enum(["NONE", "WEEKLY", "BIWEEKLY", "MONTHLY"]),
    recurrenceUntil: z.string(),
    congregationId: z.coerce.number().int().optional(),
  })
  .refine(
    (values) =>
      !values.endTime || minutes(values.endTime) > minutes(values.startTime),
    { path: ["endTime"], message: "O término deve ser depois do início." },
  )
  .refine(
    (values) =>
      values.recurrence === "NONE" ||
      !values.recurrenceUntil ||
      values.recurrenceUntil >= values.date,
    { path: ["recurrenceUntil"], message: "Deve ser depois da primeira data." },
  );

type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;

function EventForm({ eventId }: { eventId?: number }) {
  const user = useCurrentUser();
  const admin = isAdmin(user);
  const navigate = useNavigate();
  const save = useSaveEvent();
  const setCover = useSetEventCover();
  const removeCover = useRemoveEventCover();
  const event = useEvent(eventId ?? Number.NaN);
  const savedCover = useEventCoverUrl(event.data);
  const [params] = useSearchParams();
  const presetDate = params.get("date");
  const [pendingCover, setPendingCover] = useState<Blob | null>(null);
  const [dropCover, setDropCover] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const pendingUrl = useMemo(
    () => (pendingCover ? URL.createObjectURL(pendingCover) : null),
    [pendingCover],
  );
  useEffect(
    () => () => {
      if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    },
    [pendingUrl],
  );
  const coverPreview = pendingUrl ?? (dropCover ? null : savedCover);
  const congregations = useCongregations({ enabled: admin && !eventId });

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      category: "WORSHIP",
      date:
        presetDate && /^\d{4}-\d{2}-\d{2}$/.test(presetDate)
          ? presetDate
          : localDateOnly(new Date()),
      startTime: "19:30",
      endTime: "",
      location: "",
      description: "",
      recurrence: "NONE",
      recurrenceUntil: "",
      congregationId: user.congregation.id,
    },
  });

  useEffect(() => {
    const data = event.data;
    if (!data) return;
    const start = new Date(data.startsAt);
    const end = data.durationMinutes
      ? new Date(start.getTime() + data.durationMinutes * 60_000)
      : null;
    reset({
      title: data.title,
      category: data.category,
      date: localDateOnly(start),
      startTime: localTime(start),
      endTime: end ? localTime(end) : "",
      location: data.location ?? "",
      description: data.description ?? "",
      recurrence: data.recurrence,
      recurrenceUntil: data.recurrenceUntil ?? "",
      congregationId: data.congregationId,
    });
  }, [event.data, reset]);

  const recurrence = useWatch({ control, name: "recurrence" });

  if (eventId && event.isPending) return <DetailSkeleton />;
  if (eventId && event.isError) return <QueryError error={event.error} />;
  if (event.data && !event.data.canManage) {
    return <Navigate to={`/agenda/${eventId}`} replace />;
  }

  const onSubmit = handleSubmit((values) => {
    const start = new Date(`${values.date}T${values.startTime}:00`);
    const payload = {
      title: values.title,
      category: values.category,
      startsAt: start.toISOString(),
      durationMinutes: values.endTime
        ? minutes(values.endTime) - minutes(values.startTime)
        : null,
      location: values.location || null,
      description: values.description || null,
      recurrence: values.recurrence,
      recurrenceUntil:
        values.recurrence !== "NONE" && values.recurrenceUntil
          ? values.recurrenceUntil
          : null,
      ...(!eventId && admin ? { congregationId: values.congregationId } : {}),
    };

    save.mutate(
      { id: eventId, ...payload },
      {
        onSuccess: async (saved) => {
          try {
            if (pendingCover) {
              await setCover.mutateAsync({
                id: saved.eventId,
                image: pendingCover,
              });
            } else if (dropCover && saved.coverVersion) {
              await removeCover.mutateAsync(saved.eventId);
            }
          } catch {
            // O erro da foto já aparece no aviso padrão; o evento foi salvo.
          }
          toast.success(
            eventId ? "Evento atualizado." : "Evento adicionado à agenda.",
          );
          navigate(`/agenda/${saved.eventId}`, { replace: true });
        },
      },
    );
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormSection title="Evento">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Nome"
            htmlFor="title"
            required
            error={errors.title?.message}
            className="sm:col-span-2"
          >
            <Input
              id="title"
              placeholder="Ex.: Culto de quarta"
              {...register("title")}
            />
          </FormField>
          <FormField label="Tipo" htmlFor="category" required>
            <NativeSelect id="category" {...register("category")}>
              {Object.entries(categoryLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Local"
            htmlFor="location"
            hint="Opcional."
            error={errors.location?.message}
          >
            <Input
              id="location"
              placeholder="Ex.: Templo central"
              {...register("location")}
            />
          </FormField>
          {admin && !eventId && (
            <FormField
              label="Congregação"
              htmlFor="congregationId"
              required
              className="sm:col-span-2"
            >
              <NativeSelect id="congregationId" {...register("congregationId")}>
                {congregations.data
                  ?.filter((item) => item.status === "A")
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </NativeSelect>
            </FormField>
          )}
        </div>
      </FormSection>

      <FormSection title="Quando">
        <div className="grid gap-5 sm:grid-cols-3">
          <FormField
            label="Data"
            htmlFor="date"
            required
            error={errors.date?.message}
          >
            <Input id="date" type="date" {...register("date")} />
          </FormField>
          <FormField
            label="Começa"
            htmlFor="startTime"
            required
            error={errors.startTime?.message}
          >
            <Input id="startTime" type="time" {...register("startTime")} />
          </FormField>
          <FormField
            label="Termina"
            htmlFor="endTime"
            hint="Opcional."
            error={errors.endTime?.message}
          >
            <Input id="endTime" type="time" {...register("endTime")} />
          </FormField>
          <FormField
            label="Repetir"
            htmlFor="recurrence"
            className="sm:col-span-2"
          >
            <NativeSelect id="recurrence" {...register("recurrence")}>
              {Object.entries(recurrenceLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          {recurrence !== "NONE" && (
            <FormField
              label="Repetir até"
              htmlFor="recurrenceUntil"
              hint="Deixe vazio para não ter fim."
              error={errors.recurrenceUntil?.message}
            >
              <Input
                id="recurrenceUntil"
                type="date"
                {...register("recurrenceUntil")}
              />
            </FormField>
          )}
        </div>
      </FormSection>

      <FormSection
        title="Foto"
        description="Opcional. Aparece ao abrir o evento na agenda."
      >
        <div className="space-y-3">
          {coverPreview && (
            <img
              src={coverPreview}
              alt="Foto do evento"
              className="h-44 w-full rounded-xl object-cover"
            />
          )}
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                aria-label="Escolher foto do evento"
                onChange={async (changeEvent) => {
                  const file = changeEvent.target.files?.[0];
                  changeEvent.target.value = "";
                  if (!file) return;
                  setPreparing(true);
                  try {
                    setPendingCover(await prepareImageUpload(file, 1600));
                    setDropCover(false);
                  } catch (error) {
                    toast.error((error as Error).message);
                  } finally {
                    setPreparing(false);
                  }
                }}
              />
              <Button asChild variant="outline" disabled={preparing}>
                <span className="cursor-pointer">
                  <ImagePlus className="size-4" />
                  {coverPreview ? "Trocar foto" : "Escolher foto"}
                </span>
              </Button>
            </label>
            {coverPreview && (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive"
                onClick={() => {
                  setPendingCover(null);
                  setDropCover(true);
                }}
              >
                <Trash2 className="size-4" />
                Tirar foto
              </Button>
            )}
          </div>
        </div>
      </FormSection>

      <FormSection title="Detalhes">
        <FormField
          label="Descrição"
          htmlFor="description"
          hint="Opcional."
          error={errors.description?.message}
        >
          <Textarea
            id="description"
            rows={4}
            placeholder="O que levar, quem participa, observações..."
            {...register("description")}
          />
        </FormField>
      </FormSection>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={() => navigate(-1)}>
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={save.isPending || setCover.isPending || preparing}
        >
          {(save.isPending || setCover.isPending) && (
            <LoaderCircle className="size-4 animate-spin" />
          )}
          Salvar
        </Button>
      </div>
    </form>
  );
}

export function NewEventPage() {
  const user = useCurrentUser();
  if (!canPostForCongregation(user)) return <Navigate to="/agenda" replace />;

  return (
    <PageContainer size="narrow">
      <PageHeader backTo="/agenda" backLabel="Agenda" title="Novo evento" />
      <EventForm />
    </PageContainer>
  );
}

export function EditEventPage() {
  const eventId = Number(useParams().eventId);
  return (
    <PageContainer size="narrow">
      <PageHeader backTo={`/agenda/${eventId}`} title="Editar evento" />
      <EventForm eventId={eventId} />
    </PageContainer>
  );
}
