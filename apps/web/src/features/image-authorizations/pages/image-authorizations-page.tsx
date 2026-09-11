import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Search, ShieldCheck, ShieldX } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { mockImageAuthorizations } from "@/mocks/admin";

export function ImageAuthorizationsPage() {
  const [search, setSearch] = useState("");
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <header>
        <p className="text-sm font-medium text-primary">Administração</p>

        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Autorizações de imagem
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Consulte a situação de autorização dos membros.
        </p>
        <Button asChild className="mt-4">
          <Link to="/admin/image-authorizations/new">Nova autorização</Link>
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

      <div className="mt-6 space-y-4">
        {mockImageAuthorizations
          .filter((item) =>
            [item.name]
              .join(" ")
              .toLocaleLowerCase("pt-BR")
              .includes(search.toLocaleLowerCase("pt-BR")),
          )
          .map((authorization) => (
            <Card
              key={authorization.id}
              className="border-border/80 shadow-[var(--shadow-card)]"
            >
              <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-4">
                  <Avatar className="size-12">
                    <AvatarFallback className="bg-primary-soft font-semibold text-primary">
                      {authorization.initials}
                    </AvatarFallback>
                  </Avatar>

                  <div>
                    <Link
                      to={`/admin/image-authorizations/${authorization.id}`}
                      className="font-semibold hover:underline"
                    >
                      {authorization.name}
                    </Link>

                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {authorization.age} anos · {authorization.congregation}
                    </p>
                  </div>
                </div>

                <div
                  className={`flex min-w-[280px] items-start gap-3 rounded-2xl p-4 ${
                    authorization.authorized ? "bg-[#e8f3ee]" : "bg-[#f8eded]"
                  }`}
                >
                  {authorization.authorized ? (
                    <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#4f7865]" />
                  ) : (
                    <ShieldX className="mt-0.5 size-5 shrink-0 text-destructive" />
                  )}

                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">
                        {authorization.authorized
                          ? "Uso de imagem autorizado"
                          : "Uso de imagem não autorizado"}
                      </p>

                      {authorization.authorized && (
                        <CheckCircle2 className="size-4 text-[#4f7865]" />
                      )}
                    </div>

                    {authorization.authorized ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {authorization.authorizedBy} · {authorization.date}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Nenhuma autorização ativa.
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
      </div>
    </div>
  );
}
