import { useState } from "react";

import { useCurrentUser } from "@/app/providers/use-auth";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { UserAvatar } from "@/components/shared/user-avatar";
import { useQuizRanking } from "@/features/quizzes/api";
import { cn } from "@/lib/utils";

export function QuizRankingList({ quizId }: { quizId: number }) {
  const user = useCurrentUser();
  const [scope, setScope] = useState<"congregation" | "all">("congregation");
  const ranking = useQuizRanking(
    quizId,
    scope === "congregation" ? user.congregation.id : undefined,
  );

  return (
    <div>
      <div role="tablist" className="mb-4 inline-flex rounded-xl bg-muted p-1">
        {[
          { value: "congregation" as const, label: "Minha congregação" },
          { value: "all" as const, label: "Geral" },
        ].map((option) => (
          <button
            key={option.value}
            role="tab"
            type="button"
            aria-selected={scope === option.value}
            onClick={() => setScope(option.value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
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
        <ListSkeleton rows={3} />
      ) : ranking.isError ? (
        <QueryError error={ranking.error} onRetry={() => ranking.refetch()} />
      ) : ranking.data.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Ninguém respondeu ainda.
        </p>
      ) : (
        <ol className="divide-y divide-border">
          {ranking.data.map((entry) => {
            const isMe = entry.user.id === user.id;
            return (
              <li
                key={entry.attemptId}
                className={cn(
                  "flex items-center gap-3 py-3",
                  isMe && "rounded-xl bg-primary-soft px-3",
                )}
              >
                <span className="w-6 text-center text-sm font-semibold text-primary tabular-nums">
                  {entry.position}
                </span>
                <UserAvatar
                  name={entry.user.person.full_name}
                  seed={entry.user.id}
                  size="sm"
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {entry.user.person.preferred_name}
                  {isMe && (
                    <span className="ml-1 text-xs text-primary">(você)</span>
                  )}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {entry.correctAnswers}/{entry.totalQuestions} acertos
                </span>
                <span className="w-14 text-right text-sm font-semibold tabular-nums">
                  {entry.score} pts
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
