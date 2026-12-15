import { CheckCircle2, Info, XCircle } from "lucide-react";
import { useParams } from "react-router-dom";

import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Card, CardContent } from "@/components/ui/card";
import { useAttemptDetail } from "@/features/quizzes/api";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function QuizResultPage() {
  const params = useParams();
  const quizId = Number(params.quizId);
  const attemptId = Number(params.attemptId);
  const attempt = useAttemptDetail(quizId, attemptId);

  if (attempt.isPending)
    return (
      <PageContainer>
        <DetailSkeleton />
      </PageContainer>
    );
  if (attempt.isError)
    return (
      <PageContainer>
        <QueryError error={attempt.error} />
      </PageContainer>
    );

  const data = attempt.data;

  return (
    <PageContainer>
      <PageHeader
        backTo={`/quizzes/${quizId}`}
        backLabel={data.quizTitle}
        title="Suas respostas"
        description={`Tentativa de ${formatDateTime(data.createdAt)}`}
      />

      <div className="mb-6 grid grid-cols-3 gap-3">
        {[
          { label: "Pontos", value: `${data.score}/${data.totalPoints}` },
          {
            label: "Acertos",
            value: `${data.correctAnswers}/${data.totalQuestions}`,
          },
          {
            label: "Tentativas",
            value: `${data.attemptsUsed}/${data.maxAttempts}`,
          },
        ].map((metric) => (
          <Card
            key={metric.label}
            className="border-border/80 py-0 shadow-[var(--shadow-card)]"
          >
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-semibold tabular-nums">
                {metric.value}
              </p>
              <p className="text-xs text-muted-foreground">{metric.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {!data.correctAnswersRevealed && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-primary/20 bg-primary-soft p-4 text-sm">
          <Info className="size-5 shrink-0 text-primary" />
          <p>
            Você ainda pode tentar de novo, então as respostas corretas ficam
            ocultas por enquanto. Elas aparecem quando acabarem suas tentativas
            ou o quiz for encerrado.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {data.answers.map((answer, index) => (
          <Card
            key={answer.questionId}
            className="border-border/80 shadow-[var(--shadow-card)]"
          >
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3">
                {answer.isCorrect ? (
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
                ) : (
                  <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">
                    Pergunta {index + 1} · {answer.pointsAwarded}/
                    {answer.points} pontos
                  </p>
                  <p className="mt-1 font-medium whitespace-pre-line">
                    {answer.questionText}
                  </p>
                </div>
              </div>

              <ul className="space-y-2 pl-8">
                {answer.options.map((option) => {
                  const chosen = option.id === answer.selectedOptionId;
                  const correct = option.id === answer.correctOptionId;
                  return (
                    <li
                      key={option.id}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-sm",
                        correct && "border-success/40 bg-success/10",
                        chosen &&
                          !answer.isCorrect &&
                          "border-destructive/40 bg-destructive/10",
                        chosen &&
                          answer.isCorrect &&
                          "border-success/40 bg-success/10",
                        !chosen &&
                          !correct &&
                          "border-transparent text-muted-foreground",
                      )}
                    >
                      {option.optionText}
                      {chosen && (
                        <span className="ml-2 text-xs font-medium">
                          (sua resposta)
                        </span>
                      )}
                      {correct && !chosen && (
                        <span className="ml-2 text-xs font-medium text-success">
                          (correta)
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}
