import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "@/app/providers/use-auth";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

/** Confirmação de saída compartilhada entre menu do usuário e menu "Mais". */
export function useLogout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const logoutDialog = (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      title="Sair do Lambkin?"
      description="Sua sessão neste dispositivo será encerrada."
      confirmLabel="Sair"
      destructive
      onConfirm={async () => {
        await logout();
        navigate("/login", { replace: true });
      }}
    />
  );

  return { requestLogout: () => setOpen(true), logoutDialog };
}
