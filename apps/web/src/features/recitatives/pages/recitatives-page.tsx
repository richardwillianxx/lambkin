import { CalendarDays, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const recitatives = [
  ["08", "SET", "João Silva", "Primeiro conjunto", "João 3:16", "Carlos"],
  ["08", "SET", "Marina Costa", "Segundo conjunto", "Salmos 23:1–4", "Carlos"],
  ["15", "SET", "Pedro Souza", "Primeiro conjunto", "Mateus 5:1–12", "Ana"],
];

export function RecitativesPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Agenda</p>

          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Recitativos
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Acompanhe os próximos recitativos da congregação.
          </p>
        </div>

        <Button className="hidden gap-2 sm:flex">
          <Plus className="size-4" />
          Novo recitativo
        </Button>
      </header>

      <div className="mt-7 flex gap-2">
        <Button size="sm">Próximos</Button>
        <Button size="sm" variant="ghost">
          Realizados
        </Button>
      </div>

      <div className="mt-6 space-y-4">
        {recitatives.map(([day, month, name, group, bible, assistant]) => (
          <Card
            key={`${name}-${bible}`}
            className="border-border/80 shadow-[var(--shadow-card)]"
          >
            <CardContent className="flex gap-5 p-5">
              <div className="flex w-14 shrink-0 flex-col items-center justify-center border-r pr-5">
                <span className="text-xl font-semibold text-primary">
                  {day}
                </span>
                <span className="text-xs text-muted-foreground">{month}</span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{name}</p>

                  <Badge variant="secondary">{group}</Badge>
                </div>

                <p className="mt-1 text-sm font-medium">{bible}</p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Congregação do Planalto · auxiliar {assistant}
                </p>
              </div>

              <CalendarDays className="hidden size-5 text-muted-foreground sm:block" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
