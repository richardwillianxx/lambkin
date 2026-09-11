import { useState } from "react";
import { FileClock, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { mockAuditLogs } from "@/mocks/admin";

export function AuditPage() {
  const [search, setSearch] = useState("");
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <header>
        <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <FileClock className="size-5" />
        </div>

        <h1 className="text-3xl font-semibold tracking-tight">Auditoria</h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Histórico das principais ações realizadas na plataforma.
        </p>
      </header>

      <div className="relative mt-7 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar no histórico..."
          className="h-11 bg-white pl-10"
        />
      </div>

      <Card className="mt-6 overflow-hidden border-border/80 shadow-[var(--shadow-card)]">
        <CardContent className="divide-y p-0">
          {mockAuditLogs
            .filter((item) =>
              [item.user, item.action, item.entity]
                .join(" ")
                .toLocaleLowerCase("pt-BR")
                .includes(search.toLocaleLowerCase("pt-BR")),
            )
            .map((log) => (
              <div
                key={log.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{log.user}</p>

                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {log.date}
                  </p>
                </div>

                <Badge variant="secondary">{log.action}</Badge>

                <p className="text-sm text-muted-foreground sm:w-40">
                  {log.entity}
                </p>
              </div>
            ))}
        </CardContent>
      </Card>
    </div>
  );
}
