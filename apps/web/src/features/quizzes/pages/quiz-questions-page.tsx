import {
  ArrowLeft,
  CheckCircle2,
  GripVertical,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const options = ["Abraão", "Moisés", "Noé", "Davi"];

export function QuizQuestionsPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <Button
        asChild
        variant="ghost"
        className="-ml-3 mb-4 gap-2 text-muted-foreground"
      >
        <Link to="/quizzes/new">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <header className="mb-8">
        <p className="text-sm font-medium text-primary">
          Conhecimentos Bíblicos
        </p>

        <h1 className="mt-1 text-3xl font-semibold">Perguntas</h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Cadastre as perguntas e marque exatamente uma alternativa correta.
        </p>
      </header>

      <div className="space-y-5">
        <Card className="border-border/80 shadow-[var(--shadow-card)]">
          <CardHeader className="flex flex-row items-center gap-3">
            <GripVertical className="size-5 text-muted-foreground" />

            <CardTitle className="flex-1 text-base">Pergunta 1</CardTitle>

            <Button variant="ghost" size="icon">
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </CardHeader>

          <CardContent>
            <Input defaultValue="Quem construiu a arca?" className="mb-5" />

            <div className="space-y-3">
              {options.map((option, index) => (
                <label
                  key={option}
                  className="flex items-center gap-3 rounded-xl border bg-white p-3"
                >
                  <input
                    type="radio"
                    name="correct-answer"
                    defaultChecked={option === "Noé"}
                    className="size-4"
                  />

                  <span className="flex size-7 items-center justify-center rounded-lg bg-muted text-xs font-semibold">
                    {String.fromCharCode(65 + index)}
                  </span>

                  <Input
                    defaultValue={option}
                    className="border-0 bg-transparent shadow-none focus-visible:ring-0"
                  />

                  {option === "Noé" && (
                    <CheckCircle2 className="size-4 text-primary" />
                  )}
                </label>
              ))}
            </div>

            <Button
              type="button"
              variant="ghost"
              className="mt-3 gap-2 text-primary"
            >
              <Plus className="size-4" />
              Adicionar alternativa
            </Button>
          </CardContent>
        </Card>

        <Button
          type="button"
          variant="outline"
          className="w-full gap-2 border-dashed"
        >
          <Plus className="size-4" />
          Adicionar pergunta
        </Button>

        <div className="flex justify-end">
          <Button className="gap-2">
            <Save className="size-4" />
            Salvar estrutura do quiz
          </Button>
        </div>
      </div>
    </div>
  );
}
