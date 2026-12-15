import { CheckCircle2, KeyRound, Pencil } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { InfoRow } from "@/components/shared/info-row";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMyProfile } from "@/features/profile/api";
import { LikedList } from "@/features/posts/components/liked-list";
import { SessionsCard } from "@/features/profile/components/sessions-card";
import { ImageAuthorizationCard } from "@/features/profile/components/image-authorization-card";
import { cn } from "@/lib/utils";
import { FeedList } from "@/features/posts/components/feed-list";
import {
  formatDate,
  formatPhone,
  genderLabels,
  roleLabels,
} from "@/lib/format";

/** Minhas publicações / Minhas curtidas. */
function ProfileActivity({ userId }: { userId: number }) {
  const [tab, setTab] = useState<"posts" | "liked">("posts");

  return (
    <section className="mt-10 max-w-2xl">
      <div className="mb-4 flex gap-2" role="tablist">
        {[
          { value: "posts" as const, label: "Minhas publicações" },
          { value: "liked" as const, label: "Minhas curtidas" },
        ].map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => setTab(item.value)}
            className={cn(
              "h-9 rounded-lg px-3 text-sm font-semibold transition-colors",
              tab === item.value
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-muted",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {tab === "posts" ? <FeedList authorUserId={userId} /> : <LikedList />}
    </section>
  );
}

export function ProfilePage() {
  const profile = useMyProfile();

  if (profile.isPending)
    return (
      <PageContainer>
        <DetailSkeleton />
      </PageContainer>
    );
  if (profile.isError)
    return (
      <PageContainer>
        <QueryError error={profile.error} onRetry={() => profile.refetch()} />
      </PageContainer>
    );

  const { person, account } = profile.data;
  const address = [
    [person.street, person.number].filter(Boolean).join(", "),
    person.complement,
    person.district,
    [person.city, person.state].filter(Boolean).join(" - "),
    person.zipCode,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <PageContainer>
      <PageHeader
        title="Meu perfil"
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/profile/password">
                <KeyRound className="size-4" />
                Alterar senha
              </Link>
            </Button>
            <Button asChild>
              <Link to="/profile/edit">
                <Pencil className="size-4" />
                Editar contatos
              </Link>
            </Button>
          </>
        }
      />

      <Card className="mb-6 border-border/80 py-0 shadow-[var(--shadow-card)]">
        <CardContent className="flex flex-col items-center gap-4 p-6 text-center sm:flex-row sm:text-left">
          <UserAvatar name={person.fullName} seed={account.id} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold">{person.fullName}</h2>
            <p className="text-sm text-muted-foreground">
              @{account.username} · {person.congregation.name}
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
              <StatusBadge tone="primary">
                {roleLabels[person.role]}
              </StatusBadge>
              {account.isSystemAdmin && (
                <StatusBadge tone="warning">Administrador</StatusBadge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80 shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="text-base">Dados pessoais</CardTitle>
            <p className="text-xs text-muted-foreground">
              Nome, nascimento e função são atualizados pela administração.
            </p>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border">
              <InfoRow
                label="Como prefere ser chamado"
                value={person.preferredName}
              />
              <InfoRow
                label="Nascimento"
                value={`${formatDate(person.birthDate)} (${person.age} anos)`}
              />
              <InfoRow label="Gênero" value={genderLabels[person.gender]} />
            </dl>
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="text-base">Contato</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border">
              <InfoRow
                label="E-mail"
                value={
                  person.email ? (
                    <span className="inline-flex items-center gap-1.5">
                      {person.email}
                      {account.emailVerifiedAt && (
                        <CheckCircle2
                          className="size-4 text-success"
                          aria-label="verificado"
                        />
                      )}
                    </span>
                  ) : (
                    "—"
                  )
                }
              />
              <InfoRow
                label="WhatsApp"
                value={
                  person.whatsapp ? (
                    <span className="inline-flex items-center gap-1.5">
                      {formatPhone(person.whatsapp)}
                      {account.whatsappVerifiedAt && (
                        <CheckCircle2
                          className="size-4 text-success"
                          aria-label="verificado"
                        />
                      )}
                    </span>
                  ) : (
                    "—"
                  )
                }
              />
              <InfoRow label="Endereço" value={address || "—"} />
            </dl>
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <ImageAuthorizationCard profile={profile.data} />
        </div>

        <div className="lg:col-span-2">
          <SessionsCard />
        </div>
      </div>

      <ProfileActivity userId={account.id} />
    </PageContainer>
  );
}
