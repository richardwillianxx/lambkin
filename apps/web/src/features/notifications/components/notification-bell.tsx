import { Bell } from "lucide-react";
import { Link } from "react-router-dom";

import { useUnreadCount } from "@/features/notifications/api";
import { cn } from "@/lib/utils";

/** Sininho com contador (cabeçalho do celular). */
export function NotificationBell({ className }: { className?: string }) {
  const unread = useUnreadCount();
  const count = unread.data ?? 0;

  return (
    <Link
      to="/notifications"
      aria-label={
        count > 0 ? `Notificações: ${count} não lidas` : "Notificações"
      }
      className={cn(
        "relative flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
        className,
      )}
    >
      <Bell className="size-5" />
      {count > 0 && (
        <CountBadge count={count} className="absolute -top-0.5 -right-0.5" />
      )}
    </Link>
  );
}

export function CountBadge({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold text-white tabular-nums",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
