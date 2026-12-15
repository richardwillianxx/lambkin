import { NotFoundPage } from "@/app/pages/not-found-page";
import { mockQuizResult, mockQuizzes } from "@/mocks/visual-flows";
import { RotateCcw, Trophy } from "lucide-react";
import { Link, useParams, useLocation } from "react-router-dom";

import { LambkinState } from "@/components/shared/lambkin-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function QuizCompletedPage() {
  const { quizId } = useParams();
  const { state } = useLocation();
  const result: typeof mockQuizResult = state?.result ?? mockQuizResult;
  const quiz = mockQuizzes.find((item) => String(item.id) === quizId);
  if (!quiz) return <NotFoundPage />;
  const correct = result.filter((item) => item.correct).length;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-6 lg:py-10">
      <LambkinState
        variant="quiz-completed"
        compact
        eyebrow="Quiz concluído"
        title="Mandou muito bem!"
        description="Participação simulada concluída. Confira suas respostas e explore o ranking."
      />

      <Card className="border-border/80 shadow-[var(--shadow-card)]">
        <CardContent className="grid grid-cols-3 gap-4 p-6 text-center">
          <Result value={`${correct}/${result.length}`} label="Acertos" />
          <Result value={String(correct * 10)} label="Pontos" />
          <Result value="#4" label="Posição" />
        </CardContent>
      </Card>

      <div className="mt-5 flex justify-center">
        <Badge variant="secondary">+{correct * 10} pontos simulados</Badge>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild variant="outline">
          <Link to={`/quizzes/${quizId}/result`} state={{ result }}>
            Resultado detalhado
          </Link>
        </Button>
        <Button asChild>
          <Link to="/ranking">
            <Trophy className="size-4" />
            Ver ranking
          </Link>
        </Button>

        <Button asChild variant="outline">
          <Link to="/quizzes">
            <RotateCcw className="size-4" />
            Voltar aos quizzes
          </Link>
        </Button>
      </div>
    </div>
  );
}

function Result({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="text-2xl font-semibold text-primary">{value}</p>

      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
