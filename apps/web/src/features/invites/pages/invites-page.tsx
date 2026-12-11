import { Check, Link2, Plus, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  useDecideInviteRequest,
  useInviteRequests,
  useInvites,
  useRevokeInvite,
  type Invite,
  type InviteRequest,
  type InviteRequestStatus,
} from "@/features/invites/api";
import { CreateInviteDialog } from "@/features/invites/components/create-invite-dialog";
import {
  formatDate,
  formatDateTime,
  formatRelative,
  roleLabels,
} from "@/lib/format";
import { cn } from "@/lib/utils";

type Tab = InviteRequestStatus | "LINKS";

const tabs: { value: Tab; label: string }[] = [
  { value: "PENDING", label: "Aguardando aprovação" },
  { value: "APPROVED", label: "Aprovados" },
  { value: "REJECTED", label: "Recusados" },
  { value: "LINKS", label: "Links" },
];

export function InvitesPage() {
  const [tab, setTab] = useState<Tab>("PENDING");
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <PageContainer>
      <PageHeader
        backTo="/admin"
        backLabel="Administração"
        title="Convites"
        description="Gere um link, a pessoa preenche o próprio cadastro e você aprova antes de liberar o acesso."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            Novo convite
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2" role="tablist">
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => setTab(item.value)}
            className={cn(
              "h-8 rounded-lg px-3 text-sm font-medium transition-colors",
              tab === item.value
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-muted",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "LINKS" ? <InviteLinks /> : <Requests status={tab} />}

      <CreateInviteDialog open={createOpen} onOpenChange={setCreateOpen} />
    </PageContainer>
  );
}

function Requests({ status }: { status: InviteRequestStatus }) {
  const requests = useInviteRequests(status);

  if (requests.isPending) return <ListSkeleton />;
  if (requests.isError)
    return (
      <QueryError error={requests.error} onRetry={() => requests.refetch()} />
    );
  if (requests.data.items.length === 0)
    return (
      <EmptyState
        title={
          status === "PENDING" ? "Nenhum cadastro aguardando" : "Nada por aqui"
        }
        description={
          status === "PENDING"
            ? "Quando alguém se cadastrar por um link de convite, aparece aqui para você aprovar."
            : "Ainda não há decisões nesta lista."
        }
      />
    );

  return (
    <div className="space-y-3">
      {requests.data.items.map((request) => (
        <RequestCard key={request.id} request={request} />
      ))}
    </div>
  );
}

function RequestCard({ request }: { request: InviteRequest }) {
  const decide = useDecideInviteRequest();
  const [confirm, setConfirm] = useState<"approve" | "reject" | null>(null);

  return (
    <Card className="gap-0 border-border/80 py-0 shadow-[var(--shadow-card)]">
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <UserAvatar name={request.fullName} seed={request.id} />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="font-semibold">
            {request.fullName}{" "}
            <span className="font-normal text-muted-foreground">
              ({request.preferredName})
            </span>
          </p>
          <p className="text-sm text-muted-foreground">
            {roleLabels[request.role]} · {request.congregation.name} ·{" "}
            {request.age} anos · @{request.username}
          </p>
          <p className="text-sm text-muted-foreground">
            {request.email}
            {request.whatsapp ? ` · ${request.whatsapp}` : ""}
          </p>
          <p className="text-xs text-muted-foreground">
            Enviado {formatRelative(request.createdAt).toLowerCase()}
            {request.inviteNote ? ` · convite: ${request.inviteNote}` : ""}
            {request.decidedAt &&
              ` · ${request.status === "APPROVED" ? "aprovado" : "recusado"} por ${request.decidedBy} em ${formatDateTime(request.decidedAt)}`}
          </p>
        </div>
        {request.status === "PENDING" ? (
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setConfirm("reject")}
              disabled={decide.isPending}
            >
              <X className="size-4" />
              Recusar
            </Button>
            <Button
              onClick={() => setConfirm("approve")}
              disabled={decide.isPending}
            >
              <Check className="size-4" />
              Aprovar
            </Button>
          </div>
        ) : (
          request.personId && (
            <Button asChild variant="outline" size="sm">
              <Link to={`/admin/people/${request.personId}`}>Ver cadastro</Link>
            </Button>
          )
        )}
      </CardContent>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirm === "approve" ? "Aprovar cadastro?" : "Recusar cadastro?"
        }
        description={
          confirm === "approve"
            ? `${request.fullName} vira membro da ${request.congregation.name} como ${roleLabels[request.role]}. No primeiro acesso, confirma o e-mail com um código.`
            : "O pedido é recusado e a senha enviada é apagada. A pessoa pode se cadastrar de novo por outro convite."
        }
        confirmLabel={confirm === "approve" ? "Aprovar" : "Recusar"}
        destructive={confirm === "reject"}
        onConfirm={() =>
          confirm &&
          decide.mutate(
            { id: request.id, action: confirm },
            {
              onSuccess: () =>
                toast.success(
                  confirm === "approve"
                    ? "Cadastro aprovado."
                    : "Cadastro recusado.",
                ),
            },
          )
        }
      />
    </Card>
  );
}

const stateLabel: Record<
  Invite["state"],
  { label: string; tone: "primary" | "neutral" | "danger" }
> = {
  ACTIVE: { label: "Ativo", tone: "primary" },
  EXPIRED: { label: "Expirado", tone: "neutral" },
  USED_UP: { label: "Esgotado", tone: "neutral" },
  REVOKED: { label: "Cancelado", tone: "danger" },
};

function InviteLinks() {
  const invites = useInvites();
  const revoke = useRevokeInvite();
  const [target, setTarget] = useState<Invite | null>(null);

  if (invites.isPending) return <ListSkeleton />;
  if (invites.isError)
    return (
      <QueryError error={invites.error} onRetry={() => invites.refetch()} />
    );
  if (invites.data.length === 0)
    return (
      <EmptyState
        title="Nenhum convite criado"
        description="Use “Novo convite” para gerar um link."
      />
    );

  return (
    <Card className="gap-0 border-border/80 py-0 shadow-[var(--shadow-card)]">
      <CardContent className="p-2">
        <ul className="divide-y">
          {invites.data.map((invite) => (
            <li key={invite.id} className="flex items-center gap-3 px-3 py-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Link2 className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  {roleLabels[invite.role]} · {invite.congregation.name}
                  <StatusBadge tone={stateLabel[invite.state].tone}>
                    {stateLabel[invite.state].label}
                  </StatusBadge>
                </p>
                <p className="text-xs text-muted-foreground">
                  {invite.uses} de {invite.maxUses} uso(s) · vale até{" "}
                  {formatDate(invite.expiresAt)}
                  {invite.note ? ` · ${invite.note}` : ""} · por{" "}
                  {invite.createdBy}
                </p>
              </div>
              {invite.state === "ACTIVE" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setTarget(invite)}
                >
                  Cancelar
                </Button>
              )}
            </li>
          ))}
        </ul>
      </CardContent>

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && setTarget(null)}
        title="Cancelar convite?"
        description="O link para de funcionar. Os cadastros já enviados continuam aguardando a sua decisão."
        confirmLabel="Cancelar convite"
        destructive
        onConfirm={() =>
          target &&
          revoke.mutate(target.id, {
            onSuccess: () => toast.success("Convite cancelado."),
          })
        }
      />
    </Card>
  );
}
