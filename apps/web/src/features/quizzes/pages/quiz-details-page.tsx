import { Lock, Pencil, Play, Rocket, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useChangeQuizState,
  useDeleteQuiz,
  useMyAttempts,
  useQuiz,
} from "@/features/quizzes/api";
import { QuizRankingList } from "@/features/quizzes/components/quiz-ranking-list";
import { QuizStateBadge } from "@/features/quizzes/components/quiz-state-badge";
import { formatDateTime, pluralize } from "@/lib/format";

type PendingAction = "publish" | "close" | "delete" | null;

export function QuizDetailsPage() {
  const quizId = Number(useParams().quizId);
  const navigate = useNavigate();
  const quiz = useQuiz(quizId);
  const isPublished = quiz.data ? quiz.data.quiz_state !== "DRAFT" : false;
  const attempts = useMyAttempts(quizId, isPublished);
  const changeState = useChangeQuizState();
  const deleteQuiz = useDeleteQuiz();
  const [pending, setPending] = useState<PendingAction>(null);

  if (quiz.isPending)
    return (
      <PageContainer>
        <DetailSkeleton />
      </PageContainer>
    );
  if (quiz.isError)
    return (
      <PageContainer>
        <QueryError error={quiz.error} onRetry={() => quiz.refetch()} />
      </PageContainer>
    );

  const data = quiz.data;
  const attemptsLeft = data.max_attempts - data.myAttemptsCount;
  const canPlay = data.quiz_state === "ACTIVE" && attemptsLeft > 0;

  const confirmations = {
    publish: {
      title: "Publicar quiz?",
      description:
        "Depois de publicado, perguntas e respostas não podem mais ser alteradas.",
      label: "Publicar",
      run: () =>
        changeState.mutate(
          { id: quizId, quizState: "ACTIVE" },
          { onSuccess: () => toast.success("Quiz publicado!") },
        ),
    },
    close: {
      title: "Encerrar quiz?",
      description:
        "Ninguém mais poderá responder. O ranking fica disponível. Essa ação não pode ser desfeita.",
      label: "Encerrar",
      run: () =>
        changeState.mutate(
          { id: quizId, quizState: "CLOSED" },
          { onSuccess: () => toast.success("Quiz encerrado.") },
        ),
    },
    delete: {
      title: "Excluir quiz?",
      description: "O rascunho e suas perguntas serão removidos.",
      label: "Excluir",
      run: () =>
        deleteQuiz.mutate(quizId, {
          onSuccess: () => {
            toast.success("Quiz excluído.");
            navigate("/quizzes", { replace: true });
          },
        }),
    },
  } as const;

  const confirmation = pending ? confirmations[pending] : null;

  return (
    <PageContainer>
      <PageHeader
        backTo="/quizzes"
        backLabel="Quizzes"
        title={data.title}
        description={data.description ?? undefined}
        actions={
          canPlay && (
            <Button asChild size="lg">
              <Link to={`/quizzes/${quizId}/play`}>
                <Play className="size-4" />
                {data.myAttemptsCount > 0 ? "Tentar de novo" : "Participar"}
              </Link>
            </Button>
          )
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <QuizStateBadge state={data.quiz_state} />
        <span>{pluralize(data.questionCount, "pergunta", "perguntas")}</span>
        <span>·</span>
        <span>{pluralize(data.totalPoints, "ponto", "pontos")}</span>
        <span>·</span>
        <span>
          {pluralize(
            data.max_attempts,
            "tentativa por pessoa",
            "tentativas por pessoa",
          )}
        </span>
      </div>

      {data.canManage && (
        <Card className="mb-6 border-border/80 shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="text-base">Gerenciar</CardTitle>
            <p className="text-sm text-muted-foreground">
              {data.quiz_state === "DRAFT"
                ? "Monte as perguntas e publique quando estiver pronto."
                : data.quiz_state === "ACTIVE"
                  ? "O quiz está aberto para respostas."
                  : "Quiz encerrado. Só o ranking continua visível."}
            </p>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {data.quiz_state === "DRAFT" && (
              <>
                <Button asChild variant="outline">
                  <Link to={`/quizzes/${quizId}/questions`}>
                    <Pencil className="size-4" />
                    Editar perguntas
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to={`/quizzes/${quizId}/edit`}>Editar informações</Link>
                </Button>
                <Button
                  onClick={() => setPending("publish")}
                  disabled={data.questionCount === 0}
                >
                  <Rocket className="size-4" />
                  Publicar
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setPending("delete")}
                >
                  <Trash2 className="size-4" />
                  Excluir
                </Button>
              </>
            )}
            {data.quiz_state === "ACTIVE" && (
              <Button variant="outline" onClick={() => setPending("close")}>
                <Lock className="size-4" />
                Encerrar quiz
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {isPublished && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <Card className="border-border/80 shadow-[var(--shadow-card)]">
            <CardHeader>
              <CardTitle className="text-base">Minhas tentativas</CardTitle>
              <p className="text-sm text-muted-foreground">
                {data.myAttemptsCount} de {data.max_attempts} usadas
                {data.myCancelledCount > 0 &&
                  ` (${pluralize(data.myCancelledCount, "cancelada", "canceladas")})`}
              </p>
            </CardHeader>
            <CardContent>
              {attempts.isPending ? null : attempts.isError ? (
                <QueryError error={attempts.error} />
              ) : attempts.data.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Você ainda não respondeu.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {attempts.data.map((attempt) => (
                    <li key={attempt.id}>
                      <Link
                        to={`/quizzes/${quizId}/attempts/${attempt.id}`}
                        className="flex items-center justify-between gap-3 py-3 hover:text-primary"
                      >
                        <span className="text-sm">
                          {formatDateTime(attempt.created_at)}
                        </span>
                        <span className="text-sm font-semibold tabular-nums">
                          {attempt.score} pts · {attempt.correct_answers}/
                          {attempt.total_questions}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card
            id="ranking"
            className="border-border/80 shadow-[var(--shadow-card)]"
          >
            <CardHeader>
              <CardTitle className="text-base">Ranking deste quiz</CardTitle>
            </CardHeader>
            <CardContent>
              <QuizRankingList quizId={quizId} />
            </CardContent>
          </Card>
        </div>
      )}

      {confirmation && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setPending(null)}
          title={confirmation.title}
          description={confirmation.description}
          confirmLabel={confirmation.label}
          destructive={pending === "delete"}
          onConfirm={confirmation.run}
        />
      )}
    </PageContainer>
  );
}
