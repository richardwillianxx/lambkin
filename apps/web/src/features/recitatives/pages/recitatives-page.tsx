import { useState } from "react";
import { Link } from "react-router-dom";
import { mockRecitatives } from "@/mocks/visual-flows";
import { CalendarDays, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function RecitativesPage() {
  const [tab, setTab] = useState("Próximos");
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

        <Button asChild className="gap-2">
          <Link to="/recitatives/new">
            <Plus className="size-4" />
            Novo recitativo
          </Link>
        </Button>
      </header>

      <div className="mt-7 flex gap-2">
        {["Próximos", "Realizados"].map((label) => (
          <Button
            key={label}
            size="sm"
            variant={tab === label ? "default" : "ghost"}
            aria-pressed={tab === label}
            onClick={() => setTab(label)}
          >
            {label}
          </Button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {tab === "Realizados" && (
          <p className="text-sm text-muted-foreground">
            Nenhum recitativo realizado nos dados de exemplo.
          </p>
        )}
        {mockRecitatives
          .filter((item) =>
            tab === "Próximos"
              ? item.status === "Agendado"
              : item.status === "Realizado",
          )
          .map(
            ({
              id,
              day,
              month,
              person: name,
              group,
              passage: bible,
              assistant,
            }) => (
              <Card
                key={`${name}-${bible}`}
                className="border-border/80 shadow-[var(--shadow-card)]"
              >
                <CardContent className="flex gap-5 p-5">
                  <div className="flex w-14 shrink-0 flex-col items-center justify-center border-r pr-5">
                    <span className="text-xl font-semibold text-primary">
                      {day}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {month}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/recitatives/${id}`}
                        className="font-semibold hover:underline"
                      >
                        {name}
                      </Link>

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
            ),
          )}
      </div>
    </div>
  );
}
