import { Link } from "react-router-dom";

import { UserMenu } from "@/app/layouts/components/user-menu";
import { BrandMark } from "@/components/shared/brand-mark";
import { NotificationBell } from "@/features/notifications/components/notification-bell";

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b bg-background/90 px-4 backdrop-blur lg:hidden">
      <Link to="/feed" aria-label="Lambkin — início">
        <BrandMark size="sm" />
      </Link>
      <div className="flex items-center gap-1">
        <NotificationBell />
        <UserMenu compact />
      </div>
    </header>
  );
}
