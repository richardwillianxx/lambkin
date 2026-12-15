import { Navigate, Outlet, useLocation } from "react-router-dom";

import { ForbiddenPage } from "@/app/pages/forbidden-page";
import { LoadingPage } from "@/app/pages/loading-page";
import { useAuth } from "@/app/providers/use-auth";
import { ONBOARDING_STORAGE_KEY } from "@/features/onboarding/onboarding";
import { isAdmin } from "@/lib/permissions";

/** Exige sessão. Sem sessão, vai para o login e volta depois. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <LoadingPage />;

  if (status === "anonymous") {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <Outlet />;
}

/** Só aceita caminhos internos ("/algo"), nunca "//site" ou URL completa. */
function safeInternalPath(path: string | undefined) {
  return path && path.startsWith("/") && !path.startsWith("//")
    ? path
    : "/feed";
}

function hasSeenOnboarding() {
  try {
    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === "done";
  } catch {
    return true;
  }
}

/**
 * Telas de login e recuperação. Quem já está logado (inclusive logo após
 * entrar) segue para as boas-vindas na primeira vez, ou para onde ia.
 */
export function RequireGuest() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <LoadingPage />;

  if (status === "authenticated") {
    const from = safeInternalPath(
      (location.state as { from?: string } | null)?.from,
    );
    return <Navigate to={hasSeenOnboarding() ? from : "/onboarding"} replace />;
  }

  return <Outlet />;
}

/** Área administrativa: só System Admin. */
export function RequireAdmin() {
  const { user } = useAuth();

  if (!isAdmin(user)) return <ForbiddenPage />;

  return <Outlet />;
}
