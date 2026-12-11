import { NavLink } from "react-router-dom";

import type { NavItem } from "@/app/layouts/navigation";
import { usePendingInviteRequests } from "@/features/invites/api";
import { usePendingReportsCount } from "@/features/moderation/api";
import { useUnreadCount } from "@/features/notifications/api";
import { CountBadge } from "@/features/notifications/components/notification-bell";
import { cn } from "@/lib/utils";

export function SidebarNavLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cn(
          "flex h-(--control-height-sm) items-center gap-3 rounded-xl px-3 text-sm font-medium text-sidebar-foreground transition-colors duration-150",
          "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
        )
      }
    >
      <Icon className="size-(--icon-size)" />
      <span className="flex-1">{item.label}</span>
      {item.badge === "notifications" && <UnreadBadge />}
      {item.badge === "reports" && <ReportsBadge />}
      {item.badge === "invites" && <InvitesBadge />}
    </NavLink>
  );
}

function UnreadBadge() {
  const count = useUnreadCount().data ?? 0;
  return count > 0 ? <CountBadge count={count} /> : null;
}

function ReportsBadge() {
  const count = usePendingReportsCount().data ?? 0;
  return count > 0 ? <CountBadge count={count} /> : null;
}

function InvitesBadge() {
  const count = usePendingInviteRequests().data ?? 0;
  return count > 0 ? <CountBadge count={count} /> : null;
}
