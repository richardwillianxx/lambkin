import { Globe, ImageIcon, Palette, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "sonner";

import { useCurrentUser } from "@/app/providers/use-auth";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { ClassicSheet } from "@/features/recitatives/print/classic-sheet";
import { DesignSheet } from "@/features/recitatives/print/design-sheet";
import { SAMPLE_RECITATIVE } from "@/features/recitatives/print/sample-recitative";
import {
  useDeleteSheetDesign,
  useDesignBackgroundUrl,
  useSheetDesigns,
  type SheetDesign,
} from "@/features/sheet-designs/api";
import { SheetPreview } from "@/features/sheet-designs/components/sheet-preview";
import { canManageSheetDesigns } from "@/lib/permissions";

/** Lista dos designs da ficha de recitativo (Auxiliar e Admin). */
export function SheetDesignsPage() {
  const user = useCurrentUser();
  const designs = useSheetDesigns();

  if (!canManageSheetDesigns(user)) {
    return <Navigate to="/recitatives" replace />;
  }

  return (
    <PageContainer>
      <PageHeader
        backTo="/recitatives"
        backLabel="Recitativos"
        title="Designs de ficha"
        description="Modelos para imprimir as fichas de recitativo. Quem imprime escolhe o modelo na hora."
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <NewDesignCard
          to="/recitatives/designs/new?kind=CONFIGURABLE"
          icon={Palette}
          title="Montar um design"
          description="Parte da ficha de papel: escolha cores, letra, borda, enfeite e coloque uma foto onde quiser."
        />
        <NewDesignCard
          to="/recitatives/designs/new?kind=BACKGROUND"
          icon={ImageIcon}
          title="Usar uma imagem pronta"
          description="Envie um fundo feito no Canva e posicione os campos por cima."
        />
      </div>

      {designs.isPending ? (
        <ListSkeleton />
      ) : designs.isError ? (
        <QueryError error={designs.error} onRetry={() => designs.refetch()} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <article className="space-y-3 rounded-2xl border bg-surface p-4">
            <SheetPreview>
              <ClassicSheet item={SAMPLE_RECITATIVE} />
            </SheetPreview>
            <div>
              <h3 className="font-semibold">Clássica</h3>
              <p className="text-sm text-muted-foreground">
                Igual à ficha de papel da Congregação Cristã no Brasil (10 por
                folha A4). Sempre disponível.
              </p>
            </div>
          </article>
          {designs.data.map((design) => (
            <DesignCard key={design.id} design={design} />
          ))}
        </div>
      )}
    </PageContainer>
  );
}

function NewDesignCard({
  to,
  icon: Icon,
  title,
  description,
}: {
  to: string;
  icon: typeof Palette;
  title: string;
  description: string;
}) {
  return (
    <Link
      to={to}
      className="group flex gap-4 rounded-2xl border border-dashed bg-surface p-4 transition-colors hover:border-primary hover:bg-primary-soft"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="size-5" />
      </span>
      <span>
        <span className="flex items-center gap-1.5 font-semibold">
          <Plus className="size-4" />
          {title}
        </span>
        <span className="mt-1 block text-sm text-muted-foreground">
          {description}
        </span>
      </span>
    </Link>
  );
}

function DesignCard({ design }: { design: SheetDesign }) {
  const imageUrl = useDesignBackgroundUrl(design);
  const remove = useDeleteSheetDesign();
  const [confirm, setConfirm] = useState(false);

  return (
    <article className="space-y-3 rounded-2xl border bg-surface p-4">
      <SheetPreview>
        <DesignSheet
          item={SAMPLE_RECITATIVE}
          design={design}
          index={0}
          imageUrl={imageUrl}
        />
      </SheetPreview>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{design.name}</h3>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {design.kind === "BACKGROUND"
              ? "Imagem de fundo"
              : design.config.photoPosition !== "none"
                ? "Montado, com foto"
                : "Montado"}
            {" · "}
            {design.allCongregations ? (
              <>
                <Globe className="size-3.5" />
                Todas as congregações
              </>
            ) : (
              design.congregationName
            )}
          </p>
          {design.kind === "BACKGROUND" && !design.hasBackground && (
            <p className="mt-1 text-xs font-medium text-amber-600">
              Falta enviar a imagem.
            </p>
          )}
        </div>
        {design.canManage && (
          <div className="flex shrink-0 gap-1">
            <Button asChild variant="ghost" size="icon-sm">
              <Link
                to={`/recitatives/designs/${design.id}/edit`}
                aria-label={`Editar ${design.name}`}
              >
                <Pencil className="size-4" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-destructive"
              aria-label={`Excluir ${design.name}`}
              onClick={() => setConfirm(true)}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Excluir “${design.name}”?`}
        description="O modelo some da tela de impressão. Os recitativos não mudam."
        confirmLabel="Excluir"
        destructive
        onConfirm={() =>
          remove.mutate(design.id, {
            onSuccess: () => toast.success("Design excluído."),
          })
        }
      />
    </article>
  );
}
