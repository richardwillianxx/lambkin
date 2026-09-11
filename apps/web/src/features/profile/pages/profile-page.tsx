import { Link } from "react-router-dom";
import { Edit3, KeyRound } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function ProfilePage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <section className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-5">
          <Avatar className="size-20">
            <AvatarFallback className="bg-brand-400 text-2xl font-semibold text-white">
              RW
            </AvatarFallback>
          </Avatar>

          <div>
            <h1 className="text-2xl font-semibold">Richard Willian</h1>

            <p className="mt-1 text-sm text-muted-foreground">
              @richard · Congregação do Planalto
            </p>

            <Badge variant="secondary" className="mt-2">
              Membro
            </Badge>
          </div>
        </div>

        <div className="flex gap-2">
          <Button asChild variant="outline" className="gap-2">
            <Link to="/profile/edit">
              <Edit3 className="size-4" />
              Editar perfil
            </Link>
          </Button>

          <Button asChild variant="outline" className="gap-2">
            <Link to="/profile/password">
              <KeyRound className="size-4" />
              Alterar senha
            </Link>
          </Button>
        </div>
      </section>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric value="12" label="Quizzes" />
        <Metric value="860" label="Pontos" />
        <Metric value="3" label="Recitativos" />
        <Metric value="28" label="Publicações" />
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Atividade recente</h2>

        <Card className="mt-4 border-border/80 shadow-[var(--shadow-card)]">
          <CardContent className="divide-y p-0">
            <Activity
              text="Concluiu o quiz Personagens Bíblicos"
              date="2 dias"
            />
            <Activity text="Realizou recitativo João 3:16" date="5 dias" />
            <Activity text="Publicou um novo momento" date="1 semana" />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <Card className="border-border/80 shadow-[var(--shadow-card)]">
      <CardContent className="p-5 text-center">
        <p className="text-2xl font-semibold">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

function Activity({ text, date }: { text: string; date: string }) {
  return (
    <div className="flex justify-between gap-5 px-5 py-4 text-sm">
      <span>{text}</span>
      <span className="shrink-0 text-muted-foreground">{date}</span>
    </div>
  );
}
