import { Pencil, Printer, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { useCurrentUser } from "@/app/providers/use-auth";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { InfoRow } from "@/components/shared/info-row";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useDeleteRecitative, useRecitative } from "@/features/recitatives/api";
import {
  bibleReference,
  formatDateLong,
  genderLabels,
  recitativeGroupLabels,
} from "@/lib/format";
import { canManageOwned } from "@/lib/permissions";

export function RecitativeDetailsPage() {
  const recitativeId = Number(useParams().recitativeId);
  const user = useCurrentUser();
  const navigate = useNavigate();
  const recitative = useRecitative(recitativeId);
  const remove = useDeleteRecitative();
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (recitative.isPending)
    return (
      <PageContainer size="narrow">
        <DetailSkeleton />
      </PageContainer>
    );
  if (recitative.isError)
    return (
      <PageContainer size="narrow">
        <QueryError error={recitative.error} />
      </PageContainer>
    );

  const item = recitative.data;
  const canManage = canManageOwned(user, item.created_by_user_id);

  return (
    <PageContainer size="narrow">
      <PageHeader
        backTo="/recitatives"
        backLabel="Recitativos"
        eyebrow={formatDateLong(item.recitative_date.slice(0, 10))}
        title={bibleReference(
          item.bible_book,
          item.bible_chapter,
          item.bible_verse,
        )}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to={`/recitatives/print?ids=${item.id}`}>
                <Printer className="size-4" />
                Imprimir ficha
              </Link>
            </Button>
            {canManage && (
              <>
                <Button asChild variant="outline">
                  <Link to={`/recitatives/${item.id}/edit`}>
                    <Pencil className="size-4" />
                    Editar
                  </Link>
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setConfirmOpen(true)}
                >
                  <Trash2 className="size-4" />
                  Excluir
                </Button>
              </>
            )}
          </>
        }
      />

      <Card className="border-border/80 shadow-[var(--shadow-card)]">
        <CardContent>
          <dl className="divide-y divide-border">
            <InfoRow label="Quem recita" value={item.name} />
            <InfoRow
              label="Conjunto"
              value={recitativeGroupLabels[item.group_number]}
            />
            <InfoRow label="Gênero" value={genderLabels[item.gender]} />
            <InfoRow label="Congregação" value={item.congregations.name} />
            {item.reciters_count && (
              <InfoRow
                label="Quantidade de recitantes"
                value={item.reciters_count}
              />
            )}
            {item.after_text && (
              <InfoRow label="Após" value={item.after_text} />
            )}
            <InfoRow label="Auxiliar" value={item.users.person.full_name} />
          </dl>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Excluir recitativo?"
        description="Ele sai da agenda da congregação."
        confirmLabel="Excluir"
        destructive
        onConfirm={() =>
          remove.mutate(item.id, {
            onSuccess: () => {
              toast.success("Recitativo excluído.");
              navigate("/recitatives", { replace: true });
            },
          })
        }
      />
    </PageContainer>
  );
}
