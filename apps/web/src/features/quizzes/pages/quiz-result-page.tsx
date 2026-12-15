import { NotFoundPage } from "@/app/pages/not-found-page";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { Link, useParams, useLocation } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { mockQuizResult, mockQuizzes } from "@/mocks/visual-flows";

export function QuizResultPage() {
  const { quizId } = useParams();
  const { state } = useLocation();
  const result: typeof mockQuizResult = state?.result ?? mockQuizResult;
  const quiz = mockQuizzes.find((item) => String(item.id) === quizId);
  if (!quiz) return <NotFoundPage />;
  const correct = result.filter((item) => item.correct).length;
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:py-10">
      <Button asChild variant="ghost" className="-ml-3 mb-5 gap-2">
        <Link to={`/quizzes/${quizId}/completed`} state={{ result }}>
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <h1 className="text-3xl font-semibold">Resultado do quiz</h1>

      <p className="mt-2 text-sm text-muted-foreground">
        {quiz.title} · {correct} de {result.length} respostas corretas
        (simulação).
      </p>

      <div className="mt-8 space-y-4">
        {result.map((item, index) => (
          <Card key={item.question}>
            <CardContent className="p-5">
              <div className="flex gap-4">
                {item.correct ? (
                  <CheckCircle2 className="mt-1 size-5 shrink-0 text-[#4f7865]" />
                ) : (
                  <XCircle className="mt-1 size-5 shrink-0 text-destructive" />
                )}

                <div>
                  <p className="text-sm text-muted-foreground">
                    Pergunta {index + 1}
                  </p>

                  <p className="mt-1 font-semibold">{item.question}</p>

                  <p className="mt-4 text-sm">
                    Sua resposta:{" "}
                    <span className="font-medium">{item.answer}</span>
                  </p>

                  {!item.correct && (
                    <p className="mt-1 text-sm text-[#4f7865]">
                      Resposta correta: {item.correctAnswer}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
