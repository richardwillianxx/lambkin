import { useState } from "react";
import { Link } from "react-router-dom";
import { mockQuizzes, mockRecitatives } from "@/mocks/visual-flows";
import { mockPosts } from "@/mocks/posts";
import {
  BookOpen,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  Trophy,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function FeedPage() {
  const [reacted, setReacted] = useState(false);
  return (
    <div className="mx-auto grid w-full max-w-[1280px] gap-8 px-4 py-7 sm:px-6 lg:grid-cols-[minmax(0,720px)_280px] lg:px-8 lg:py-10">
      <section className="min-w-0">
        <header className="mb-7">
          <p className="text-sm font-medium text-primary">
            Congregação do Planalto
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Olá, Richard
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Veja o que está acontecendo na sua congregação.
          </p>
        </header>

        <Card className="mb-6 overflow-hidden border-0 bg-gradient-to-r from-primary to-brand-400 text-white shadow-[var(--shadow-card)]">
          <CardContent className="flex items-center justify-between gap-6 p-5">
            <div>
              <Badge className="mb-3 border-0 bg-white/15 text-white">
                Quiz da semana
              </Badge>

              <h2 className="text-lg font-semibold">Conhecimentos Bíblicos</h2>

              <p className="mt-1 text-sm text-white/70">
                10 perguntas · disponível agora
              </p>
            </div>

            <Button
              asChild
              variant="secondary"
              className="shrink-0 bg-white text-primary hover:bg-white/90"
            >
              <Link to={`/quizzes/${mockQuizzes[0].id}/play`}>Participar</Link>
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card className="overflow-hidden border-border/80 shadow-[var(--shadow-card)]">
            <CardContent className="p-0">
              <div className="flex items-center gap-3 p-5 pb-4">
                <Avatar>
                  <AvatarFallback className="bg-primary-soft font-semibold text-primary">
                    CP
                  </AvatarFallback>
                </Avatar>

                <div>
                  <p className="text-sm font-semibold">
                    Congregação do Planalto
                  </p>
                  <p className="text-xs text-muted-foreground">Hoje, 18:40</p>
                </div>
              </div>

              <p className="px-5 pb-4 text-[15px] leading-6">
                Alguns registros do nosso encontro deste final de semana.
              </p>

              <div className="mx-5 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-50 via-brand-100 to-brand-200">
                <ImageIcon className="size-10 text-primary/25" />
              </div>

              <div className="flex items-center gap-5 px-5 py-4 text-sm text-muted-foreground">
                <button
                  type="button"
                  aria-pressed={reacted}
                  onClick={() => setReacted(!reacted)}
                  className="flex items-center gap-2 transition-colors hover:text-primary"
                >
                  <Heart
                    className={`size-[18px] ${reacted ? "fill-primary text-primary" : ""}`}
                  />
                  {24 + Number(reacted)} reações
                </button>
                <Link
                  to={`/posts/${mockPosts[0].id}`}
                  className="text-primary hover:underline"
                >
                  Ver publicação
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-[var(--shadow-card)]">
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback className="bg-brand-400 font-semibold text-white">
                    GA
                  </AvatarFallback>
                </Avatar>

                <div>
                  <p className="text-sm font-semibold">Gabriel Alves</p>
                  <p className="text-xs text-muted-foreground">Ontem, 09:12</p>
                </div>
              </div>

              <p className="mt-4 text-[15px] leading-6">
                Muito grato pela recitação deste domingo. Foi edificante para
                todos nós.
              </p>
              <Link
                to={`/posts/${mockPosts[1].id}`}
                className="mt-4 inline-block text-sm text-primary hover:underline"
              >
                Ver publicação
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      <aside>
        <div className="sticky top-8 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Esta semana
          </p>

          <ContextCard
            to={`/recitatives/${mockRecitatives[0].id}`}
            icon={BookOpen}
            label="Próximo recitativo"
            value="João 3:16"
            detail="08 de setembro"
          />

          <ContextCard
            to="/ranking"
            icon={Trophy}
            label="Sua posição"
            value="#5 no ranking"
            detail="860 pontos"
          />

          <Card className="border-border/80 shadow-[var(--shadow-card)]">
            <CardContent className="p-4">
              <Link
                to="/ranking"
                className="text-sm font-semibold hover:underline"
              >
                Top 3 ranking
              </Link>

              <div className="mt-4 space-y-3">
                {[
                  ["1", "Marcos", "980"],
                  ["2", "Ana", "910"],
                  ["3", "Lucas", "870"],
                ].map(([position, name, score]) => (
                  <div
                    key={position}
                    className="flex items-center gap-3 text-sm"
                  >
                    <span className="w-4 text-xs font-semibold text-primary">
                      {position}
                    </span>

                    <div className="size-7 rounded-full bg-brand-100" />

                    <span className="flex-1 font-medium">{name}</span>

                    <span className="text-xs text-muted-foreground">
                      {score}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </aside>
    </div>
  );
}

type ContextCardProps = {
  icon: typeof BookOpen;
  label: string;
  value: string;
  detail: string;
  to: string;
};

function ContextCard({
  icon: Icon,
  label,
  value,
  detail,
  to,
}: ContextCardProps) {
  return (
    <Link to={to}>
      <Card className="border-border/80 shadow-[var(--shadow-card)]">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Icon className="size-[17px]" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-0.5 text-sm font-semibold">{value}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
            </div>

            <ChevronRight className="mt-1 size-4 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
