import { ListChecks, Trophy } from "lucide-react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";

import { LambkinState } from "@/components/shared/lambkin-state";
import { PageContainer } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import type { AttemptResult } from "@/lib/api/types";

export function QuizCompletedPage() {
  const quizId = Number(useParams().quizId);
  const state = useLocation().state as {
    result?: AttemptResult;
    title?: string;
  } | null;

  if (!state?.result) return <Navigate to={`/quizzes/${quizId}`} replace />;

  const { result } = state;
  const perfect = result.correctAnswers === result.totalQuestions;

  return (
    <PageContainer size="narrow">
      <LambkinState
        variant={perfect ? "achievement" : "quiz-completed"}
        eyebrow={state.title ?? "Quiz concluído"}
        title={perfect ? "Gabaritou! Todas certas!" : "Quiz concluído!"}
        description={`Você acertou ${result.correctAnswers} de ${result.totalQuestions} perguntas e fez ${result.score} de ${result.totalPoints} pontos.${
          result.attemptsRemaining > 0
            ? ` Você ainda tem ${result.attemptsRemaining} tentativa(s); o ranking usa a melhor.`
            : ""
        }`}
        action={
          <Button asChild>
            <Link to={`/quizzes/${quizId}/attempts/${result.id}`}>
              <ListChecks className="size-4" />
              Ver minhas respostas
            </Link>
          </Button>
        }
        secondaryAction={
          <Button asChild variant="outline">
            <Link to={`/quizzes/${quizId}#ranking`}>
              <Trophy className="size-4" />
              Ver ranking
            </Link>
          </Button>
        }
      />
    </PageContainer>
  );
}
