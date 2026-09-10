import { LogOut, Settings, ShieldCheck, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function UserMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-sidebar-accent"
        >
          <div className="flex size-9 items-center justify-center rounded-full bg-brand-300 font-semibold text-white">
            RW
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Richard Willian</p>

            <p className="truncate text-xs text-muted-foreground">
              Congregação do Planalto
            </p>
          </div>

          <UserRound className="size-4 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent side="top" align="start" className="w-60">
        <DropdownMenuLabel>Minha conta</DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link to="/profile">
            <UserRound className="size-4" />
            Perfil
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link to="/profile/edit">
            <Settings className="size-4" />
            Configurações
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link to="/admin">
            <ShieldCheck className="size-4" />
            Administração
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <ConfirmDialog
          title="Sair do Lambkin?"
          description="Sua sessão atual será encerrada."
          confirmLabel="Sair"
          destructive
          onConfirm={() => toast.success("Sessão encerrada.")}
          trigger={
            <DropdownMenuItem
              onSelect={(event) => event.preventDefault()}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="size-4" />
              Sair
            </DropdownMenuItem>
          }
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
