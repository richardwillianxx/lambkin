import { LoaderCircle, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AuthShell,
  DevelopmentCodeHint,
} from "@/features/auth/components/auth-shell";
import { ChannelPicker } from "@/features/auth/components/channel-picker";
import { useCooldown } from "@/hooks/use-cooldown";
import { api, getErrorMessage } from "@/lib/api/client";
import type { CodeResponse, VerificationChannel } from "@/lib/api/types";

/**
 * Verificação da conta no primeiro acesso. O login redireciona para cá
 * quando a API responde ACCOUNT_NOT_VERIFIED.
 */
export function VerificationCodePage() {
  const navigate = useNavigate();
  const state = useLocation().state as { username?: string } | null;
  const [channel, setChannel] = useState<VerificationChannel>("EMAIL");
  const [sent, setSent] = useState(false);
  const [devCode, setDevCode] = useState<string>();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cooldown = useCooldown();

  if (!state?.username) {
    return <Navigate to="/login" replace />;
  }

  const username = state.username;

  async function sendCode() {
    setBusy(true);
    setError(null);
    try {
      const response = await api<CodeResponse>("/auth/verification/resend", {
        method: "POST",
        auth: false,
        body: { username, channel },
      });
      setDevCode(response.developmentCode);
      setSent(true);
      cooldown.start();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("O código tem 6 dígitos.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api("/auth/verification/confirm", {
        method: "POST",
        auth: false,
        body: { username, channel, code },
      });
      toast.success("Conta verificada! Agora é só entrar.");
      navigate("/login", { replace: true });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      icon={ShieldCheck}
      title="Confirme sua conta"
      description={
        <>
          É o primeiro acesso de{" "}
          <strong className="text-foreground">{username}</strong>. Escolha onde
          receber o código de confirmação. Se não receber, peça para a
          administração confirmar sua conta.
        </>
      }
    >
      <div className="space-y-5">
        <FormField label="Receber código por">
          <ChannelPicker
            value={channel}
            onChange={(value) => {
              setChannel(value);
              setSent(false);
            }}
          />
        </FormField>

        {!sent ? (
          <Button className="h-11 w-full" onClick={sendCode} disabled={busy}>
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              "Enviar código"
            )}
          </Button>
        ) : (
          <form onSubmit={confirm} noValidate className="space-y-5">
            <DevelopmentCodeHint code={devCode} />
            <FormField label="Código" htmlFor="code" required>
              <Input
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, ""))
                }
                placeholder="000000"
                className="h-12 text-center font-mono text-lg tracking-[0.5em]"
              />
            </FormField>
            <Button type="submit" className="h-11 w-full" disabled={busy}>
              {busy ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                "Confirmar conta"
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={sendCode}
              disabled={busy || cooldown.active}
            >
              {cooldown.active
                ? `Reenviar código em ${cooldown.remaining}s`
                : "Reenviar código"}
            </Button>
          </form>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </AuthShell>
  );
}
