import { Crown, Medal, Trophy } from "lucide-react";
import { useState } from "react";

import { useCurrentUser } from "@/app/providers/use-auth";
import { EmptyState } from "@/components/shared/empty-state";
import { ExportButton } from "@/components/shared/export-button";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Card, CardContent } from "@/components/ui/card";
import { useGeneralRanking } from "@/features/ranking/api";
import type { GeneralRankingEntry } from "@/lib/api/types";
import { pluralize } from "@/lib/format";
import { isAdmin } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export function RankingPage() {
  const user = useCurrentUser();
  const [scope, setScope] = useState<"congregation" | "all">("congregation");
  const ranking = useGeneralRanking(
    scope === "congregation" ? user.congregation.id : undefined,
    100,
  );

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Quizzes"
        title="Ranking"
        description="Soma da melhor pontuação de cada pessoa em cada quiz publicado."
        actions={
          isAdmin(user) && (
            <ExportButton
              path="/admin/exports/ranking.xlsx"
              query={{
                congregationId:
                  scope === "congregation" ? user.congregation.id : undefined,
              }}
            />
          )
        }
      />

      <div role="tablist" className="mb-6 inline-flex rounded-xl bg-muted p-1">
        {[
          { value: "congregation" as const, label: user.congregation.name },
          { value: "all" as const, label: "Geral" },
        ].map((option) => (
          <button
            key={option.value}
            role="tab"
            type="button"
            aria-selected={scope === option.value}
            onClick={() => setScope(option.value)}
            className={cn(
              "max-w-[200px] truncate rounded-lg px-4 py-1.5 text-sm font-medium transition-colors",
              scope === option.value
                ? "bg-surface text-foreground shadow-sm"
                : "text-muted-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {ranking.isPending ? (
        <ListSkeleton rows={5} />
      ) : ranking.isError ? (
        <QueryError error={ranking.error} onRetry={() => ranking.refetch()} />
      ) : ranking.data.items.length === 0 ? (
        <EmptyState
          title="Ranking vazio por enquanto"
          description="Quando os quizzes forem respondidos, as posições aparecem aqui."
        />
      ) : (
        <>
          {ranking.data.me && (
            <Card className="mb-6 border-0 bg-primary py-0 text-primary-foreground shadow-[var(--shadow-card)]">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-primary-foreground/15 text-lg font-semibold">
                  #{ranking.data.me.position}
                </div>
                <div>
                  <p className="text-sm opacity-80">Sua posição</p>
                  <p className="text-lg font-semibold">
                    {pluralize(ranking.data.me.totalScore, "ponto", "pontos")}{" "}
                    em{" "}
                    {pluralize(ranking.data.me.quizzesCount, "quiz", "quizzes")}
                  </p>
                </div>
                <p className="ml-auto hidden text-sm opacity-80 sm:block">
                  de {ranking.data.totalParticipants} participantes
                </p>
              </CardContent>
            </Card>
          )}

          <Podium entries={ranking.data.items.slice(0, 3)} meId={user.id} />

          <Card className="border-border/80 py-0 shadow-[var(--shadow-card)]">
            <CardContent className="p-2 sm:p-3">
              <ol>
                {ranking.data.items.map((entry) => (
                  <RankingRow
                    key={entry.userId}
                    entry={entry}
                    isMe={entry.userId === user.id}
                  />
                ))}
              </ol>
            </CardContent>
          </Card>
        </>
      )}
    </PageContainer>
  );
}

function Podium({
  entries,
  meId,
}: {
  entries: GeneralRankingEntry[];
  meId: number;
}) {
  if (entries.length < 3) return null;
  const order = [entries[1], entries[0], entries[2]];
  const icons = { 1: Crown, 2: Medal, 3: Trophy } as const;

  return (
    <div className="mb-6 grid grid-cols-3 items-end gap-3">
      {order.map((entry) => {
        const Icon = icons[entry.position as 1 | 2 | 3];
        return (
          <div
            key={entry.userId}
            className={cn(
              "flex flex-col items-center rounded-2xl border bg-card p-4 text-center shadow-[var(--shadow-card)]",
              entry.position === 1 && "pb-8",
              entry.userId === meId && "border-primary",
            )}
          >
            <Icon
              className={cn(
                "mb-2 size-5",
                entry.position === 1
                  ? "text-highlight"
                  : "text-muted-foreground",
              )}
            />
            <UserAvatar
              name={entry.user?.person.full_name}
              seed={entry.userId}
              size={entry.position === 1 ? "lg" : "default"}
            />
            <p className="mt-2 w-full truncate text-sm font-semibold">
              {entry.user?.person.preferred_name}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {entry.totalScore} pts
            </p>
          </div>
        );
      })}
    </div>
  );
}

function RankingRow({
  entry,
  isMe,
}: {
  entry: GeneralRankingEntry;
  isMe: boolean;
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-3",
        isMe && "bg-primary-soft",
      )}
    >
      <span className="w-7 text-center text-sm font-semibold text-primary tabular-nums">
        {entry.position}
      </span>
      <UserAvatar
        name={entry.user?.person.full_name}
        seed={entry.userId}
        size="sm"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {entry.user?.person.preferred_name ?? "—"}
          {isMe && <span className="ml-1 text-xs text-primary">(você)</span>}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {entry.user?.person.congregations?.name} ·{" "}
          {pluralize(entry.quizzesCount, "quiz", "quizzes")}
        </p>
      </div>
      <span className="text-sm font-semibold tabular-nums">
        {entry.totalScore} pts
      </span>
    </li>
  );
}
