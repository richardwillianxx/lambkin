import { ArrowLeft, ArrowRight, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { PageContainer } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { useQuiz, useSubmitAttempt } from "@/features/quizzes/api";
import { cn } from "@/lib/utils";

export function QuizPlayPage() {
  const quizId = Number(useParams().quizId);
  const navigate = useNavigate();
  const quiz = useQuiz(quizId);
  const submit = useSubmitAttempt();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  if (quiz.isPending)
    return (
      <PageContainer size="narrow">
        <DetailSkeleton />
      </PageContainer>
    );
  if (quiz.isError)
    return (
      <PageContainer size="narrow">
        <QueryError error={quiz.error} />
      </PageContainer>
    );

  const data = quiz.data;
  const questions = data.quiz_questions;

  if (
    data.quiz_state !== "ACTIVE" ||
    data.myAttemptsCount >= data.max_attempts ||
    questions.length === 0
  ) {
    return <Navigate to={`/quizzes/${quizId}`} replace />;
  }

  const question = questions[index];
  const selected = answers[question.id];
  const isLast = index === questions.length - 1;
  const answeredCount = Object.keys(answers).length;

  function finish() {
    submit.mutate(
      {
        quizId,
        answers: questions.map((item) => ({
          questionId: item.id,
          selectedOptionId: answers[item.id],
        })),
      },
      {
        onSuccess: (result) =>
          navigate(`/quizzes/${quizId}/completed`, {
            replace: true,
            state: { result, title: data.title },
          }),
      },
    );
  }

  return (
    <PageContainer size="narrow" className="lg:py-14">
      <p className="text-sm font-semibold text-primary">{data.title}</p>

      <div
        className="mt-5 h-2 overflow-hidden rounded-full bg-primary-soft"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={questions.length}
        aria-valuenow={index + 1}
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300"
          style={{ width: `${((index + 1) / questions.length) * 100}%` }}
        />
      </div>

      <p className="mt-2 text-sm text-muted-foreground">
        Pergunta {index + 1} de {questions.length} · vale {question.points}{" "}
        pontos
      </p>

      <h1 className="mt-9 text-2xl font-semibold tracking-tight whitespace-pre-line sm:text-3xl">
        {question.question_text}
      </h1>

      <div
        className="mt-8 space-y-3"
        role="radiogroup"
        aria-label="Alternativas"
      >
        {question.quiz_options.map((option, optionIndex) => {
          const isSelected = selected === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() =>
                setAnswers((current) => ({
                  ...current,
                  [question.id]: option.id,
                }))
              }
              className={cn(
                "flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all child:p-5",
                isSelected
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border bg-surface hover:border-primary/40",
              )}
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-xl font-semibold",
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted",
                )}
              >
                {String.fromCharCode(65 + optionIndex)}
              </span>
              <span className="font-medium">{option.option_text}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-10 flex justify-between gap-3">
        <Button
          variant="outline"
          disabled={index === 0 || submit.isPending}
          onClick={() => setIndex(index - 1)}
        >
          <ArrowLeft className="size-4" />
          Anterior
        </Button>

        {isLast ? (
          <Button
            onClick={finish}
            disabled={answeredCount < questions.length || submit.isPending}
          >
            {submit.isPending && (
              <LoaderCircle className="size-4 animate-spin" />
            )}
            Finalizar quiz
          </Button>
        ) : (
          <Button disabled={!selected} onClick={() => setIndex(index + 1)}>
            Próxima
            <ArrowRight className="size-4" />
          </Button>
        )}
      </div>

      {isLast && answeredCount < questions.length && (
        <p className="mt-4 text-right text-xs text-muted-foreground">
          Responda todas as perguntas para finalizar ({answeredCount}/
          {questions.length}).
        </p>
      )}
    </PageContainer>
  );
}
