import type { AppNotification } from "@/lib/api/types";

/** Frase principal e link de cada notificação. */
export function describeNotification(notification: AppNotification): {
  title: string;
  link: string | null;
} {
  const who = notification.actor?.name ?? "Alguém";

  const link =
    notification.entityType === "post" && notification.entityId
      ? `/posts/${notification.entityId}`
      : notification.entityType === "quiz" && notification.entityId
        ? `/quizzes/${notification.entityId}`
        : notification.entityType === "event" && notification.entityId
          ? `/agenda/${notification.entityId}`
          : notification.entityType === "poll"
            ? "/polls"
            : notification.entityType === "invite_request"
              ? "/admin/invites"
              : notification.entityType === "report"
                ? "/admin/moderation"
                : null;

  switch (notification.type) {
    case "POST_COMMENT":
      return {
        title: `${who} comentou na sua publicação`,
        link: link ? `${link}#comentarios` : null,
      };
    case "POST_REACTION":
      return { title: `${who} reagiu à sua publicação`, link };
    case "QUIZ_PUBLISHED":
      return { title: "Tem quiz novo!", link };
    case "CONTENT_HIDDEN":
      // A publicação pode ter sido ocultada: não leva a lugar nenhum.
      return { title: "Aviso da moderação", link: null };
    case "PINNED_NOTICE":
      return { title: "Novo aviso da congregação", link };
    case "BIRTHDAY":
      return {
        title: `Hoje é aniversário de ${notification.preview ?? "alguém da congregação"} 🎉`,
        link: "/feed",
      };
    case "EVENT_REMINDER_WEEK":
      return { title: "Chegando na agenda (menos de 1 semana)", link };
    case "EVENT_REMINDER_DAY":
      return { title: "Lembrete da agenda (menos de 1 dia)", link };
    case "EVENT_REMINDER_HOUR":
      return { title: "Começa em 1 hora", link };
    case "POLL_CREATED":
      return { title: "Nova enquete: dê o seu voto", link };
    case "INVITE_REQUEST":
      return { title: "Novo cadastro pelo convite: aprove", link };
    case "REPORT_CREATED":
      return { title: `${who} enviou uma denúncia`, link };
    default:
      return { title: "Notificação", link };
  }
}
