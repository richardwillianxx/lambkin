import { Link } from "react-router-dom";

import { SidebarNavLink } from "@/app/layouts/components/nav-link-item";
import { UserMenu } from "@/app/layouts/components/user-menu";
import { adminNavigation, mainNavigation } from "@/app/layouts/navigation";
import { useAuth } from "@/app/providers/use-auth";
import { BrandMark } from "@/components/shared/brand-mark";
import { isAdmin } from "@/lib/permissions";

export function AppSidebar() {
  const { user } = useAuth();

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-sidebar-border bg-sidebar lg:flex lg:flex-col">
      <Link
        to="/feed"
        className="flex h-20 items-center px-5"
        aria-label="Lambkin — início"
      >
        <BrandMark />
      </Link>

      <nav
        className="flex-1 overflow-y-auto px-3 pb-3"
        aria-label="Navegação principal"
      >
        <div className="space-y-1">
          {mainNavigation.map((item) => (
            <SidebarNavLink key={item.to} item={item} />
          ))}
        </div>

        {isAdmin(user) && (
          <>
            <div className="my-5 border-t border-sidebar-border" />
            <p className="mb-2 px-3 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
              Administração
            </p>
            <div className="space-y-1">
              {adminNavigation.map((item) => (
                <SidebarNavLink key={item.to} item={item} />
              ))}
            </div>
          </>
        )}
      </nav>

      <div className="m-3 border-t border-sidebar-border pt-3">
        <UserMenu />
      </div>
    </aside>
  );
}
