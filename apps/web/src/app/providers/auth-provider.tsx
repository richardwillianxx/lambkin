import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import {
  api,
  onSessionChange,
  refreshSession,
  setAccessToken,
} from "@/lib/api/client";
import type { AuthUser, SessionResponse } from "@/lib/api/types";

import {
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
} from "./auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const statusRef = useRef(status);
  // Durante o logout a API pode responder 401 (token já vencido);
  // não é "sessão expirada", então não mostra o aviso.
  const loggingOutRef = useRef(false);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // Restaura a sessão a partir do cookie de refresh ao abrir o app.
  useEffect(() => {
    let cancelled = false;
    refreshSession().then((session) => {
      if (cancelled) return;
      setUser(session?.user ?? null);
      setStatus(session ? "authenticated" : "anonymous");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Renovações e perdas de sessão disparadas pelo cliente HTTP.
  useEffect(
    () =>
      onSessionChange((nextUser) => {
        if (nextUser) {
          setUser(nextUser);
          setStatus("authenticated");
          return;
        }
        if (statusRef.current === "authenticated" && !loggingOutRef.current) {
          toast.info("Sua sessão expirou. Entre novamente.");
        }
        setUser(null);
        setStatus("anonymous");
        queryClient.clear();
      }),
    [queryClient],
  );

  const login = useCallback(
    async (username: string, password: string) => {
      const session = await api<SessionResponse>("/auth/login", {
        method: "POST",
        body: { username: username.trim(), password },
        auth: false,
      });
      setAccessToken(session.accessToken);
      queryClient.clear();
      setUser(session.user);
      setStatus("authenticated");
      return session.user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    loggingOutRef.current = true;
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // Mesmo se a API falhar, a sessão local é encerrada.
    } finally {
      loggingOutRef.current = false;
    }
    setAccessToken(null);
    setUser(null);
    setStatus("anonymous");
    queryClient.clear();
  }, [queryClient]);

  const reloadUser = useCallback(async () => {
    const me = await api<AuthUser>("/auth/me");
    setUser(me);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, logout, reloadUser }),
    [status, user, login, logout, reloadUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
