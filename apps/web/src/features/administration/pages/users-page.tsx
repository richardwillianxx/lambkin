import { useState } from "react";
import { mockUsers } from "@/mocks/admin";
import { MoreHorizontal, Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function UsersPage() {
  const [search, setSearch] = useState("");
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Administração</p>

          <h1 className="mt-1 text-3xl font-semibold">Usuários</h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Gerencie contas, funções e estado de acesso.
          </p>
        </div>

        <Button asChild className="gap-2">
          <Link to="/admin/users/new">
            <Plus className="size-4" />
            Nova conta
          </Link>
        </Button>
      </header>

      <div className="relative mt-7 max-w-md">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar usuário..."
          className="h-11 bg-white pl-10"
        />
      </div>

      <Card className="mt-6 overflow-hidden border-border/80 shadow-[var(--shadow-card)]">
        <CardContent className="divide-y p-0">
          {mockUsers
            .filter((item) =>
              [item.name, item.username, item.role]
                .join(" ")
                .toLocaleLowerCase("pt-BR")
                .includes(search.toLocaleLowerCase("pt-BR")),
            )
            .map(({ id, name, initials, username, role, status }) => (
              <div
                key={username}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
              >
                <Avatar>
                  <AvatarFallback className="bg-primary-soft text-primary">
                    {initials}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{name}</p>
                  <p className="text-sm text-muted-foreground">@{username}</p>
                </div>

                <Badge variant="secondary">{role}</Badge>

                <Badge className="bg-primary-soft text-primary">{status}</Badge>

                <Button asChild variant="ghost" size="icon">
                  <Link to={`/admin/users/${id}`} aria-label={`Ver ${name}`}>
                    <MoreHorizontal className="size-4" />
                  </Link>
                </Button>
              </div>
            ))}
        </CardContent>
      </Card>
    </div>
  );
}
