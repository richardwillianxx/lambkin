import {
  BadgeCheck,
  KeyRound,
  Pencil,
  Plus,
  ShieldCheck,
  ShieldOff,
  UserPlus,
  UserX,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

import { useCurrentUser } from "@/app/providers/use-auth";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { InfoRow } from "@/components/shared/info-row";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CreateAccountDialog,
  ResetPasswordDialog,
} from "@/features/people/components/account-dialogs";
import { LinkGuardianDialog } from "@/features/people/components/link-guardian-dialog";
import {
  useMarkAccountVerified,
  usePerson,
  useSavePerson,
  useUnlinkGuardian,
  useUpdateAccount,
} from "@/features/people/api";
import type { PersonDetail, VerificationChannel } from "@/lib/api/types";
import {
  formatDate,
  formatDateTime,
  formatPhone,
  genderLabels,
  relationshipLabels,
  roleLabels,
} from "@/lib/format";

type Confirm = {
  title: string;
  description: string;
  label: string;
  destructive?: boolean;
  run: () => void;
};

export function PersonDetailsPage() {
  const personId = Number(useParams().personId);
  const person = usePerson(personId);

  if (person.isPending)
    return (
      <PageContainer>
        <DetailSkeleton />
      </PageContainer>
    );
  if (person.isError)
    return (
      <PageContainer>
        <QueryError error={person.error} onRetry={() => person.refetch()} />
      </PageContainer>
    );

  return <PersonDetails person={person.data} />;
}

