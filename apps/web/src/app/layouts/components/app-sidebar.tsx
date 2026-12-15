import {
  BookOpen,
  CircleHelp,
  Home,
  Image,
  ShieldCheck,
  LayoutDashboard,
  Trophy,
  Users,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { UserMenu } from "@/app/layouts/components/user-menu";
import { cn } from "@/lib/utils";

const mainNavigation = [
  {
    label: "Início",
    to: "/feed",
    icon: Home,
  },
  {
    label: "Publicações",
    to: "/posts",
    icon: Image,
  },
  {
    label: "Quiz",
    to: "/quizzes",
    icon: CircleHelp,
  },
  {
    label: "Ranking",
    to: "/ranking",
    icon: Trophy,
  },
  {
    label: "Recitativos",
    to: "/recitatives",
    icon: BookOpen,
  },
];

const adminNavigation = [
  {
    label: "Administração",
    to: "/admin",
    icon: LayoutDashboard,
  },
  {
    label: "Pessoas",
    to: "/admin/people",
    icon: Users,
  },
  {
    label: "Autorizações",
    to: "/admin/image-authorizations",
    icon: ShieldCheck,
  },
];

export function AppSidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-sidebar-border bg-sidebar lg:flex lg:flex-col">
      <div className="flex h-20 items-center px-6">
        <div className="flex items-center gap-3">
          <div className="relative flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <span className="font-semibold">L</span>

            <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-brand-200" />
          </div>

          <span className="text-lg font-semibold tracking-tight">Lambkin</span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-3">
        <div className="space-y-1">
          {mainNavigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/admin"}
                className={({ isActive }) =>
                  cn(
                    "flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-sidebar-foreground transition-all duration-200",
                    "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    isActive &&
                      "bg-sidebar-accent text-primary shadow-[inset_3px_0_0_var(--primary)]",
                  )
                }
              >
                <Icon className="size-[18px]" />
                {item.label}
              </NavLink>
            );
          })}
        </div>

        <div className="my-5 border-t border-sidebar-border" />

        <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Administração
        </p>

        <div className="space-y-1">
          {adminNavigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/admin"}
                className={({ isActive }) =>
                  cn(
                    "flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-sidebar-foreground transition-all duration-200",
                    "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    isActive && "bg-sidebar-accent text-primary",
                  )
                }
              >
                <Icon className="size-[18px]" />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      </nav>
      <div className="m-3 border-t border-sidebar-border pt-3">
        <UserMenu />
      </div>
    </aside>
  );
}
