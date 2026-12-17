import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  EyeOff,
  ListChecks,
  LoaderCircle,
  LogOut,
  Play,
  RefreshCw,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  useBlocker,
  useNavigate,
  useParams,
} from "react-router-dom";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageContainer } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import {
  cancelQuizAttempt,
  quizKeys,
  useQuiz,
  useSubmitAttempt,
  type CancelReason,
} from "@/features/quizzes/api";
import { pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

type Phase = "intro" | "playing" | "cancelled" | "finished";

/**
 * Responder um quiz.
 * 1. Aviso antes de começar (com confirmação).
 * 2. Durante o quiz: sair da tela, trocar de aba, atualizar a página ou
 *    desistir cancela a tentativa (ela conta como usada).
 */

export function QuizPlayPage() {
  const quizId = Number(useParams().quizId);
  const navigate = useNavigate();
  const quiz = useQuiz(quizId);
  const submit = useSubmitAttempt();
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [phase, setPhase] = useState<Phase>("intro");
  const [cancelReason, setCancelReason] = useState<CancelReason | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const phaseRef = useRef<Phase>("intro");

  // O ref acompanha o estado para os ouvintes de eventos (sem closure velha).
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  /** Cancela uma única vez e mostra a tela de cancelado. */
  function cancel(reason: CancelReason) {
    if (phaseRef.current !== "playing") return;
    phaseRef.current = "cancelled";
    setPhase("cancelled");
    setCancelReason(reason);
    cancelQuizAttempt(quizId, reason)
      .then((result) => setRemaining(result.attemptsRemaining))
      .catch(() => undefined)
      .finally(() => queryClient.invalidateQueries({ queryKey: quizKeys.all }));
  }

  // Trocou de aba / minimizou: cancela.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) cancel("TAB_HIDDEN");
    };
    // Atualizar ou fechar a página: o navegador pergunta antes; se sair, cancela.
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (phaseRef.current === "playing") event.preventDefault();
    };
    const onPageHide = () => cancel("LEFT_PAGE");
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", onPageHide);
    };
    // cancel só usa refs e setters estáveis.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId]);

  // Sair por um link do app: pergunta antes.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      phaseRef.current === "playing" &&
      currentLocation.pathname !== nextLocation.pathname,
  );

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

  if (phase === "cancelled") {
    return (
      <CancelledScreen
        reason={cancelReason}
        remaining={remaining}
        onRetry={() => {
          setAnswers({});
          setIndex(0);
          setCancelReason(null);
          setRemaining(null);
          phaseRef.current = "intro";
          setPhase("intro");
        }}
      />
    );
  }

  if (
    phase === "intro" &&
    (data.quiz_state !== "ACTIVE" ||
      data.myAttemptsCount >= data.max_attempts ||
      questions.length === 0)
  ) {
    return <Navigate to={`/quizzes/${quizId}`} replace />;
  }

  if (phase === "intro") {
    const left = data.max_attempts - data.myAttemptsCount;
    return (
      <PageContainer size="narrow" className="lg:py-14">
        <p className="text-sm font-semibold text-primary">{data.title}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          Antes de começar
        </h1>
        <ul className="mt-6 space-y-4 rounded-2xl border bg-surface p-5 text-sm">
          <li className="flex gap-3">
            <ListChecks className="mt-0.5 size-5 shrink-0 text-primary" />
            <span>
              {pluralize(questions.length, "pergunta", "perguntas")}. Responda
              todas e toque em <strong>Finalizar quiz</strong>.
            </span>
          </li>
          <li className="flex gap-3">
            <EyeOff className="mt-0.5 size-5 shrink-0 text-amber-600" />
            <span>
              <strong>Fique nesta tela até terminar.</strong> Se você trocar de
              aba, minimizar o app, atualizar a página ou sair do quiz, ele é{" "}
              <strong>cancelado</strong>.
            </span>
          </li>
          <li className="flex gap-3">
            <Ban className="mt-0.5 size-5 shrink-0 text-destructive" />
            <span>
              Quiz cancelado conta como tentativa usada e não vale pontos. Você
              tem {pluralize(left, "tentativa", "tentativas")}{" "}
              {left === 1 ? "restante" : "restantes"}.
            </span>
          </li>
        </ul>
        <div className="mt-8 flex justify-between gap-3">
          <Button asChild variant="outline">
            <Link to={`/quizzes/${quizId}`}>
              <ArrowLeft className="size-4" />
              Agora não
            </Link>
          </Button>
          <Button size="lg" onClick={() => setPhase("playing")}>
            <Play className="size-4" />
            Entendi, começar
          </Button>
        </div>
      </PageContainer>
    );
  }

  const question = questions[index];
  const selected = answers[question.id];
  const isLast = index === questions.length - 1;
  const answeredCount = Object.keys(answers).length;

  function finish() {
    // Enviando: sair agora não cancela mais.
    phaseRef.current = "finished";
    setPhase("finished");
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
        onError: () => {
          phaseRef.current = "playing";
          setPhase("playing");
        },
      },
    );
  }

  return (
    <PageContainer size="narrow" className="lg:py-14">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-primary">{data.title}</p>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          onClick={() => setConfirmGiveUp(true)}
          disabled={phase !== "playing"}
        >
          <LogOut className="size-4" />
          Sair do quiz
        </Button>
      </div>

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

      <ConfirmDialog
        open={confirmGiveUp}
        onOpenChange={setConfirmGiveUp}
        title="Sair do quiz?"
        description="O quiz será cancelado e esta tentativa conta como usada, sem pontos."
        confirmLabel="Sair e cancelar"
        cancelLabel="Continuar respondendo"
        destructive
        onConfirm={() => cancel("GAVE_UP")}
      />

      <ConfirmDialog
        open={blocker.state === "blocked"}
        onOpenChange={(open) => {
          if (!open && blocker.state === "blocked") blocker.reset();
        }}
        title="Sair do quiz?"
        description="Se sair desta tela, o quiz será cancelado e esta tentativa conta como usada, sem pontos."
        confirmLabel="Sair e cancelar"
        cancelLabel="Continuar respondendo"
        destructive
        onConfirm={() => {
          cancel("LEFT_PAGE");
          if (blocker.state === "blocked") blocker.proceed();
        }}
      />
    </PageContainer>
  );
}

const reasonText: Record<CancelReason, string> = {
  TAB_HIDDEN: "Você saiu da tela do quiz (trocou de aba ou minimizou).",
  LEFT_PAGE: "Você saiu do quiz antes de terminar.",
  GAVE_UP: "Você saiu do quiz.",
};

function CancelledScreen({
  reason,
  remaining,
  onRetry,
}: {
  reason: CancelReason | null;
  remaining: number | null;
  onRetry: () => void;
}) {
  return (
    <PageContainer size="narrow" className="lg:py-14">
      <div className="rounded-2xl border bg-surface p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
          <Ban className="size-6" />
        </span>
        <h1 className="mt-4 text-xl font-semibold">Quiz cancelado</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {reason ? reasonText[reason] : "O quiz foi cancelado."} Esta tentativa
          contou como usada e não vale pontos.
        </p>
        {remaining !== null && (
          <p className="mt-1 text-sm font-medium">
            {remaining > 0
              ? `Você ainda tem ${pluralize(remaining, "tentativa", "tentativas")}.`
              : "Você não tem mais tentativas neste quiz."}
          </p>
        )}
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild variant="outline">
            <Link to="/quizzes">Ver quizzes</Link>
          </Button>
          {remaining !== null && remaining > 0 && (
            <Button onClick={onRetry}>
              <RefreshCw className="size-4" />
              Tentar de novo
            </Button>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
