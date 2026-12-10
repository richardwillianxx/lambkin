import {
  ChevronsUpDown,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";

import { useLogout } from "@/app/layouts/use-logout";
import { useAppearance } from "@/app/providers/use-appearance";
import { useCurrentUser } from "@/app/providers/use-auth";
import { UserAvatar } from "@/components/shared/user-avatar";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isThemeMode } from "@/lib/appearance/appearance";
import { isAdmin } from "@/lib/permissions";

export function UserMenu({ compact = false }: { compact?: boolean }) {
  const user = useCurrentUser();
  const { requestLogout, logoutDialog } = useLogout();
  const {
    themeMode,
    setThemeMode,
    experienceMode,
    setExperienceMode,
    isChildModeLocked,
  } = useAppearance();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Menu do usuário"
            className={
              compact
                ? "rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                : "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-sidebar-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            }
          >
            <UserAvatar
              name={user.fullName}
              seed={user.id}
              size={compact ? "default" : "default"}
            />

            {!compact && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {user.preferredName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.congregation.name}
                  </p>
                </div>
                <ChevronsUpDown className="size-4 text-muted-foreground" />
              </>
            )}
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          side={compact ? "bottom" : "top"}
          align={compact ? "end" : "start"}
          className="w-64"
        >
          <DropdownMenuLabel className="font-normal">
            <p className="truncate text-sm font-semibold">{user.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">
              @{user.username}
            </p>
          </DropdownMenuLabel>

          <DropdownMenuSeparator />

          <DropdownMenuItem asChild>
            <Link to="/profile">
              <UserRound className="size-4" />
              Meu perfil
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem asChild>
            <Link to="/profile/password">
              <KeyRound className="size-4" />
              Alterar senha
            </Link>
          </DropdownMenuItem>

          {isAdmin(user) && (
            <DropdownMenuItem asChild>
              <Link to="/admin">
                <ShieldCheck className="size-4" />
                Administração
              </Link>
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuLabel>Aparência</DropdownMenuLabel>

          <DropdownMenuRadioGroup
            value={themeMode}
            onValueChange={(value) => {
              if (isThemeMode(value)) setThemeMode(value);
            }}
          >
            <DropdownMenuRadioItem
              value="SYSTEM"
              onSelect={(e) => e.preventDefault()}
            >
              <Monitor className="size-4" />
              Automático
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem
              value="LIGHT"
              onSelect={(e) => e.preventDefault()}
            >
              <Sun className="size-4" />
              Claro
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem
              value="DARK"
              onSelect={(e) => e.preventDefault()}
            >
              <Moon className="size-4" />
              Escuro
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>

          <DropdownMenuCheckboxItem
            checked={experienceMode === "CHILD"}
            disabled={isChildModeLocked}
            onCheckedChange={(checked) =>
              setExperienceMode(checked ? "CHILD" : "STANDARD")
            }
            onSelect={(event) => event.preventDefault()}
          >
            <Sparkles className="size-4" />
            Modo Jovem
            {isChildModeLocked && (
              <span className="ml-auto text-[11px] text-muted-foreground">
                sempre ativo
              </span>
            )}
          </DropdownMenuCheckboxItem>

          {import.meta.env.DEV && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/dev/frontend-map">Mapa do frontend (dev)</Link>
              </DropdownMenuItem>
            </>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onSelect={requestLogout}
            className="text-destructive focus:text-destructive"
          >
            <LogOut className="size-4" />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {logoutDialog}
    </>
  );
}
