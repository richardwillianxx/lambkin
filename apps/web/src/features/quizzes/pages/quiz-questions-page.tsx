import { CheckCircle2, Circle, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useQuiz, useSaveQuizStructure } from "@/features/quizzes/api";
import type { QuizDetail } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type DraftOption = { key: string; text: string; correct: boolean };
type DraftQuestion = {
  key: string;
  text: string;
  points: number;
  options: DraftOption[];
};

const newKey = () => Math.random().toString(36).slice(2);

function emptyQuestion(): DraftQuestion {
  return {
    key: newKey(),
    text: "",
    points: 10,
    options: [
      { key: newKey(), text: "", correct: true },
      { key: newKey(), text: "", correct: false },
      { key: newKey(), text: "", correct: false },
      { key: newKey(), text: "", correct: false },
    ],
  };
}

function fromQuiz(quiz: QuizDetail): DraftQuestion[] {
  if (quiz.quiz_questions.length === 0) return [emptyQuestion()];
  return quiz.quiz_questions.map((question) => ({
    key: newKey(),
    text: question.question_text,
    points: question.points,
    options: question.quiz_options.map((option) => ({
      key: newKey(),
      text: option.option_text,
      correct: Boolean(option.is_correct),
    })),
  }));
}

function validate(questions: DraftQuestion[]): string | null {
  for (const [index, question] of questions.entries()) {
    const label = `Pergunta ${index + 1}`;
    if (!question.text.trim()) return `${label}: escreva o enunciado.`;
    if (question.points < 0) return `${label}: pontos não podem ser negativos.`;
    const filled = question.options.filter((option) => option.text.trim());
    if (filled.length < 2)
      return `${label}: preencha pelo menos 2 alternativas.`;
    if (filled.filter((option) => option.correct).length !== 1) {
      return `${label}: marque uma alternativa correta (preenchida).`;
    }
  }
  return null;
}

export function QuizQuestionsPage() {
  const quizId = Number(useParams().quizId);
  const quiz = useQuiz(quizId);

  if (quiz.isPending)
    return (
      <PageContainer>
        <DetailSkeleton />
      </PageContainer>
    );
  if (quiz.isError)
    return (
      <PageContainer>
        <QueryError error={quiz.error} />
      </PageContainer>
    );
  if (!quiz.data.canManage || quiz.data.quiz_state !== "DRAFT") {
    return <Navigate to={`/quizzes/${quizId}`} replace />;
  }

  return <QuizQuestionsEditor quiz={quiz.data} />;
}

function QuizQuestionsEditor({ quiz }: { quiz: QuizDetail }) {
  const quizId = quiz.id;
  const navigate = useNavigate();
  const save = useSaveQuizStructure();
  const [list, setQuestions] = useState<DraftQuestion[]>(() => fromQuiz(quiz));

  function update(key: string, patch: Partial<DraftQuestion>) {
    setQuestions((items) =>
      items.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  function updateOption(
    questionKey: string,
    optionKey: string,
    patch: Partial<DraftOption>,
  ) {
    setQuestions((items) =>
      items.map((question) =>
        question.key !== questionKey
          ? question
          : {
              ...question,
              options: question.options.map((option) =>
                patch.correct
                  ? { ...option, correct: option.key === optionKey }
                  : option.key === optionKey
                    ? { ...option, ...patch }
                    : option,
              ),
            },
      ),
    );
  }

  function submit() {
    const error = validate(list);
    if (error) {
      toast.error(error);
      return;
    }
    save.mutate(
      {
        id: quizId,
        questions: list.map((question, index) => ({
          questionText: question.text.trim(),
          points: question.points,
          position: index + 1,
          options: question.options
            .filter((option) => option.text.trim())
            .map((option, optionIndex) => ({
              optionText: option.text.trim(),
              isCorrect: option.correct,
              position: optionIndex + 1,
            })),
        })),
      },
      {
        onSuccess: () => {
          toast.success("Perguntas salvas.");
          navigate(`/quizzes/${quizId}`);
        },
      },
    );
  }

  const totalPoints = list.reduce(
    (total, question) => total + (question.points || 0),
    0,
  );

  return (
    <PageContainer>
      <PageHeader
        backTo={`/quizzes/${quizId}`}
        backLabel={quiz.title}
        title="Perguntas"
        description={`${list.length} pergunta(s) · ${totalPoints} pontos no total. Marque a alternativa correta de cada pergunta.`}
      />

      <div className="space-y-4">
        {list.map((question, index) => (
          <Card
            key={question.key}
            className="border-border/80 shadow-[var(--shadow-card)]"
          >
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-primary">
                  Pergunta {index + 1}
                </p>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remover pergunta ${index + 1}`}
                  disabled={list.length === 1}
                  onClick={() =>
                    setQuestions((items) =>
                      items.filter((item) => item.key !== question.key),
                    )
                  }
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>

              <Textarea
                aria-label={`Enunciado da pergunta ${index + 1}`}
                rows={2}
                value={question.text}
                placeholder="Escreva a pergunta"
                onChange={(event) =>
                  update(question.key, { text: event.target.value })
                }
              />

              <div className="space-y-2">
                {question.options.map((option, optionIndex) => (
                  <div key={option.key} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateOption(question.key, option.key, {
                          correct: true,
                        })
                      }
                      aria-label={`Marcar alternativa ${String.fromCharCode(65 + optionIndex)} como correta`}
                      aria-pressed={option.correct}
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                        option.correct
                          ? "text-success"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {option.correct ? (
                        <CheckCircle2 className="size-5" />
                      ) : (
                        <Circle className="size-5" />
                      )}
                    </button>
                    <Input
                      aria-label={`Alternativa ${String.fromCharCode(65 + optionIndex)}`}
                      value={option.text}
                      placeholder={`Alternativa ${String.fromCharCode(65 + optionIndex)}`}
                      onChange={(event) =>
                        updateOption(question.key, option.key, {
                          text: event.target.value,
                        })
                      }
                      className={cn(option.correct && "border-success/50")}
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Remover alternativa"
                      disabled={question.options.length <= 2}
                      onClick={() =>
                        update(question.key, {
                          options: question.options.filter(
                            (item) => item.key !== option.key,
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={question.options.length >= 6}
                  onClick={() =>
                    update(question.key, {
                      options: [
                        ...question.options,
                        { key: newKey(), text: "", correct: false },
                      ],
                    })
                  }
                >
                  <Plus className="size-4" />
                  Alternativa
                </Button>
                <label className="flex items-center gap-2 text-sm">
                  Pontos
                  <Input
                    type="number"
                    min={0}
                    max={1000}
                    value={question.points}
                    onChange={(event) =>
                      update(question.key, {
                        points: Number(event.target.value),
                      })
                    }
                    className="w-24"
                  />
                </label>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="sticky bottom-20 z-10 mt-6 flex flex-col gap-3 rounded-2xl border bg-surface/95 p-3 shadow-[var(--shadow-card-hover)] backdrop-blur sm:flex-row sm:justify-between lg:bottom-4">
        <Button
          variant="outline"
          onClick={() => setQuestions((items) => [...items, emptyQuestion()])}
        >
          <Plus className="size-4" />
          Adicionar pergunta
        </Button>
        <Button onClick={submit} disabled={save.isPending}>
          {save.isPending && <LoaderCircle className="size-4 animate-spin" />}
          Salvar perguntas
        </Button>
      </div>
    </PageContainer>
  );
}
