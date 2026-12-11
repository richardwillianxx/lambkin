import {
  LogOut,
  Menu,
  Monitor,
  Moon,
  Sparkles,
  Sun,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import {
  adminNavigation,
  mainNavigation,
  mobilePrimaryNavigation,
  type NavItem,
} from "@/app/layouts/navigation";
import { useLogout } from "@/app/layouts/use-logout";
import { useAppearance } from "@/app/providers/use-appearance";
import { useAuth } from "@/app/providers/use-auth";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { ThemeMode } from "@/lib/appearance/appearance";
import { isAdmin } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: "SYSTEM", label: "Automático", icon: Monitor },
  { value: "LIGHT", label: "Claro", icon: Sun },
  { value: "DARK", label: "Escuro", icon: Moon },
];

export function MobileBottomNav() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();
  const { requestLogout, logoutDialog } = useLogout();
  const {
    themeMode,
    setThemeMode,
    experienceMode,
    setExperienceMode,
    isChildModeLocked,
  } = useAppearance();

  const moreItems: NavItem[] = [
    // Notificações ficam no sininho do cabeçalho.
    ...mainNavigation
      .slice(mobilePrimaryNavigation.length)
      .filter((item) => item.badge !== "notifications"),
    { label: "Meu perfil", to: "/profile", icon: UserRound },
  ];

  const moreActive =
    moreItems.some((item) => location.pathname.startsWith(item.to)) ||
    location.pathname.startsWith("/admin");

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t bg-surface/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
        aria-label="Navegação principal"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {mobilePrimaryNavigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium text-muted-foreground transition-colors",
                  isActive && "text-primary",
                )
              }
            >
              <item.icon className="size-(--icon-size)" />
              <span>{item.label}</span>
            </NavLink>
          ))}

          <button
            type="button"
            onClick={() => setOpen(true)}
            className={cn(
              "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium text-muted-foreground transition-colors",
              moreActive && "text-primary",
            )}
            aria-haspopup="dialog"
          >
            <Menu className="size-(--icon-size)" />
            <span>Mais</span>
          </button>
        </div>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85vh] overflow-y-auto rounded-t-3xl pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <SheetHeader>
            <SheetTitle>Mais opções</SheetTitle>
          </SheetHeader>

          <div className="space-y-6 px-4">
            <SheetSection items={moreItems} onNavigate={() => setOpen(false)} />

            {isAdmin(user) && (
              <div>
                <p className="mb-2 px-1 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                  Administração
                </p>
                <SheetSection
                  items={adminNavigation}
                  onNavigate={() => setOpen(false)}
                />
              </div>
            )}

            <div>
              <p className="mb-2 px-1 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                Aparência
              </p>
              <div className="grid grid-cols-3 gap-2">
                {themeOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setThemeMode(option.value)}
                    aria-pressed={themeMode === option.value}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-colors",
                      themeMode === option.value
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border hover:bg-muted",
                    )}
                  >
                    <option.icon className="size-5" />
                    {option.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={isChildModeLocked}
                onClick={() =>
                  setExperienceMode(
                    experienceMode === "CHILD" ? "STANDARD" : "CHILD",
                  )
                }
                aria-pressed={experienceMode === "CHILD"}
                className="mt-2 flex w-full items-center justify-between rounded-xl border border-border p-3 text-sm font-medium disabled:opacity-60"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="size-4 text-primary" />
                  Modo Jovem
                </span>
                <span
                  className={cn(
                    "text-xs",
                    experienceMode === "CHILD"
                      ? "text-primary"
                      : "text-muted-foreground",
                  )}
                >
                  {isChildModeLocked
                    ? "Sempre ativo"
                    : experienceMode === "CHILD"
                      ? "Ativado"
                      : "Desativado"}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                requestLogout();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-destructive hover:bg-destructive/10"
            >
              <LogOut className="size-4" />
              Sair
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {logoutDialog}
    </>
  );
}

function SheetSection({
  items,
  onNavigate,
}: {
  items: NavItem[];
  onNavigate: () => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 text-sm font-medium transition-colors hover:bg-muted"
        >
          <item.icon className="size-(--icon-size) text-primary" />
          {item.label}
        </Link>
      ))}
    </div>
  );
}
