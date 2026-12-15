import { BookOpen, ChevronRight, ImagePlus, Trophy } from "lucide-react";
import { Link } from "react-router-dom";

import { useCurrentUser } from "@/app/providers/use-auth";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePinnedPosts } from "@/features/posts/api";
import { NextEventCard } from "@/features/agenda/components/next-event-card";
import { BirthdayTodayBanner } from "@/features/birthdays/components/birthday-today-banner";
import { BirthdaysCard } from "@/features/birthdays/components/birthdays-card";
import { FeedList } from "@/features/posts/components/feed-list";
import { PostCard } from "@/features/posts/components/post-card";
import { useQuizzes } from "@/features/quizzes/api";
import { useGeneralRanking } from "@/features/ranking/api";
import { useRecitatives } from "@/features/recitatives/api";
import {
  bibleReference,
  formatDateLong,
  pluralize,
  todayDateOnly,
} from "@/lib/format";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

export function FeedPage() {
  const user = useCurrentUser();

  return (
    <div className="mx-auto grid w-full max-w-[1120px] gap-8 px-4 py-7 sm:px-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:px-8 lg:py-10">
      <section className="min-w-0">
        <header className="mb-6">
          <p className="text-sm font-medium text-primary">
            {user.congregation.name}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            {greeting()}, {user.preferredName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Veja o que está acontecendo na sua comunidade.
          </p>
        </header>

        <Link to="/posts/new" className="mb-5 block">
          <Card className="border-border/80 py-0 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)]">
            <CardContent className="flex items-center gap-3 p-4">
              <UserAvatar name={user.fullName} seed={user.id} />
              <span className="flex-1 rounded-full bg-muted px-4 py-2.5 text-sm text-muted-foreground">
                Compartilhe um momento...
              </span>
              <span className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary">
                <ImagePlus className="size-[18px]" />
              </span>
            </CardContent>
          </Card>
        </Link>

        <BirthdayTodayBanner />

        <PinnedNotices />

        <QuizHighlight />

        <FeedList />
      </section>

      <aside className="hidden lg:block">
        <div className="sticky top-8 space-y-4">
          <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Na sua comunidade
          </p>
          <NextEventCard />
          <NextRecitativeCard />
          <RankingCard />
          <BirthdaysCard />
        </div>
      </aside>
    </div>
  );
}

/** Avisos fixados pela congregação, sempre no topo até a data escolhida. */
function PinnedNotices() {
  const pinned = usePinnedPosts();

  if (!pinned.data?.length) return null;

  return (
    <section aria-label="Avisos fixados" className="mb-6 space-y-4">
      {pinned.data.map((post) => (
        <PostCard key={post.id} post={post} pinned />
      ))}
    </section>
  );
}

function QuizHighlight() {
  const quizzes = useQuizzes();

  const quiz = quizzes.data?.find(
    (item) =>
      item.quiz_state === "ACTIVE" && item.myAttemptsCount < item.max_attempts,
  );

  if (!quiz) return null;

  return (
    <Card className="mb-6 overflow-hidden border-0 bg-primary py-0 text-primary-foreground shadow-[var(--shadow-card)]">
      <CardContent className="flex items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <span className="inline-flex h-6 items-center rounded-full bg-primary-foreground/15 px-2.5 text-xs font-medium">
            Quiz disponível
          </span>
          <h2 className="mt-3 truncate text-lg font-semibold">{quiz.title}</h2>
          <p className="mt-1 text-sm opacity-80">
            {pluralize(quiz.questionCount, "pergunta", "perguntas")} ·{" "}
            {quiz.myAttemptsCount === 0
              ? "você ainda não respondeu"
              : `${quiz.max_attempts - quiz.myAttemptsCount} tentativa(s) restante(s)`}
          </p>
        </div>
        <Button
          asChild
          variant="secondary"
          className="shrink-0 bg-primary-foreground text-primary hover:bg-primary-foreground/90"
        >
          <Link to={`/quizzes/${quiz.id}/play`}>Participar</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function ContextCard({
  to,
  icon: Icon,
  label,
  value,
  detail,
}: {
  to: string;
  icon: typeof BookOpen;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <Link to={to} className="block">
      <Card className="border-border/80 py-0 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)]">
        <CardContent className="flex items-start gap-3 p-4">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Icon className="size-[17px]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-0.5 truncate text-sm font-semibold">{value}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {detail}
            </p>
          </div>
          <ChevronRight className="mt-1 size-4 text-muted-foreground" />
        </CardContent>
      </Card>
    </Link>
  );
}

function NextRecitativeCard() {
  const recitatives = useRecitatives();

  if (recitatives.isPending)
    return <Skeleton className="h-[86px] rounded-2xl" />;

  const today = todayDateOnly();
  const next = recitatives.data
    ?.filter((item) => item.recitative_date.slice(0, 10) >= today)
    .sort((a, b) => a.recitative_date.localeCompare(b.recitative_date))[0];

  if (!next) {
    return (
      <ContextCard
        to="/recitatives"
        icon={BookOpen}
        label="Recitativos"
        value="Nenhum agendado"
        detail="Veja a agenda completa"
      />
    );
  }

  return (
    <ContextCard
      to={`/recitatives/${next.id}`}
      icon={BookOpen}
      label="Próximo recitativo"
      value={bibleReference(
        next.bible_book,
        next.bible_chapter,
        next.bible_verse,
      )}
      detail={`${next.name} · ${formatDateLong(next.recitative_date.slice(0, 10))}`}
    />
  );
}

function RankingCard() {
  const user = useCurrentUser();
  const ranking = useGeneralRanking(user.congregation.id, 3);

  if (ranking.isPending) return <Skeleton className="h-[180px] rounded-2xl" />;
  if (ranking.isError) return null;

  const { items, me } = ranking.data;

  return (
    <>
      <ContextCard
        to="/ranking"
        icon={Trophy}
        label="Sua posição na congregação"
        value={me ? `#${me.position} no ranking` : "Ainda sem pontos"}
        detail={
          me
            ? pluralize(me.totalScore, "ponto", "pontos")
            : "Responda um quiz para entrar"
        }
      />

      {items.length > 0 && (
        <Card className="border-border/80 py-0 shadow-[var(--shadow-card)]">
          <CardContent className="p-4">
            <Link
              to="/ranking"
              className="text-sm font-semibold hover:underline"
            >
              Top 3 da congregação
            </Link>
            <ol className="mt-4 space-y-3">
              {items.map((entry) => (
                <li
                  key={entry.userId}
                  className="flex items-center gap-3 text-sm"
                >
                  <span className="w-4 text-xs font-semibold text-primary">
                    {entry.position}
                  </span>
                  <UserAvatar
                    name={entry.user?.person.full_name}
                    seed={entry.userId}
                    size="sm"
                  />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {entry.user?.person.preferred_name ?? "—"}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {entry.totalScore}
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
    </>
  );
}