function PersonDetails({ person }: { person: PersonDetail }) {
  const me = useCurrentUser();
  const savePerson = useSavePerson();
  const updateAccount = useUpdateAccount();
  const markVerified = useMarkAccountVerified();
  const unlinkGuardian = useUnlinkGuardian();
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [dialog, setDialog] = useState<
    "account" | "password" | "guardian" | null
  >(null);

  const account = person.account;
  const isMe = account?.id === me.id;
  const verified = Boolean(
    account?.email_verified_at || account?.whatsapp_verified_at,
  );
  const done = (message: string) => ({
    onSuccess: () => toast.success(message),
  });

  function verifyChannel(): VerificationChannel | null {
    if (person.email) return "EMAIL";
    if (person.whatsapp) return "WHATSAPP";
    return null;
  }

  const address = [
    [person.street, person.number].filter(Boolean).join(", "),
    person.complement,
    person.district,
    [person.city, person.state].filter(Boolean).join(" - "),
    person.zip_code,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <PageContainer>
      <PageHeader
        backTo="/admin/people"
        backLabel="Pessoas"
        title={person.full_name}
        description={`${roleLabels[person.role]} · ${person.congregations.name}`}
        actions={
          <Button asChild variant="outline">
            <Link to={`/admin/people/${person.id}/edit`}>
              <Pencil className="size-4" />
              Editar cadastro
            </Link>
          </Button>
        }
      />

      {person.status === "I" && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <span>
            Esta pessoa está inativa e não consegue acessar o sistema.
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              savePerson.mutate(
                { id: person.id, status: "A" },
                done("Pessoa reativada."),
              )
            }
          >
            Reativar
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80 shadow-[var(--shadow-card)]">
          <CardHeader className="flex flex-row items-center gap-3">
            <UserAvatar name={person.full_name} seed={person.id} />
            <div>
              <CardTitle className="text-base">
                {person.preferred_name}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Cadastrado em {formatDate(person.created_at)}
              </p>
            </div>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border">
              <InfoRow
                label="Nascimento"
                value={`${formatDate(person.birth_date)} (${person.age} anos)`}
              />
              <InfoRow label="Gênero" value={genderLabels[person.gender]} />
              <InfoRow label="E-mail" value={person.email ?? "—"} />
              <InfoRow label="WhatsApp" value={formatPhone(person.whatsapp)} />
              <InfoRow label="Endereço" value={address || "—"} />
              {person.notes && (
                <InfoRow label="Observações" value={person.notes} />
              )}
            </dl>
            {person.status === "A" && !isMe && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-3 text-destructive"
                onClick={() =>
                  setConfirm({
                    title: "Inativar pessoa?",
                    description:
                      "Ela deixa de aparecer nas listas ativas e, se tiver conta, perde o acesso.",
                    label: "Inativar",
                    destructive: true,
                    run: () =>
                      savePerson.mutate(
                        { id: person.id, status: "I" },
                        done("Pessoa inativada."),
                      ),
                  })
                }
              >
                <UserX className="size-4" />
                Inativar pessoa
              </Button>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="text-base">Conta de acesso</CardTitle>
          </CardHeader>
          <CardContent>
            {!account ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Esta pessoa ainda não tem login. Nem todo membro precisa de
                  conta (por exemplo, crianças pequenas).
                </p>
                <Button
                  onClick={() => setDialog("account")}
                  disabled={person.status !== "A"}
                >
                  <UserPlus className="size-4" />
                  Criar conta
                </Button>
              </div>
            ) : (
              <>
                <dl className="divide-y divide-border">
                  <InfoRow label="Usuário" value={`@${account.username}`} />
                  <InfoRow
                    label="Situação"
                    value={
                      <StatusBadge
                        tone={account.status === "A" ? "success" : "danger"}
                      >
                        {account.status === "A" ? "Ativa" : "Inativa"}
                      </StatusBadge>
                    }
                  />
                  <InfoRow
                    label="Verificação"
                    value={
                      verified ? (
                        <StatusBadge tone="success">Verificada</StatusBadge>
                      ) : (
                        <StatusBadge tone="warning">
                          Aguardando primeiro acesso
                        </StatusBadge>
                      )
                    }
                  />
                  <InfoRow
                    label="Administrador"
                    value={account.is_system_admin ? "Sim" : "Não"}
                  />
                  <InfoRow
                    label="Criada em"
                    value={formatDateTime(account.created_at)}
                  />
                </dl>

                <div className="mt-4 flex flex-wrap gap-2">
                  {!verified && verifyChannel() && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setConfirm({
                          title: "Confirmar conta manualmente?",
                          description:
                            "Use quando você já conferiu o contato da pessoa. Ela poderá entrar sem código.",
                          label: "Confirmar",
                          run: () =>
                            markVerified.mutate(
                              {
                                personId: person.id,
                                channel: verifyChannel()!,
                              },
                              done("Conta confirmada."),
                            ),
                        })
                      }
                    >
                      <BadgeCheck className="size-4" />
                      Confirmar manualmente
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDialog("password")}
                  >
                    <KeyRound className="size-4" />
                    Redefinir senha
                  </Button>
                  {!isMe && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setConfirm({
                            title: account.is_system_admin
                              ? "Remover acesso de administrador?"
                              : "Tornar administrador?",
                            description: account.is_system_admin
                              ? "A pessoa perde o acesso à área administrativa imediatamente."
                              : "A pessoa poderá gerenciar pessoas, contas e congregações.",
                            label: account.is_system_admin
                              ? "Remover"
                              : "Tornar administrador",
                            destructive: account.is_system_admin,
                            run: () =>
                              updateAccount.mutate(
                                {
                                  personId: person.id,
                                  isSystemAdmin: !account.is_system_admin,
                                },
                                done("Permissão atualizada."),
                              ),
                          })
                        }
                      >
                        {account.is_system_admin ? (
                          <ShieldOff className="size-4" />
                        ) : (
                          <ShieldCheck className="size-4" />
                        )}
                        {account.is_system_admin
                          ? "Remover admin"
                          : "Tornar admin"}
                      </Button>
                      <Button
                        size="sm"
                        variant={
                          account.status === "A" ? "destructive" : "outline"
                        }
                        onClick={() =>
                          account.status === "A"
                            ? setConfirm({
                                title: "Inativar conta?",
                                description:
                                  "A pessoa é desconectada e não consegue mais entrar até ser reativada.",
                                label: "Inativar",
                                destructive: true,
                                run: () =>
                                  updateAccount.mutate(
                                    { personId: person.id, status: "I" },
                                    done("Conta inativada."),
                                  ),
                              })
                            : updateAccount.mutate(
                                { personId: person.id, status: "A" },
                                done("Conta reativada."),
                              )
                        }
                      >
                        {account.status === "A"
                          ? "Inativar conta"
                          : "Reativar conta"}
                      </Button>
                    </>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-[var(--shadow-card)]">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Responsáveis</CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDialog("guardian")}
              disabled={person.status !== "A"}
            >
              <Plus className="size-4" />
              Vincular
            </Button>
          </CardHeader>
          <CardContent>
            {person.guardians.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {person.age < 12
                  ? "Menores de 12 anos precisam de um responsável com conta para ter login."
                  : "Nenhum responsável vinculado."}
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {person.guardians.map((link) => (
                  <li key={link.id} className="flex items-center gap-3 py-3">
                    <UserAvatar
                      name={link.guardian.full_name}
                      seed={link.guardian.id}
                      size="sm"
                    />
                    <Link
                      to={`/admin/people/${link.guardian.id}`}
                      className="min-w-0 flex-1 hover:underline"
                    >
                      <span className="block truncate text-sm font-medium">
                        {link.guardian.full_name}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {relationshipLabels[link.relationship]}
                      </span>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Desvincular ${link.guardian.full_name}`}
                      onClick={() =>
                        setConfirm({
                          title: "Desvincular responsável?",
                          description: `${link.guardian.full_name} deixa de ser responsável por ${person.preferred_name}.`,
                          label: "Desvincular",
                          destructive: true,
                          run: () =>
                            unlinkGuardian.mutate(
                              {
                                personId: person.id,
                                guardianPersonId: link.guardian.id,
                              },
                              done("Responsável desvinculado."),
                            ),
                        })
                      }
                    >
                      <X className="size-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            {person.dependents.length > 0 && (
              <>
                <p className="mt-5 mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  É responsável por
                </p>
                <ul className="space-y-1">
                  {person.dependents.map((link) => (
                    <li key={link.id}>
                      <Link
                        to={`/admin/people/${link.child.id}`}
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        {link.child.full_name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="text-base">Autorização de imagem</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border">
              <InfoRow
                label="Situação"
                value={
                  <StatusBadge
                    tone={
                      person.imageAuthorization.status === "AUTHORIZED"
                        ? "success"
                        : "neutral"
                    }
                  >
                    {person.imageAuthorization.status === "AUTHORIZED"
                      ? "Autorizado"
                      : "Não autorizado"}
                  </StatusBadge>
                }
              />
              {person.imageAuthorization.acceptedAt && (
                <InfoRow
                  label="Desde"
                  value={formatDateTime(person.imageAuthorization.acceptedAt)}
                />
              )}
              {person.imageAuthorization.authorizedBy && (
                <InfoRow
                  label="Autorizado por"
                  value={person.imageAuthorization.authorizedBy.full_name}
                />
              )}
              {person.imageAuthorization.termsVersion && (
                <InfoRow
                  label="Versão do termo"
                  value={person.imageAuthorization.termsVersion}
                />
              )}
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">
              {person.imageAuthorization.requiresGuardian
                ? "Menor de 12 anos: quem autoriza é o responsável, pelo próprio perfil."
                : "A própria pessoa autoriza pelo perfil dela."}
            </p>
          </CardContent>
        </Card>
      </div>

      {account === null && (
        <CreateAccountDialog
          personId={person.id}
          open={dialog === "account"}
          onOpenChange={(open) => setDialog(open ? "account" : null)}
          suggestedUsername={person.preferred_name
            .normalize("NFD")
            .replace(/[̀-ͯ]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ".")
            .replace(/^\.+|\.+$/g, "")}
        />
      )}
      <ResetPasswordDialog
        personId={person.id}
        open={dialog === "password"}
        onOpenChange={(open) => setDialog(open ? "password" : null)}
      />
      <LinkGuardianDialog
        personId={person.id}
        excludeIds={person.guardians.map((link) => link.guardian.id)}
        open={dialog === "guardian"}
        onOpenChange={(open) => setDialog(open ? "guardian" : null)}
      />

      {confirm && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setConfirm(null)}
          title={confirm.title}
          description={confirm.description}
          confirmLabel={confirm.label}
          destructive={confirm.destructive}
          onConfirm={confirm.run}
        />
      )}
    </PageContainer>
  );
}
