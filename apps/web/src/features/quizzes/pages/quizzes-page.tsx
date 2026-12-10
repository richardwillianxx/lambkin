import { CheckCircle2, Pencil, Play, Plus, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { useCurrentUser } from "@/app/providers/use-auth";
import { EmptyState } from "@/components/shared/empty-state";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useQuizzes } from "@/features/quizzes/api";
import { QuizStateBadge } from "@/features/quizzes/components/quiz-state-badge";
import type { QuizListItem } from "@/lib/api/types";
import { pluralize } from "@/lib/format";
import { canCreateQuiz } from "@/lib/permissions";
import { cn } from "@/lib/utils";

type Tab = "available" | "done" | "manage";

export function QuizzesPage() {
  const user = useCurrentUser();
  const quizzes = useQuizzes();
  const canManage = canCreateQuiz(user);
  const [tab, setTab] = useState<Tab>("available");

  const groups = useMemo(() => {
    const list = quizzes.data ?? [];
    return {
      available: list.filter(
        (quiz) =>
          quiz.quiz_state === "ACTIVE" &&
          quiz.myAttemptsCount < quiz.max_attempts,
      ),
      done: list.filter(
        (quiz) => quiz.quiz_state !== "DRAFT" && quiz.myAttemptsCount > 0,
      ),
      manage: list.filter((quiz) => quiz.canManage),
    };
  }, [quizzes.data]);

  const tabs: { value: Tab; label: string; count: number }[] = [
    {
      value: "available",
      label: "Disponíveis",
      count: groups.available.length,
    },
    { value: "done", label: "Resultados", count: groups.done.length },
    ...(canManage
      ? [
          {
            value: "manage" as const,
            label: "Gerenciar",
            count: groups.manage.length,
          },
        ]
      : []),
  ];

  const current = groups[tab];

  return (
    <PageContainer size="wide">
      <PageHeader
        eyebrow="Aprendizado"
        title="Quizzes"
        description="Teste seus conhecimentos e acompanhe seu desempenho."
        actions={
          canManage && (
            <Button asChild>
              <Link to="/quizzes/new">
                <Plus className="size-4" />
                Novo quiz
              </Link>
            </Button>
          )
        }
      />

      <div role="tablist" className="mb-7 flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Button
            key={item.value}
            role="tab"
            size="sm"
            variant={tab === item.value ? "default" : "ghost"}
            aria-selected={tab === item.value}
            onClick={() => setTab(item.value)}
          >
            {item.label}
            <span
              className={cn(
                "rounded-full px-1.5 text-xs tabular-nums",
                tab === item.value ? "bg-primary-foreground/20" : "bg-muted",
              )}
            >
              {item.count}
            </span>
          </Button>
        ))}
      </div>

      {quizzes.isPending ? (
        <ListSkeleton />
      ) : quizzes.isError ? (
        <QueryError error={quizzes.error} onRetry={() => quizzes.refetch()} />
      ) : current.length === 0 ? (
        <EmptyState
          title={
            tab === "available"
              ? "Nenhum quiz disponível agora"
              : tab === "done"
                ? "Você ainda não respondeu quizzes"
                : "Você ainda não criou quizzes"
          }
          description={
            tab === "manage"
              ? "Crie um quiz, adicione as perguntas e publique para a comunidade."
              : "Quando um novo quiz for publicado, ele aparece aqui."
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {current.map((quiz) => (
            <QuizCard key={quiz.id} quiz={quiz} mode={tab} />
          ))}
        </div>
      )}
    </PageContainer>
  );
}

function QuizCard({ quiz, mode }: { quiz: QuizListItem; mode: Tab }) {
  const attemptsLeft = quiz.max_attempts - quiz.myAttemptsCount;

  return (
    <Card className="border-border/80 py-0 shadow-[var(--shadow-card)]">
      <CardContent className="flex h-full flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <QuizStateBadge state={quiz.quiz_state} />
          {mode === "done" && <CheckCircle2 className="size-5 text-success" />}
        </div>

        <h2 className="mt-4 text-lg font-semibold">
          <Link to={`/quizzes/${quiz.id}`} className="hover:underline">
            {quiz.title}
          </Link>
        </h2>
        {quiz.description && (
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
            {quiz.description}
          </p>
        )}

        <p className="mt-2 text-sm text-muted-foreground">
          {pluralize(quiz.questionCount, "pergunta", "perguntas")} ·{" "}
          {pluralize(quiz.totalPoints, "ponto", "pontos")}
          {mode === "available" &&
            ` · ${pluralize(attemptsLeft, "tentativa restante", "tentativas restantes")}`}
        </p>

        {mode === "done" && quiz.myBestScore !== null && (
          <div className="mt-4 flex gap-7">
            <Metric
              label="Melhor pontuação"
              value={`${quiz.myBestScore}/${quiz.totalPoints}`}
            />
            <Metric
              label="Acertos"
              value={`${quiz.myBestCorrectAnswers}/${quiz.questionCount}`}
            />
          </div>
        )}

        <div className="mt-auto flex flex-wrap gap-2 pt-6">
          {mode === "available" && (
            <Button asChild>
              <Link to={`/quizzes/${quiz.id}/play`}>
                <Play className="size-4" />
                {quiz.myAttemptsCount > 0 ? "Tentar de novo" : "Participar"}
              </Link>
            </Button>
          )}
          {mode === "done" && (
            <Button asChild variant="outline">
              <Link to={`/quizzes/${quiz.id}`}>
                <Trophy className="size-4" />
                Resultados e ranking
              </Link>
            </Button>
          )}
          {mode === "manage" && (
            <>
              <Button asChild variant="outline">
                <Link to={`/quizzes/${quiz.id}`}>Abrir</Link>
              </Button>
              {quiz.quiz_state === "DRAFT" && (
                <Button asChild variant="ghost">
                  <Link to={`/quizzes/${quiz.id}/questions`}>
                    <Pencil className="size-4" />
                    Perguntas
                  </Link>
                </Button>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
