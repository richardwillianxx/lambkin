import {
  formatDistanceToNowStrict,
  isToday,
  isTomorrow,
  format,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CalendarDays,
  CircleHelp,
  Clapperboard,
  Vote,
  type LucideIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";

import { useEvents } from "@/features/agenda/api";
import { localDateOnly } from "@/features/agenda/event-labels";
import { usePolls } from "@/features/polls/api";
import { useQuizzes } from "@/features/quizzes/api";
import { useVideos } from "@/features/videos/api";
import { useAppearance } from "@/app/providers/use-appearance";
import { pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

type Highlight = {
  key: string;
  to: string;
  icon: LucideIcon;
  kicker: string;
  title: string;
  detail: string;
  tone: "primary" | "amber" | "sky" | "rose";
  image?: string;
};

const tones: Record<Highlight["tone"], string> = {
  primary: "bg-primary text-primary-foreground",
  amber: "bg-amber-100 text-amber-950 dark:bg-amber-500/15 dark:text-amber-100",
  sky: "bg-sky-100 text-sky-950 dark:bg-sky-500/15 dark:text-sky-100",
  rose: "bg-rose-100 text-rose-950 dark:bg-rose-500/15 dark:text-rose-100",
};

/** "Hoje 19:30", "Amanhã 19:30" ou "em 3 dias". */
function whenText(start: Date) {
  const time = format(start, "HH:mm");
  if (isToday(start)) return `Hoje às ${time}`;
  if (isTomorrow(start)) return `Amanhã às ${time}`;
  return `${formatDistanceToNowStrict(start, { locale: ptBR, addSuffix: true })} · ${format(start, "EEE", { locale: ptBR })} ${time}`;
}

/**
 * Faixa de destaques do Início: o que pede atenção agora
 * (próximo evento, enquete para votar, quiz aberto, vídeo em destaque).
 */
export function TodayStrip() {
  const reduceMotion = useReducedMotion();
  const { experienceMode } = useAppearance();
  const now = new Date();
  const events = useEvents(
    localDateOnly(now),
    localDateOnly(new Date(now.getTime() + 7 * 86_400_000)),
  );
  const polls = usePolls("open");
  const quizzes = useQuizzes();
  const videos = useVideos({
    tab: experienceMode === "CHILD" ? "children" : "recommended",
    page: 1,
    limit: 6,
  });

  const items: Highlight[] = [];

  const quiz = quizzes.data?.find(
    (item) =>
      item.quiz_state === "ACTIVE" && item.myAttemptsCount < item.max_attempts,
  );
  if (quiz) {
    items.push({
      key: "quiz",
      to: `/quizzes/${quiz.id}/play`,
      icon: CircleHelp,
      kicker: "Quiz disponível",
      title: quiz.title,
      detail: `${pluralize(quiz.questionCount, "pergunta", "perguntas")} · ${
        quiz.myAttemptsCount === 0
          ? "você ainda não respondeu"
          : pluralize(
              quiz.max_attempts - quiz.myAttemptsCount,
              "tentativa restante",
              "tentativas restantes",
            )
      }`,
      tone: "primary",
    });
  }

  const event = events.data?.items.find(
    (item) => new Date(item.end ?? item.start) >= now,
  );
  if (event) {
    items.push({
      key: "event",
      to: `/agenda/${event.eventId}`,
      icon: CalendarDays,
      kicker: "Próximo na agenda",
      title: event.title,
      detail: whenText(new Date(event.start)),
      tone: "sky",
    });
  }

  const poll = polls.data?.find((item) => item.canVote && !item.hasVoted);
  if (poll) {
    items.push({
      key: "poll",
      to: "/polls",
      icon: Vote,
      kicker: "Enquete para você votar",
      title: poll.question,
      detail: poll.closesAt
        ? `Encerra ${formatDistanceToNowStrict(new Date(poll.closesAt), { locale: ptBR, addSuffix: true })}`
        : "Sua opinião conta",
      tone: "amber",
    });
  }

  const video =
    videos.data?.items.find((item) => item.featured) ?? videos.data?.items[0];
  if (video) {
    items.push({
      key: "video",
      to: "/videos",
      icon: Clapperboard,
      kicker: video.featured ? "Vídeo em destaque" : "Vídeo recomendado",
      title: video.title,
      detail: video.channelName ?? "Assista no Lambkin",
      tone: "rose",
      image: video.thumbnailUrl,
    });
  }

  if (items.length === 0) return null;

  return (
    <section aria-label="Destaques" className="mb-6">
      <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
        {items.map((item, index) => (
          <motion.div
            key={item.key}
            className="w-[240px] shrink-0 snap-start sm:w-[260px]"
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.06 }}
            whileHover={reduceMotion ? undefined : { y: -3 }}
          >
            <Link
              to={item.to}
              className={cn(
                "flex h-full min-h-[132px] flex-col overflow-hidden rounded-2xl shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                tones[item.tone],
              )}
            >
              {item.image && (
                <img
                  src={item.image}
                  alt=""
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                  className="h-16 w-full object-cover"
                />
              )}
              <span className="flex flex-1 flex-col p-4">
                <span className="flex items-center gap-1.5 text-xs font-semibold opacity-80">
                  <item.icon className="size-3.5" />
                  {item.kicker}
                </span>
                <span className="mt-1.5 line-clamp-2 text-sm leading-snug font-semibold">
                  {item.title}
                </span>
                <span className="mt-auto pt-2 text-xs opacity-75">
                  {item.detail}
                </span>
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
