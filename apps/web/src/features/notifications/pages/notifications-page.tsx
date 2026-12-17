import {
  Bell,
  CheckCheck,
  Cake,
  CalendarClock,
  CircleHelp,
  Flag,
  Heart,
  LoaderCircle,
  MessageCircle,
  Pin,
  Vote,
  ShieldAlert,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { EmptyState } from "@/components/shared/empty-state";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadCount,
} from "@/features/notifications/api";
import { ReminderSettingsButton } from "@/features/agenda/components/reminder-settings";
import { describeNotification } from "@/features/notifications/notification-text";
import type { AppNotification, NotificationType } from "@/lib/api/types";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";

const icons: Record<NotificationType, LucideIcon> = {
  POST_COMMENT: MessageCircle,
  POST_REACTION: Heart,
  QUIZ_PUBLISHED: CircleHelp,
  CONTENT_HIDDEN: ShieldAlert,
  REPORT_CREATED: Flag,
  PINNED_NOTICE: Pin,
  BIRTHDAY: Cake,
  EVENT_REMINDER_WEEK: CalendarClock,
  EVENT_REMINDER_DAY: CalendarClock,
  EVENT_REMINDER_HOUR: CalendarClock,
  POLL_CREATED: Vote,
  INVITE_REQUEST: UserPlus,
};

export function NotificationsPage() {
  const notifications = useNotifications();
  const unread = useUnreadCount();
  const markAll = useMarkAllNotificationsRead();
  const items = notifications.data?.pages.flat() ?? [];

  return (
    <PageContainer size="narrow">
      <PageHeader
        title="Notificações"
        description="Comentários, reações, quizzes novos, avisos e lembretes da agenda."
        actions={
          <div className="flex flex-wrap gap-2">
            <ReminderSettingsButton variant="ghost" />
            {(unread.data ?? 0) > 0 && (
              <Button
                variant="outline"
                onClick={() => markAll.mutate()}
                disabled={markAll.isPending}
              >
                <CheckCheck className="size-4" />
                Marcar todas como lidas
              </Button>
            )}
          </div>
        }
      />

      {notifications.isPending ? (
        <ListSkeleton />
      ) : notifications.isError ? (
        <QueryError
          error={notifications.error}
          onRetry={() => notifications.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nada por aqui ainda"
          description="Quando alguém comentar ou reagir às suas publicações, aparece aqui."
        />
      ) : (
        <Card className="gap-0 divide-y overflow-hidden border-border/80 py-0 shadow-[var(--shadow-card)]">
          {items.map((item) => (
            <NotificationRow key={item.id} notification={item} />
          ))}
        </Card>
      )}

      {notifications.hasNextPage && (
        <div className="mt-4 flex justify-center">
          <Button
            variant="ghost"
            onClick={() => notifications.fetchNextPage()}
            disabled={notifications.isFetchingNextPage}
          >
            {notifications.isFetchingNextPage && (
              <LoaderCircle className="size-4 animate-spin" />
            )}
            Ver mais
          </Button>
        </div>
      )}
    </PageContainer>
  );
}

function NotificationRow({ notification }: { notification: AppNotification }) {
  const navigate = useNavigate();
  const markRead = useMarkNotificationRead();
  const { title, link } = describeNotification(notification);
  const Icon = icons[notification.type] ?? Bell;
  const isUnread = !notification.readAt;

  function open() {
    if (isUnread) markRead.mutate(notification.id);
    if (link) navigate(link);
  }

  return (
    <button
      type="button"
      onClick={open}
      className={cn(
        "flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/60",
        isUnread && "bg-primary-soft/50",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full",
          notification.type === "CONTENT_HIDDEN" ||
            notification.type === "REPORT_CREATED"
            ? "bg-destructive/10 text-destructive"
            : "bg-primary-soft text-primary",
        )}
      >
        <Icon className="size-[18px]" />
      </span>

      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm", isUnread && "font-semibold")}>
          {title}
        </span>
        {notification.preview && notification.type !== "BIRTHDAY" && (
          <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">
            {notification.preview}
          </span>
        )}
        <span className="mt-1 block text-xs text-muted-foreground">
          {formatRelative(notification.createdAt)}
        </span>
      </span>

      {isUnread && (
        <span
          className="mt-2 size-2.5 shrink-0 rounded-full bg-primary"
          aria-label="Não lida"
        />
      )}
    </button>
  );
}
