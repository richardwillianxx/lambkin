/** Tipos de notificação do sininho. */
export const NotificationType = {
  /** Alguém comentou na sua publicação. */
  POST_COMMENT: 'POST_COMMENT',
  /** Alguém reagiu à sua publicação. */
  POST_REACTION: 'POST_REACTION',
  /** Saiu um quiz novo. */
  QUIZ_PUBLISHED: 'QUIZ_PUBLISHED',
  /** Uma publicação ou comentário seu foi ocultado pela moderação. */
  CONTENT_HIDDEN: 'CONTENT_HIDDEN',
  /** Um aviso foi fixado no topo do feed da sua congregação. */
  PINNED_NOTICE: 'PINNED_NOTICE',
  /** Hoje é aniversário de alguém da sua congregação. */
  BIRTHDAY: 'BIRTHDAY',
  /** Lembrete de evento da agenda (até 1 semana antes). */
  EVENT_REMINDER_WEEK: 'EVENT_REMINDER_WEEK',
  /** Lembrete de evento da agenda (até 24 h antes). */
  EVENT_REMINDER_DAY: 'EVENT_REMINDER_DAY',
  /** Lembrete de evento da agenda (1 hora antes). */
  EVENT_REMINDER_HOUR: 'EVENT_REMINDER_HOUR',
  /** Nova enquete na sua congregação. */
  POLL_CREATED: 'POLL_CREATED',
  /** (Admins) Alguém se cadastrou por um convite e aguarda aprovação. */
  INVITE_REQUEST: 'INVITE_REQUEST',
  /** (Admins) Chegou uma denúncia nova. */
  REPORT_CREATED: 'REPORT_CREATED',
} as const;

export type NotificationTypeValue =
  (typeof NotificationType)[keyof typeof NotificationType];

/** Para onde a notificação leva: o web monta o link a partir disto. */
export type NotificationEntity =
  'post' | 'quiz' | 'report' | 'person' | 'event' | 'poll' | 'invite_request';

export interface NotifyInput {
  userId: number;
  actorUserId?: number | null;
  type: NotificationTypeValue;
  entityType?: NotificationEntity | null;
  entityId?: number | null;
  preview?: string | null;
}
