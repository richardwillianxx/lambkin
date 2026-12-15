import { useState } from "react";
import { Link } from "react-router-dom";
import { MoreHorizontal, Plus, Search } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { mockPeople } from "@/mocks/admin";

export function PeoplePage() {
  const [search, setSearch] = useState("");
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Administração</p>

          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Pessoas
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Gerencie membros e responsáveis cadastrados.
          </p>
        </div>

        <Button asChild className="gap-2">
          <Link to="/admin/people/new">
            <Plus className="size-4" />
            Nova pessoa
          </Link>
        </Button>
      </header>

      <div className="relative mt-7 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar pessoa..."
          className="h-11 bg-white pl-10"
        />
      </div>

      <Card className="mt-6 overflow-hidden border-border/80 shadow-[var(--shadow-card)]">
        <CardContent className="p-0">
          <div className="hidden grid-cols-[2fr_1.4fr_1fr_100px_48px] gap-4 border-b bg-muted/40 px-5 py-3 text-xs font-medium text-muted-foreground md:grid">
            <span>Pessoa</span>
            <span>Congregação</span>
            <span>Função</span>
            <span>Status</span>
            <span />
          </div>

          <div className="divide-y">
            {mockPeople
              .filter((item) =>
                [item.name, item.role]
                  .join(" ")
                  .toLocaleLowerCase("pt-BR")
                  .includes(search.toLocaleLowerCase("pt-BR")),
              )
              .map((person) => (
                <div
                  key={person.id}
                  className="grid gap-4 px-5 py-4 md:grid-cols-[2fr_1.4fr_1fr_100px_48px] md:items-center"
                >
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarFallback className="bg-primary-soft font-semibold text-primary">
                        {person.initials}
                      </AvatarFallback>
                    </Avatar>

                    <div>
                      <p className="text-sm font-semibold">{person.name}</p>

                      <p className="text-xs text-muted-foreground md:hidden">
                        {person.congregation}
                      </p>
                    </div>
                  </div>

                  <p className="hidden text-sm text-muted-foreground md:block">
                    {person.congregation}
                  </p>

                  <p className="text-sm">{person.role}</p>

                  <Badge
                    variant="secondary"
                    className={
                      person.status === "Ativo"
                        ? "w-fit bg-primary-soft text-primary"
                        : "w-fit"
                    }
                  >
                    {person.status}
                  </Badge>

                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    aria-label={`Ver ${person.name}`}
                  >
                    <Link to={`/admin/people/${person.id}`}>
                      <MoreHorizontal className="size-4" />
                    </Link>
                  </Button>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
