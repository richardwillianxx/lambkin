import {
  EyeOff,
  Flag,
  ImageIcon,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  reportReasonLabels,
  useReportQueue,
  useResolveReport,
} from "@/features/moderation/api";
import type { ReportGroup, ReportReason, ReportStatus } from "@/lib/api/types";
import { formatDateTime, formatRelative, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

const tabs: { status: ReportStatus; label: string }[] = [
  { status: "PENDING", label: "Aguardando" },
  { status: "HIDDEN", label: "Ocultados" },
  { status: "KEPT", label: "Mantidos" },
];

export function ModerationPage() {
  const [status, setStatus] = useState<ReportStatus>("PENDING");
  const queue = useReportQueue(status);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Administração"
        title="Moderação"
        description="Publicações e comentários denunciados. Ocultar tira o conteúdo do ar e avisa o autor; manter arquiva as denúncias."
      />

      <div className="mb-5 flex gap-2" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.status}
            type="button"
            role="tab"
            aria-selected={status === tab.status}
            onClick={() => setStatus(tab.status)}
            className={cn(
              "h-8 rounded-lg px-3 text-sm font-medium transition-colors",
              status === tab.status
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-muted",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {queue.isPending ? (
        <ListSkeleton />
      ) : queue.isError ? (
        <QueryError error={queue.error} onRetry={() => queue.refetch()} />
      ) : queue.data.length === 0 ? (
        <EmptyState
          title={
            status === "PENDING"
              ? "Nenhuma denúncia aguardando"
              : "Nada por aqui"
          }
          description={
            status === "PENDING"
              ? "Quando alguém denunciar uma publicação ou comentário, aparece aqui."
              : "Ainda não há decisões nesta lista."
          }
        />
      ) : (
        <div className="space-y-4">
          {queue.data.map((group) => (
            <ReportCard
              key={`${group.targetType}-${group.targetId}`}
              group={group}
              status={status}
            />
          ))}
        </div>
      )}
    </PageContainer>
  );
}

function ReportCard({
  group,
  status,
}: {
  group: ReportGroup;
  status: ReportStatus;
}) {
  const resolve = useResolveReport();
  const [confirmHide, setConfirmHide] = useState(false);
  const isPost = group.targetType === "POST";
  const target = group.target;

  function decide(action: "HIDE" | "KEEP") {
    resolve.mutate(
      { targetType: group.targetType, targetId: group.targetId, action },
      {
        onSuccess: () =>
          toast.success(
            action === "HIDE" ? "Conteúdo ocultado." : "Conteúdo mantido.",
          ),
      },
    );
  }

  return (
    <Card className="gap-0 border-border/80 py-0 shadow-[var(--shadow-card)]">
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="gap-1">
            {isPost ? (
              <ImageIcon className="size-3.5" />
            ) : (
              <MessageCircle className="size-3.5" />
            )}
            {isPost ? "Publicação" : "Comentário"}
          </Badge>
          <Badge variant="outline" className="gap-1 text-destructive">
            <Flag className="size-3.5" />
            {pluralize(group.reportsCount, "denúncia", "denúncias")}
          </Badge>
          {Object.entries(group.reasons).map(([reason, count]) => (
            <Badge key={reason} variant="outline">
              {reportReasonLabels[reason as ReportReason]}
              {count && count > 1 ? ` (${count})` : ""}
            </Badge>
          ))}
          <span className="ml-auto text-xs text-muted-foreground">
            {formatRelative(group.lastReportedAt)}
          </span>
        </div>

        <div className="rounded-xl border bg-muted/40 p-4">
          {target ? (
            <>
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                {isPost ? "Publicado" : "Comentado"} por {target.authorName}
                {!target.active && " · fora do ar"}
              </p>
              <p className="line-clamp-6 text-[15px] leading-6 whitespace-pre-line break-words">
                {target.text || (
                  <em className="text-muted-foreground">(sem texto)</em>
                )}
              </p>
              {target.mediaCount > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  + {pluralize(target.mediaCount, "foto/vídeo", "fotos/vídeos")}
                </p>
              )}
              {target.active && (
                <Link
                  to={`/posts/${target.postId}${isPost ? "" : "#comentarios"}`}
                  className="mt-2 inline-block text-sm font-medium text-primary hover:underline"
                >
                  Abrir publicação
                </Link>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Conteúdo não encontrado.
            </p>
          )}
        </div>

        <ul className="space-y-1.5 text-sm">
          {group.reports.map((report) => (
            <li key={report.id} className="text-muted-foreground">
              <span className="font-medium text-foreground">
                {report.reporterName}
              </span>
              {" — "}
              {reportReasonLabels[report.reason]}
              {report.details && <>: “{report.details}”</>}
            </li>
          ))}
        </ul>

        {status === "PENDING" ? (
          <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
            <Button
              variant="outline"
              onClick={() => decide("KEEP")}
              disabled={resolve.isPending}
            >
              <ShieldCheck className="size-4" />
              Manter
            </Button>
            <Button
              variant="destructive"
              onClick={() => setConfirmHide(true)}
              disabled={resolve.isPending}
            >
              <EyeOff className="size-4" />
              Ocultar
            </Button>
          </div>
        ) : (
          <p className="border-t pt-3 text-xs text-muted-foreground">
            {status === "HIDDEN" ? "Ocultado" : "Mantido"}
            {group.resolvedBy && ` por ${group.resolvedBy}`}
            {group.resolvedAt && ` em ${formatDateTime(group.resolvedAt)}`}
          </p>
        )}
      </CardContent>

      <ConfirmDialog
        open={confirmHide}
        onOpenChange={setConfirmHide}
        title={isPost ? "Ocultar publicação?" : "Ocultar comentário?"}
        description="Ele sai do ar para todos e o autor recebe um aviso. A decisão fica na auditoria."
        confirmLabel="Ocultar"
        destructive
        onConfirm={() => decide("HIDE")}
      />
    </Card>
  );
}
