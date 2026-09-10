import { CheckCircle2, Clock3, Play, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const quizzes = [
  {
    title: "Conhecimentos Bíblicos",
    week: "Semana 12",
    questions: 10,
    status: "available",
  },
  {
    title: "Vida de Paulo",
    week: "Semana 11",
    questions: 8,
    status: "available",
  },
  {
    title: "Personagens Bíblicos",
    score: "8/10",
    points: 80,
    position: 4,
    status: "finished",
  },
  {
    title: "Livros do Novo Testamento",
    score: "6/10",
    points: 60,
    position: 9,
    status: "finished",
  },
];

export function QuizzesPage() {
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

        <Button className="hidden gap-2 sm:flex">
          <Plus className="size-4" />
          Novo quiz
        </Button>
      </header>

      <div className="mb-7 flex gap-2">
        <Button size="sm">Disponíveis</Button>
        <Button size="sm" variant="ghost">
          Finalizados
        </Button>
        <Button size="sm" variant="ghost">
          Meus resultados
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {quizzes.map((quiz) => (
          <Card
            key={quiz.title}
            className="border-border/80 shadow-[var(--shadow-card)]"
          >
            <CardContent className="p-6">
              {quiz.status === "available" ? (
                <>
                  <div className="flex items-start justify-between">
                    <Badge variant="secondary">{quiz.week}</Badge>

                    <Clock3 className="size-4 text-muted-foreground" />
                  </div>

                  <h2 className="mt-4 text-lg font-semibold">{quiz.title}</h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {quiz.questions} perguntas · disponível até 08/09
                  </p>

                  <Button className="mt-6 gap-2">
                    <Play className="size-4" />
                    Participar
                  </Button>
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-5 text-primary" />

                  <h2 className="mt-4 text-lg font-semibold">{quiz.title}</h2>

                  <div className="mt-4 flex gap-7">
                    <Metric label="Acertos" value={quiz.score!} />
                    <Metric label="Pontos" value={String(quiz.points)} />
                    <Metric label="Posição" value={`#${quiz.position}`} />
                  </div>

                  <Button variant="outline" className="mt-6">
                    Ver resultado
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
