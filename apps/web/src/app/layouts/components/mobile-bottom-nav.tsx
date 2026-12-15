import { BookOpen, CircleHelp, Home, Plus, UserRound } from "lucide-react";
import { Link, NavLink } from "react-router-dom";

import { cn } from "@/lib/utils";

const navigation = [
  {
    label: "Início",
    to: "/feed",
    icon: Home,
  },
  {
    label: "Quiz",
    to: "/quizzes",
    icon: CircleHelp,
  },
  {
    label: "Recitativos",
    to: "/recitatives",
    icon: BookOpen,
  },
  {
    label: "Perfil",
    to: "/profile",
    icon: UserRound,
  },
];

export function MobileBottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t bg-white/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-5 items-end">
        {navigation.slice(0, 2).map((item) => (
          <MobileNavItem key={item.to} {...item} />
        ))}

        <div className="flex justify-center">
          <Link
            to="/posts/new"
            aria-label="Nova publicação"
            className="-mt-6 flex size-12 items-center justify-center rounded-2xl bg-primary text-white shadow-[0_8px_24px_rgb(99_142_203_/_28%)] transition-transform active:scale-95"
          >
            <Plus className="size-5" />
          </Link>
        </div>

        {navigation.slice(2).map((item) => (
          <MobileNavItem key={item.to} {...item} />
        ))}
      </div>
    </nav>
  );
}

type MobileNavItemProps = (typeof navigation)[number];

function MobileNavItem({ label, to, icon: Icon }: MobileNavItemProps) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "flex min-h-12 flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground transition-colors",
          isActive && "text-primary",
        )
      }
    >
      <Icon className="size-[19px]" />
      <span>{label}</span>
    </NavLink>
  );
}
