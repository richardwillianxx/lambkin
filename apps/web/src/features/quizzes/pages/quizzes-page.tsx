import { useState } from "react";
import { Link } from "react-router-dom";
import { mockQuizzes } from "@/mocks/visual-flows";
import { CheckCircle2, Clock3, Play, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function QuizzesPage() {
  const [tab, setTab] = useState("Disponíveis");
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <header className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Aprendizado</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Quizzes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Teste seus conhecimentos e acompanhe seu desempenho.
          </p>
        </div>

        <Button asChild className="gap-2">
          <Link to="/quizzes/new">
            <Plus className="size-4" />
            Novo quiz
          </Link>
        </Button>
      </header>

      <div className="mb-7 flex gap-2">
        {["Disponíveis", "Finalizados", "Meus resultados"].map((label) => (
          <Button
            key={label}
            size="sm"
            variant={tab === label ? "default" : "ghost"}
            aria-pressed={tab === label}
            onClick={() => setTab(label)}
          >
            {label}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {mockQuizzes
          .filter((quiz) =>
            tab === "Disponíveis"
              ? quiz.status === "available"
              : quiz.status === "finished",
          )
          .map((quiz) => (
            <Card
              key={quiz.id}
              className="border-border/80 shadow-[var(--shadow-card)]"
            >
              <CardContent className="p-6">
                {quiz.status === "available" ? (
                  <>
                    <div className="flex items-start justify-between">
                      <Badge variant="secondary">{quiz.week}</Badge>

                      <Clock3 className="size-4 text-muted-foreground" />
                    </div>

                    <h2 className="mt-4 text-lg font-semibold">
                      <Link
                        to={`/quizzes/${quiz.id}`}
                        className="hover:underline"
                      >
                        {quiz.title}
                      </Link>
                    </h2>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {quiz.questions} perguntas · disponível até 08/09
                    </p>

                    <Button asChild className="mt-6 gap-2">
                      <Link to={`/quizzes/${quiz.id}/play`}>
                        <Play className="size-4" />
                        Participar
                      </Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-5 text-primary" />

                    <h2 className="mt-4 text-lg font-semibold">
                      <Link
                        to={`/quizzes/${quiz.id}`}
                        className="hover:underline"
                      >
                        {quiz.title}
                      </Link>
                    </h2>

                    <div className="mt-4 flex gap-7">
                      <Metric label="Acertos" value={quiz.score!} />
                      <Metric label="Pontos" value={String(quiz.points)} />
                      <Metric label="Posição" value={`#${quiz.position}`} />
                    </div>

                    <Button asChild variant="outline" className="mt-6">
                      <Link to={`/quizzes/${quiz.id}/result`}>
                        Ver resultado
                      </Link>
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
