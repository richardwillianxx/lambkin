import { CalendarDays, Heart, ImageIcon, Sparkles, Trophy } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

const colors = [
  ["Brand 50", "#F0F3FA"],
  ["Brand 100", "#D5DEEF"],
  ["Brand 200", "#B1C9EF"],
  ["Brand 300", "#8AAEE0"],
  ["Brand 400", "#638ECB"],
  ["Brand 500", "#395886"],
];

function DesignSystemPage() {
  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-6xl space-y-10">
        <header className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-primary">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <Sparkles className="size-4" />
              </div>

              <span className="text-sm font-semibold tracking-wide">
                LAMBKIN
              </span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
              Design System
            </h1>

            <p className="mt-2 max-w-2xl text-muted-foreground">
              Uma interface moderna, confortável e acolhedora, com personalidade
              sem perder simplicidade.
            </p>
          </div>

          <Badge
            variant="outline"
            className="w-fit border-primary/20 bg-primary-soft px-3 py-1 text-primary"
          >
            Frontend Foundation
          </Badge>
        </header>

        <Separator />

        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold">Paleta Lambkin</h2>
            <p className="text-sm text-muted-foreground">
              A base visual oficial da aplicação.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {colors.map(([name, color]) => (
              <div
                key={color}
                className="overflow-hidden rounded-xl border bg-card shadow-[var(--shadow-card)]"
              >
                <div
                  className="h-20"
                  style={{
                    backgroundColor: color,
                  }}
                />

                <div className="p-3">
                  <p className="text-sm font-medium">{name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{color}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="border-border/80 shadow-[var(--shadow-card)]">
            <CardHeader>
              <CardTitle>Botões e interação</CardTitle>
              <CardDescription>
                Ações principais, secundárias e de menor destaque.
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-wrap gap-3">
              <Button>Continuar</Button>

              <Button variant="secondary">Secundário</Button>

              <Button variant="outline">Cancelar</Button>

              <Button variant="ghost">Ação discreta</Button>

              <Button disabled>Carregando...</Button>
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-[var(--shadow-card)]">
            <CardHeader>
              <CardTitle>Campos</CardTitle>
              <CardDescription>
                Formulários limpos e com foco visual suave.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Usuário</label>
                <Input placeholder="Digite seu usuário" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Senha</label>
                <Input type="password" placeholder="••••••••" />
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold">Identidade em contexto</h2>
            <p className="text-sm text-muted-foreground">
              Alguns exemplos de como o Lambkin pode se comportar nas telas
              reais.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="group border-border/80 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]">
              <CardHeader>
                <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Trophy className="size-5" />
                </div>

                <CardTitle>Quiz da semana</CardTitle>

                <CardDescription>
                  Conhecimentos Bíblicos · 10 perguntas
                </CardDescription>
              </CardHeader>

              <CardContent>
                <Button className="w-full">Participar</Button>
              </CardContent>
            </Card>

            <Card className="group border-border/80 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]">
              <CardHeader>
                <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <CalendarDays className="size-5" />
                </div>

                <CardTitle>Próximo recitativo</CardTitle>

                <CardDescription>
                  João Silva · Primeiro conjunto
                </CardDescription>
              </CardHeader>

              <CardContent>
                <p className="font-medium">João 3:16</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Domingo · 08 de setembro
                </p>
              </CardContent>
            </Card>

            <Card className="group border-border/80 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]">
              <CardHeader>
                <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <ImageIcon className="size-5" />
                </div>

                <CardTitle>Compartilhe um momento</CardTitle>

                <CardDescription>
                  Publique fotos e novidades para sua congregação.
                </CardDescription>
              </CardHeader>

              <CardContent>
                <Button variant="outline" className="w-full">
                  Nova publicação
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Card className="overflow-hidden border-border/80 shadow-[var(--shadow-card)]">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback className="bg-primary-soft font-semibold text-primary">
                    CP
                  </AvatarFallback>
                </Avatar>

                <div>
                  <CardTitle className="text-base">
                    Congregação do Planalto
                  </CardTitle>
                  <CardDescription>Hoje, 18:40</CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <p>Alguns registros do nosso encontro deste final de semana.</p>

              <div className="flex aspect-[16/8] items-center justify-center rounded-xl bg-gradient-to-br from-brand-100 via-brand-50 to-brand-200">
                <ImageIcon className="size-8 text-primary/40" />
              </div>

              <button
                type="button"
                className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
              >
                <Heart className="size-4" />
                24 reações
              </button>
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-[var(--shadow-card)]">
            <CardHeader>
              <CardTitle>Carregamento</CardTitle>
              <CardDescription>
                Estados de loading também fazem parte da experiência.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full" />

                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>

              <Skeleton className="h-32 w-full rounded-xl" />

              <div className="space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            </CardContent>
          </Card>
        </section>
        <section aria-labelledby="empty-state-heading" className="space-y-4">
          <h2 id="empty-state-heading" className="text-xl font-semibold">
            Estado vazio
          </h2>

          <Card className="border-border/80 shadow-[var(--shadow-card)]">
            <CardContent>
              <EmptyState
                title="Nenhuma publicação por aqui"
                description="Quando houver novidades, elas aparecerão neste espaço."
              />
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}

export default DesignSystemPage;
