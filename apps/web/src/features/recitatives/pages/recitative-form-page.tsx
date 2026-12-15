import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate, useParams } from "react-router-dom";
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
import { useCongregations } from "@/features/congregations/api";
import { useRecitative, useSaveRecitative } from "@/features/recitatives/api";
import {
  genderLabels,
  recitativeGroupLabels,
  todayDateOnly,
} from "@/lib/format";
import {
  canCreateRecitative,
  canManageOwned,
  isAdmin,
} from "@/lib/permissions";

const schema = z
  .object({
    name: z.string().trim().min(2, "Informe quem vai recitar.").max(150),
    gender: z.enum(["MALE", "FEMALE"]),
    groupNumber: z.enum(["FIRST", "SECOND", "THIRD", "FOURTH"]),
    bibleBook: z.string().trim().min(2, "Informe o livro.").max(60),
    bibleChapter: z.coerce.number().int().min(1, "Capítulo inválido.").max(200),
    verseStart: z.coerce
      .number({ message: "Informe o verso." })
      .int()
      .min(1, "Informe o verso.")
      .max(200),
    verseEnd: z
      .union([z.literal(""), z.coerce.number().int().min(1).max(200)])
      .optional(),
    recitativeDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data."),
    congregationId: z.coerce.number().int().optional(),
    afterText: z.string().trim().max(500).optional(),
    recitersCount: z
      .union([z.literal(""), z.coerce.number().int().min(1).max(500)])
      .optional(),
  })
  .refine(
    (values) =>
      values.verseEnd === "" ||
      values.verseEnd === undefined ||
      values.verseEnd >= values.verseStart,
    { path: ["verseEnd"], message: "Deve ser igual ou maior que o inicial." },
  );

type FormInput = z.input<typeof schema>;

/** Registros antigos podem ter só o texto ("16-17"): tenta separar. */
function versesFromRecord(data: {
  bible_verse: string;
  verse_start: number | null;
  verse_end: number | null;
}) {
  if (data.verse_start !== null) {
    return {
      verseStart: data.verse_start,
      verseEnd:
        data.verse_end !== null && data.verse_end !== data.verse_start
          ? data.verse_end
          : ("" as const),
    };
  }
  const match = /^(\d+)(?:\s*[-–]\s*(\d+))?/.exec(data.bible_verse);
  return {
    verseStart: match ? Number(match[1]) : ("" as unknown as number),
    verseEnd: match?.[2] ? Number(match[2]) : ("" as const),
  };
}
type FormValues = z.output<typeof schema>;

