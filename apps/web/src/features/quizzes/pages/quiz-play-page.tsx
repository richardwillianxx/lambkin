import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

const answers = ["Abraão", "Moisés", "Noé", "Davi"];

export function QuizPlayPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-14">
      <p className="text-sm font-semibold text-primary">
        Conhecimentos Bíblicos
      </p>

      <div className="mt-5 h-2 overflow-hidden rounded-full bg-primary-soft">
        <div className="h-full w-[30%] rounded-full bg-primary" />
      </div>

      <p className="mt-2 text-sm text-muted-foreground">Pergunta 3 de 10</p>

      <h1 className="mt-9 text-2xl font-semibold tracking-tight sm:text-3xl">
        Quem construiu a arca?
      </h1>

      <div className="mt-8 space-y-3">
        {answers.map((answer, index) => {
          const selected = answer === "Noé";

          return (
            <button
              key={answer}
              type="button"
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
        <Button variant="outline" className="gap-2">
          <ArrowLeft className="size-4" />
          Anterior
        </Button>

        <Button className="gap-2">
          Próxima pergunta
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
