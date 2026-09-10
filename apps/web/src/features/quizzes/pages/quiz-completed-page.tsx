import { RotateCcw, Trophy } from "lucide-react";
import { Link } from "react-router-dom";

import { LambkinState } from "@/components/shared/lambkin-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function QuizCompletedPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-6 lg:py-10">
      <LambkinState
        compact
        eyebrow="Quiz concluído"
        title="Mandou muito bem!"
        description="Seu resultado foi registrado. Continue participando para subir no ranking."
      />

      <Card className="border-border/80 shadow-[var(--shadow-card)]">
        <CardContent className="grid grid-cols-3 gap-4 p-6 text-center">
          <Result value="8/10" label="Acertos" />
          <Result value="80" label="Pontos" />
          <Result value="#4" label="Posição" />
        </CardContent>
      </Card>

      <div className="mt-5 flex justify-center">
        <Badge variant="secondary">+80 pontos conquistados</Badge>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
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
