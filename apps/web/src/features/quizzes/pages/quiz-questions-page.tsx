import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { mockQuizzes } from "@/mocks/visual-flows";
import { NotFoundPage } from "@/app/pages/not-found-page";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  GripVertical,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const options = ["Abraão", "Moisés", "Noé", "Davi"];

export function QuizQuestionsPage() {
  const { quizId } = useParams();
  const quiz = mockQuizzes.find((item) => String(item.id) === quizId);
  const [questions, setQuestions] = useState([
    { id: 1, text: "Quem construiu a arca?", options, correct: 2 },
  ]);
  if (quizId && !quiz) return <NotFoundPage />;
  function updateQuestion(
    id: number,
    changes: Partial<(typeof questions)[number]>,
  ) {
    setQuestions((current) =>
      current.map((question) =>
        question.id === id ? { ...question, ...changes } : question,
      ),
    );
  }
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <Button
        asChild
        variant="ghost"
        className="-ml-3 mb-4 gap-2 text-muted-foreground"
      >
        <Link to={quizId ? `/quizzes/${quizId}` : "/quizzes/new"}>
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <header className="mb-8">
        <p className="text-sm font-medium text-primary">
          {quiz?.title ?? "Novo quiz"}
        </p>

        <h1 className="mt-1 text-3xl font-semibold">Perguntas</h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Cadastre as perguntas e marque exatamente uma alternativa correta.
        </p>
      </header>

      <div className="space-y-5">
        {questions.map((question, questionIndex) => (
          <Card
            key={question.id}
            className="border-border/80 shadow-[var(--shadow-card)]"
          >
            <CardHeader className="flex flex-row items-center gap-3">
              <GripVertical className="size-5 text-muted-foreground" />

              <CardTitle className="flex-1 text-base">
                Pergunta {questionIndex + 1}
              </CardTitle>

              <ConfirmDialog
                title="Remover pergunta?"
                description="A pergunta será removida desta demonstração."
                destructive
                onConfirm={() => {
                  setQuestions(
                    questions.filter((item) => item.id !== question.id),
                  );
                  toast.success("Pergunta removida (simulação).");
                }}
                trigger={
                  <Button
                    aria-label={`Remover pergunta ${questionIndex + 1}`}
                    variant="ghost"
                    size="icon"
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                }
              />
            </CardHeader>

            <CardContent>
              <Input
                aria-label={`Pergunta ${questionIndex + 1}`}
                value={question.text}
                onChange={(event) =>
                  updateQuestion(question.id, { text: event.target.value })
                }
                className="mb-5"
              />

              <div className="space-y-3">
                {question.options.map((option, index) => (
                  <label
                    key={index}
                    className="flex items-center gap-3 rounded-xl border bg-white p-3"
                  >
                    <input
                      type="radio"
                      name={`correct-answer-${question.id}`}
                      checked={question.correct === index}
                      onChange={() =>
                        updateQuestion(question.id, { correct: index })
                      }
                      aria-label={`Alternativa correta ${String.fromCharCode(65 + index)}`}
                      className="size-4"
                    />

                    <span className="flex size-7 items-center justify-center rounded-lg bg-muted text-xs font-semibold">
                      {String.fromCharCode(65 + index)}
                    </span>

                    <Input
                      aria-label={`Alternativa ${String.fromCharCode(65 + index)}`}
                      value={option}
                      onChange={(event) =>
                        updateQuestion(question.id, {
                          options: question.options.map((value, i) =>
                            i === index ? event.target.value : value,
                          ),
                        })
                      }
                      className="border-0 bg-transparent shadow-none focus-visible:ring-0"
                    />

                    {question.correct === index && (
                      <CheckCircle2 className="size-4 text-primary" />
                    )}
                  </label>
                ))}
              </div>

              <Button
                type="button"
                variant="ghost"
                className="mt-3 gap-2 text-primary"
                onClick={() =>
                  updateQuestion(question.id, {
                    options: [...question.options, ""],
                  })
                }
              >
                <Plus className="size-4" />
                Adicionar alternativa
              </Button>
            </CardContent>
          </Card>
        ))}

        <Button
          type="button"
          variant="outline"
          className="w-full gap-2 border-dashed"
          onClick={() =>
            setQuestions([
              ...questions,
              {
                id: Math.max(0, ...questions.map((item) => item.id)) + 1,
                text: "",
                options: ["", ""],
                correct: 0,
              },
            ])
          }
        >
          <Plus className="size-4" />
          Adicionar pergunta
        </Button>

        <div className="flex justify-end">
          <Button
            onClick={() =>
              toast.success("Estrutura do quiz salva (simulação).")
            }
            className="gap-2"
          >
            <Save className="size-4" />
            Salvar estrutura do quiz
          </Button>
        </div>
      </div>
    </div>
  );
}
