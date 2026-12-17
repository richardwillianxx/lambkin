import { LoaderCircle } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { toast } from "sonner";

import { useCurrentUser } from "@/app/providers/use-auth";
import { FormField } from "@/components/shared/form-field";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_BACKGROUND,
  DEFAULT_CONFIGURABLE,
  type BackgroundConfig,
  type ConfigurableConfig,
} from "@/features/recitatives/print/design-config";
import {
  useCreateSheetDesign,
  useDesignBackgroundUrl,
  useSheetDesign,
  useUpdateSheetDesign,
  useUploadDesignBackground,
  type SheetDesign,
} from "@/features/sheet-designs/api";
import { BackgroundEditor } from "@/features/sheet-designs/components/background-editor";
import { ConfigurableEditor } from "@/features/sheet-designs/components/configurable-editor";
import { canManageSheetDesigns, isAdmin } from "@/lib/permissions";

const BACK = "/recitatives/designs";

export function NewSheetDesignPage() {
  const user = useCurrentUser();
  const [params] = useSearchParams();
  const kind =
    params.get("kind") === "BACKGROUND" ? "BACKGROUND" : "CONFIGURABLE";

  if (!canManageSheetDesigns(user)) return <Navigate to={BACK} replace />;

  return (
    <PageContainer size="wide">
      <PageHeader
        backTo={BACK}
        backLabel="Designs de ficha"
        title={
          kind === "BACKGROUND" ? "Design com imagem de fundo" : "Novo design"
        }
      />
      <DesignForm key={kind} kind={kind} design={null} />
    </PageContainer>
  );
}

export function EditSheetDesignPage() {
  const id = Number(useParams().designId);
  const design = useSheetDesign(id);

  return (
    <PageContainer size="wide">
      <PageHeader
        backTo={BACK}
        backLabel="Designs de ficha"
        title="Editar design"
      />
      {design.isPending ? (
        <DetailSkeleton />
      ) : design.isError ? (
        <QueryError error={design.error} onRetry={() => design.refetch()} />
      ) : !design.data.canManage ? (
        <Navigate to={BACK} replace />
      ) : (
        <DesignForm kind={design.data.kind} design={design.data} />
      )}
    </PageContainer>
  );
}

function DesignForm({
  kind,
  design,
}: {
  kind: SheetDesign["kind"];
  design: SheetDesign | null;
}) {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const create = useCreateSheetDesign();
  const update = useUpdateSheetDesign();
  const upload = useUploadDesignBackground();
  const savedImageUrl = useDesignBackgroundUrl(design);

  const [name, setName] = useState(design?.name ?? "");
  const [allCongregations, setAllCongregations] = useState(false);
  const [configurable, setConfigurable] = useState<ConfigurableConfig>(
    design?.kind === "CONFIGURABLE" ? design.config : DEFAULT_CONFIGURABLE,
  );
  const [background, setBackground] = useState<BackgroundConfig>(
    design?.kind === "BACKGROUND" ? design.config : DEFAULT_BACKGROUND,
  );
  const [pendingImage, setPendingImage] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Prévia da imagem nova (antes de enviar).
  const pendingUrl = useMemo(
    () => (pendingImage ? URL.createObjectURL(pendingImage) : null),
    [pendingImage],
  );
  useEffect(
    () => () => {
      if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    },
    [pendingUrl],
  );

  const busy = create.isPending || update.isPending || upload.isPending;
  const config = kind === "CONFIGURABLE" ? configurable : background;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setError("Dê um nome ao design.");
    if (kind === "BACKGROUND" && !pendingImage && !design?.hasBackground) {
      return setError("Escolha a imagem de fundo.");
    }
    setError(null);

    try {
      const saved = design
        ? await update.mutateAsync({ id: design.id, name: name.trim(), config })
        : await create.mutateAsync({
            name: name.trim(),
            kind,
            config,
            allCongregations: isAdmin(user) ? allCongregations : undefined,
          });

      if (pendingImage) {
        await upload.mutateAsync({ id: saved.id, image: pendingImage });
      }

      toast.success(design ? "Design atualizado." : "Design criado.");
      navigate(BACK, { replace: true });
    } catch {
      // O toast de erro já aparece pelo tratamento padrão das mutações.
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl space-y-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <FormField label="Nome do design" htmlFor="design-name" required>
          <Input
            id="design-name"
            maxLength={60}
            placeholder="Ex.: Natal, Mocidade, Festa das crianças"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
          />
        </FormField>
        {!design && isAdmin(user) && (
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={allCongregations}
              onChange={(event) => setAllCongregations(event.target.checked)}
              className="size-4 accent-[var(--primary)]"
            />
            Para todas as congregações
          </label>
        )}
      </div>

      {kind === "CONFIGURABLE" ? (
        <ConfigurableEditor
          value={configurable}
          onChange={(next) => {
            setConfigurable(next);
            setError(null);
          }}
          photoUrl={pendingUrl ?? savedImageUrl}
          onPhotoChange={(image) => {
            setPendingImage(image);
            setError(null);
          }}
        />
      ) : (
        <BackgroundEditor
          value={background}
          onChange={(next) => {
            setBackground(next);
            setError(null);
          }}
          imageUrl={pendingUrl ?? savedImageUrl}
          onImageChange={(image) => {
            setPendingImage(image);
            setError(null);
          }}
        />
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => navigate(BACK)}>
          Cancelar
        </Button>
        <Button type="submit" disabled={busy}>
          {busy && <LoaderCircle className="size-4 animate-spin" />}
          Salvar design
        </Button>
      </div>
    </form>
  );
}