function RecitativeForm({ recitativeId }: { recitativeId?: number }) {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const save = useSaveRecitative();
  const recitative = useRecitative(recitativeId ?? Number.NaN);
  const admin = isAdmin(user);
  const congregations = useCongregations();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      gender: "MALE",
      groupNumber: "FIRST",
      bibleBook: "",
      bibleChapter: 1,
      verseStart: "" as unknown as number,
      verseEnd: "",
      recitativeDate: todayDateOnly(),
      congregationId: user.congregation.id,
      afterText: "",
      recitersCount: "",
    },
  });

  useEffect(() => {
    const data = recitative.data;
    if (!data) return;
    reset({
      name: data.name,
      gender: data.gender,
      groupNumber: data.group_number,
      bibleBook: data.bible_book,
      bibleChapter: data.bible_chapter,
      ...versesFromRecord(data),
      recitativeDate: data.recitative_date.slice(0, 10),
      congregationId: data.congregation_id,
      afterText: data.after_text ?? "",
      recitersCount: data.reciters_count ?? "",
    });
  }, [recitative.data, reset]);

  if (recitativeId && recitative.isPending) return <DetailSkeleton />;
  if (recitativeId && recitative.isError)
    return <QueryError error={recitative.error} />;
  if (
    recitative.data &&
    !canManageOwned(user, recitative.data.created_by_user_id)
  ) {
    return <Navigate to={`/recitatives/${recitativeId}`} replace />;
  }

  const onSubmit = handleSubmit((values) => {
    const payload = {
      name: values.name,
      gender: values.gender,
      groupNumber: values.groupNumber,
      bibleBook: values.bibleBook,
      bibleChapter: values.bibleChapter,
      verseStart: values.verseStart,
      verseEnd:
        values.verseEnd === "" || values.verseEnd === undefined
          ? null
          : values.verseEnd,
      recitativeDate: values.recitativeDate,
      afterText: values.afterText || null,
      recitersCount:
        values.recitersCount === "" || values.recitersCount === undefined
          ? null
          : values.recitersCount,
      // Congregação só é enviada na criação, e só o admin escolhe.
      ...(!recitativeId && admin
        ? { congregationId: values.congregationId }
        : {}),
    };

    save.mutate(
      { id: recitativeId, ...payload },
      {
        onSuccess: (saved) => {
          toast.success(
            recitativeId ? "Recitativo atualizado." : "Recitativo cadastrado.",
          );
          navigate(`/recitatives/${saved.id}`, { replace: true });
        },
      },
    );
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormSection title="Quem recita">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Nome"
            htmlFor="name"
            required
            error={errors.name?.message}
            className="sm:col-span-2"
          >
            <Input
              id="name"
              placeholder="Nome de quem vai recitar"
              {...register("name")}
            />
          </FormField>
          <FormField label="Gênero" htmlFor="gender" required>
            <NativeSelect id="gender" {...register("gender")}>
              {Object.entries(genderLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Conjunto" htmlFor="groupNumber" required>
            <NativeSelect id="groupNumber" {...register("groupNumber")}>
              {Object.entries(recitativeGroupLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          {admin && !recitativeId && (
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

      <FormSection title="Passagem">
        <div className="grid gap-5 sm:grid-cols-[1fr_110px_110px_110px]">
          <FormField
            label="Livro"
            htmlFor="bibleBook"
            required
            error={errors.bibleBook?.message}
          >
            <Input
              id="bibleBook"
              placeholder="Ex.: Salmos"
              list="bible-books"
              {...register("bibleBook")}
            />
          </FormField>
          <FormField
            label="Capítulo"
            htmlFor="bibleChapter"
            required
            error={errors.bibleChapter?.message}
          >
            <Input
              id="bibleChapter"
              type="number"
              min={1}
              {...register("bibleChapter")}
            />
          </FormField>
          <FormField
            label="Do verso"
            htmlFor="verseStart"
            required
            error={errors.verseStart?.message}
          >
            <Input
              id="verseStart"
              type="number"
              min={1}
              placeholder="1"
              {...register("verseStart")}
            />
          </FormField>
          <FormField
            label="Ao verso"
            htmlFor="verseEnd"
            hint="Opcional."
            error={errors.verseEnd?.message}
          >
            <Input
              id="verseEnd"
              type="number"
              min={1}
              placeholder="4"
              {...register("verseEnd")}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Agenda">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Data"
            htmlFor="recitativeDate"
            required
            error={errors.recitativeDate?.message}
          >
            <Input
              id="recitativeDate"
              type="date"
              {...register("recitativeDate")}
            />
          </FormField>
          <FormField
            label="Quantidade de recitantes"
            htmlFor="recitersCount"
            hint="Opcional."
            error={errors.recitersCount?.message}
          >
            <Input
              id="recitersCount"
              type="number"
              min={1}
              {...register("recitersCount")}
            />
          </FormField>
          <FormField
            label="Após"
            htmlFor="afterText"
            hint="Opcional. Depois de quem ou do quê. Ex.: após o hino 5."
            className="sm:col-span-2"
          >
            <Textarea id="afterText" rows={2} {...register("afterText")} />
          </FormField>
        </div>
      </FormSection>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => navigate(-1)}>
          Cancelar
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <LoaderCircle className="size-4 animate-spin" />}
          Salvar
        </Button>
      </div>

      <datalist id="bible-books">
        {BIBLE_BOOKS.map((book) => (
          <option key={book} value={book} />
        ))}
      </datalist>
    </form>
  );
}

const BIBLE_BOOKS = [
  "Gênesis",
  "Êxodo",
  "Levítico",
  "Números",
  "Deuteronômio",
  "Josué",
  "Juízes",
  "Rute",
  "1 Samuel",
  "2 Samuel",
  "1 Reis",
  "2 Reis",
  "1 Crônicas",
  "2 Crônicas",
  "Esdras",
  "Neemias",
  "Ester",
  "Jó",
  "Salmos",
  "Provérbios",
  "Eclesiastes",
  "Cânticos",
  "Isaías",
  "Jeremias",
  "Lamentações",
  "Ezequiel",
  "Daniel",
  "Oséias",
  "Joel",
  "Amós",
  "Obadias",
  "Jonas",
  "Miquéias",
  "Naum",
  "Habacuque",
  "Sofonias",
  "Ageu",
  "Zacarias",
  "Malaquias",
  "Mateus",
  "Marcos",
  "Lucas",
  "João",
  "Atos",
  "Romanos",
  "1 Coríntios",
  "2 Coríntios",
  "Gálatas",
  "Efésios",
  "Filipenses",
  "Colossenses",
  "1 Tessalonicenses",
  "2 Tessalonicenses",
  "1 Timóteo",
  "2 Timóteo",
  "Tito",
  "Filemom",
  "Hebreus",
  "Tiago",
  "1 Pedro",
  "2 Pedro",
  "1 João",
  "2 João",
  "3 João",
  "Judas",
  "Apocalipse",
];

export function NewRecitativePage() {
  const user = useCurrentUser();
  if (!canCreateRecitative(user)) return <Navigate to="/403" replace />;
  return (
    <PageContainer>
      <PageHeader
        backTo="/recitatives"
        title="Novo recitativo"
        description="Cadastre quem recita, a passagem e a data."
      />
      <RecitativeForm />
    </PageContainer>
  );
}

export function EditRecitativePage() {
  const recitativeId = Number(useParams().recitativeId);
  return (
    <PageContainer>
      <PageHeader
        backTo={`/recitatives/${recitativeId}`}
        title="Editar recitativo"
      />
      <RecitativeForm recitativeId={recitativeId} />
    </PageContainer>
  );
}
