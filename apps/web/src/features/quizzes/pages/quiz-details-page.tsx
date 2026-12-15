import { NotFoundPage } from "@/app/pages/not-found-page";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Edit3, Lock, Play } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { mockQuizDetail, mockQuizzes } from "@/mocks/visual-flows";

export function QuizDetailsPage() {
  const { quizId } = useParams();
  const preview = mockQuizzes.find((item) => String(item.id) === quizId);
  if (!preview) return <NotFoundPage />;
  const quiz = {
    ...mockQuizDetail,
    ...preview,
    questions: preview.questions ?? 10,
    status: preview.status === "finished" ? "Encerrado" : "Ativo",
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:py-10">
      <Button asChild variant="ghost" className="-ml-3 mb-5 gap-2">
        <Link to="/quizzes">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Badge variant="secondary">{quiz.status}</Badge>

          <h1 className="mt-3 text-3xl font-semibold">{quiz.title}</h1>

          <p className="mt-2 text-sm text-muted-foreground">
            {quiz.description}
          </p>
        </div>

        <Button asChild variant="outline" className="gap-2">
          <Link to={`/quizzes/${quizId}/edit`}>
            <Edit3 className="size-4" />
            Editar
          </Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Metric label="Perguntas" value={String(quiz.questions)} />
        <Metric label="Participações" value={String(quiz.attempts)} />
        <Metric label="Criado por" value={quiz.createdBy} />
      </div>

      <Card className="mt-6">
        <CardContent className="p-6">
          <h2 className="font-semibold">Estado do quiz</h2>

          <p className="mt-2 text-sm text-muted-foreground">
            {quiz.status === "Encerrado"
              ? "Este quiz está encerrado."
              : "Este quiz está disponível para participação."}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <ConfirmDialog
              title="Ativar quiz?"
              onConfirm={() => toast.success("Ativação do quiz simulada.")}
              description="Após ativado, a estrutura do quiz ficará bloqueada para alterações."
              confirmLabel="Ativar"
              trigger={
                <Button className="gap-2">
                  <Play className="size-4" />
                  Ativar quiz
                </Button>
              }
            />

            <ConfirmDialog
              title="Encerrar quiz?"
              onConfirm={() => toast.success("Encerramento do quiz simulado.")}
              description="Novas participações não serão mais aceitas."
              confirmLabel="Encerrar"
              trigger={
                <Button variant="outline" className="gap-2">
                  <Lock className="size-4" />
                  Encerrar
                </Button>
              }
            />

            <Button asChild variant="outline" className="gap-2">
              <Link to={`/quizzes/${quizId}/questions`}>
                <CheckCircle2 className="size-4" />
                Gerenciar perguntas
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-2 font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
