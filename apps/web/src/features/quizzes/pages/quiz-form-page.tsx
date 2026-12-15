import { mockQuizzes, mockQuizDetail } from "@/mocks/visual-flows";
import { NotFoundPage } from "@/app/pages/not-found-page";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Save } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function QuizFormPage() {
  const { quizId } = useParams();
  const quiz = mockQuizzes.find((item) => String(item.id) === quizId);
  if (quizId && !quiz) return <NotFoundPage />;
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <Button
        asChild
        variant="ghost"
        className="-ml-3 mb-4 gap-2 text-muted-foreground"
      >
        <Link to={quizId ? `/quizzes/${quizId}` : "/quizzes"}>
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <h1 className="text-3xl font-semibold">
        {quizId ? "Editar quiz" : "Novo quiz"}
      </h1>

      <p className="mt-2 text-sm text-muted-foreground">
        Configure as informações gerais antes de cadastrar as perguntas.
      </p>

      <div className="mt-8 space-y-5">
        <FormSection title="Informações do quiz">
          <div className="space-y-5">
            <FormField label="Título" htmlFor="title" required>
              <Input
                id="title"
                defaultValue={quiz?.title}
                placeholder="Ex.: Conhecimentos Bíblicos"
              />
            </FormField>

            <FormField label="Descrição" htmlFor="description">
              <textarea
                id="description"
                defaultValue={quizId ? mockQuizDetail.description : ""}
                rows={4}
                className="w-full resize-none rounded-xl border border-input bg-white p-3 text-sm"
                placeholder="Descrição opcional..."
              />
            </FormField>

            <div className="grid gap-5 sm:grid-cols-3">
              <FormField label="Status" htmlFor="status">
                <select
                  id="status"
                  defaultValue={
                    quiz
                      ? quiz.status === "finished"
                        ? "Encerrado"
                        : "Ativo"
                      : "Rascunho"
                  }
                  className="h-10 rounded-md border border-input bg-white px-3 text-sm"
                >
                  <option>Rascunho</option>
                  <option>Ativo</option>
                  <option>Encerrado</option>
                </select>
              </FormField>

              <FormField label="Disponível em" htmlFor="start-date">
                <Input id="start-date" type="date" />
              </FormField>

              <FormField label="Encerrar em" htmlFor="end-date">
                <Input id="end-date" type="date" />
              </FormField>
            </div>
          </div>
        </FormSection>

        <div className="flex justify-end gap-3">
          <Button
            onClick={() => toast.success("Rascunho salvo (simulação).")}
            variant="outline"
            className="gap-2"
          >
            <Save className="size-4" />
            Salvar rascunho
          </Button>

          <Button asChild className="gap-2">
            <Link
              to={
                quizId
                  ? `/quizzes/${quizId}/questions`
                  : "/quizzes/new/questions"
              }
            >
              Continuar para perguntas
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
