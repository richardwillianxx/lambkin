import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { mockQuizResult, mockQuizzes } from "@/mocks/visual-flows";
import { NotFoundPage } from "@/app/pages/not-found-page";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

const answerOptions = [
  ["Abraão", "Moisés", "Noé", "Davi"],
  ["Davi", "Moisés", "José", "Daniel"],
  ["José", "Daniel", "Noé", "Abraão"],
];

export function QuizPlayPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>([]);
  const quiz = mockQuizzes.find((item) => String(item.id) === quizId);
  if (!quiz) return <NotFoundPage />;
  const question = mockQuizResult[questionIndex];
  function advance() {
    if (!selectedAnswers[questionIndex]) return;
    if (questionIndex < mockQuizResult.length - 1) {
      setQuestionIndex(questionIndex + 1);
      return;
    }
    const result = mockQuizResult.map((item, index) => ({
      ...item,
      answer: selectedAnswers[index],
      correct: selectedAnswers[index] === item.correctAnswer,
    }));
    navigate(`/quizzes/${quizId}/completed`, { state: { result } });
  }
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-14">
      <p className="text-sm font-semibold text-primary">{quiz.title}</p>

      <div className="mt-5 h-2 overflow-hidden rounded-full bg-primary-soft">
        <div
          className="h-full rounded-full bg-primary"
          style={{
            width: `${((questionIndex + 1) / mockQuizResult.length) * 100}%`,
          }}
        />
      </div>

      <p className="mt-2 text-sm text-muted-foreground">
        Pergunta {questionIndex + 1} de {mockQuizResult.length} · demonstração
      </p>

      <h1 className="mt-9 text-2xl font-semibold tracking-tight sm:text-3xl">
        {question.question}
      </h1>

      <div className="mt-8 space-y-3">
        {answerOptions[questionIndex].map((answer, index) => {
          const selected = selectedAnswers[questionIndex] === answer;

          return (
            <button
              key={answer}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                setSelectedAnswers((current) => {
                  const next = [...current];
                  next[questionIndex] = answer;
                  return next;
                })
              }
              className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                selected
                  ? "border-primary bg-primary-soft text-primary"
                  : "bg-white hover:border-brand-300"
              }`}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-background font-semibold">
                {String.fromCharCode(65 + index)}
              </span>

              <span className="font-medium">{answer}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-10 flex justify-between">
        <Button
          disabled={questionIndex === 0}
          onClick={() => setQuestionIndex(questionIndex - 1)}
          variant="outline"
          className="gap-2"
        >
          <ArrowLeft className="size-4" />
          Anterior
        </Button>

        <Button
          disabled={!selectedAnswers[questionIndex]}
          onClick={advance}
          className="gap-2"
        >
          {questionIndex === mockQuizResult.length - 1
            ? "Finalizar quiz"
            : "Próxima pergunta"}
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
