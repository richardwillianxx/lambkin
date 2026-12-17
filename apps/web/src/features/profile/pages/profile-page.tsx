import {
  CheckCircle2,
  Grid3x3,
  Heart,
  KeyRound,
  Pencil,
  UserRound,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import { InfoRow } from "@/components/shared/info-row";
import { PageContainer } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MyPostsGrid } from "@/features/profile/components/my-posts-grid";
import { useMyProfile } from "@/features/profile/api";
import { LikedList } from "@/features/posts/components/liked-list";
import { SessionsCard } from "@/features/profile/components/sessions-card";
import { ImageAuthorizationCard } from "@/features/profile/components/image-authorization-card";
import { cn } from "@/lib/utils";
import {
  formatDate,
  formatPhone,
  genderLabels,
  roleLabels,
} from "@/lib/format";

type ProfileTab = "posts" | "liked" | "data";

const tabs: { value: ProfileTab; label: string; icon: typeof Grid3x3 }[] = [
  { value: "posts", label: "Publicações", icon: Grid3x3 },
  { value: "liked", label: "Curtidas", icon: Heart },
  { value: "data", label: "Meus dados", icon: UserRound },
];

function Stat({
  value,
  label,
}: {
  value: number;
  /** [singular, plural] */
  label: [string, string];
}) {
  return (
    <div className="text-center sm:text-left">
      <p className="text-lg leading-tight font-semibold tabular-nums">
        {value}
      </p>
      <p className="text-xs text-muted-foreground">
        {value === 1 ? label[0] : label[1]}
      </p>
    </div>
  );
}

export function ProfilePage() {
  const profile = useMyProfile();
  const [params, setParams] = useSearchParams();
  const tab: ProfileTab =
    params.get("aba") === "curtidas"
      ? "liked"
      : params.get("aba") === "dados"
        ? "data"
        : "posts";
  const selectTab = (next: ProfileTab) =>
    setParams(
      next === "posts" ? {} : { aba: next === "liked" ? "curtidas" : "dados" },
      { replace: true },
    );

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
      <h1 className="sr-only">Meu perfil</h1>
      <section className="mb-6 flex flex-col items-center gap-5 sm:flex-row sm:items-start sm:gap-8">
        <UserAvatar name={person.fullName} seed={account.id} size="lg" />
        <div className="min-w-0 flex-1 space-y-4 text-center sm:text-left">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h2 className="text-xl font-semibold">{person.preferredName}</h2>
              <p className="text-sm text-muted-foreground">
                @{account.username} · {person.congregation.name}
              </p>
            </div>
            <div className="flex gap-2 sm:ml-auto">
              <Button asChild variant="outline" size="sm">
                <Link to="/profile/edit">
                  <Pencil className="size-4" />
                  Editar contatos
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/profile/password">
                  <KeyRound className="size-4" />
                  Senha
                </Link>
              </Button>
            </div>
          </div>
          <div className="flex justify-center gap-8 sm:justify-start">
            <Stat
              value={profile.data.stats.posts}
              label={["publicação", "publicações"]}
            />
            <Stat
              value={profile.data.stats.reactionsReceived}
              label={["curtida recebida", "curtidas recebidas"]}
            />
            <Stat
              value={profile.data.stats.reactionsGiven}
              label={["curtida dada", "curtidas dadas"]}
            />
          </div>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <StatusBadge tone="primary">{roleLabels[person.role]}</StatusBadge>
            {account.isSystemAdmin && (
              <StatusBadge tone="warning">Administrador</StatusBadge>
            )}
          </div>
        </div>
      </section>

      <div
        role="tablist"
        aria-label="Seções do perfil"
        className="mb-6 flex justify-center gap-1 border-b sm:justify-start"
      >
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => selectTab(item.value)}
            className={cn(
              "-mb-px flex h-11 items-center gap-2 border-b-2 px-4 text-sm font-semibold transition-colors",
              tab === item.value
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <item.icon className="size-4" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === "posts" && <MyPostsGrid userId={account.id} />}
      {tab === "liked" && <LikedList />}
      {tab === "data" && (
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
      )}
    </PageContainer>
  );
}
