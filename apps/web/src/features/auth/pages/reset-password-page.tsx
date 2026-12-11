import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, LockKeyhole } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AuthShell,
  DevelopmentCodeHint,
} from "@/features/auth/components/auth-shell";
import { useCooldown } from "@/hooks/use-cooldown";
import { api, getErrorMessage } from "@/lib/api/client";
import type { CodeResponse, VerificationChannel } from "@/lib/api/types";

const schema = z
  .object({
    code: z.string().regex(/^\d{6}$/, "O código tem 6 dígitos."),
    newPassword: z
      .string()
      .min(6, "Use pelo menos 6 caracteres.")
      .max(128, "Use no máximo 128 caracteres."),
    confirmPassword: z.string(),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "As senhas não conferem.",
  });

type ResetState = {
  username: string;
  channel: VerificationChannel;
  developmentCode?: string;
};

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const state = useLocation().state as ResetState | null;
  const [devCode, setDevCode] = useState(state?.developmentCode);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  // O código acabou de ser pedido na tela anterior: já começa contando.
  const cooldown = useCooldown();
  const startCooldown = cooldown.start;
  useEffect(() => {
    startCooldown();
  }, [startCooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  if (!state?.username) {
    return <Navigate to="/auth/forgot-password" replace />;
  }

  const onSubmit = handleSubmit(async ({ code, newPassword }) => {
    setError(null);
    try {
      await api("/auth/password/reset", {
        method: "POST",
        auth: false,
        body: { username: state.username, code, newPassword },
      });
      navigate("/auth/password-success", { replace: true });
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  });

  async function resend() {
    setResending(true);
    setError(null);
    try {
      const response = await api<CodeResponse>("/auth/password/forgot", {
        method: "POST",
        auth: false,
        body: { username: state!.username, channel: state!.channel },
      });
      setDevCode(response.developmentCode);
      cooldown.start();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthShell
      icon={LockKeyhole}
      title="Criar nova senha"
      backTo="/auth/forgot-password"
      backLabel="Voltar"
      description={
        <>
          Se a conta{" "}
          <strong className="text-foreground">{state.username}</strong> tiver{" "}
          {state.channel === "EMAIL" ? "e-mail" : "WhatsApp"} cadastrado,
          enviamos um código de 6 dígitos. Ele vale por 10 minutos.
        </>
      }
    >
      <DevelopmentCodeHint code={devCode} />

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <FormField
          label="Código"
          htmlFor="code"
          required
          error={errors.code?.message}
        >
          <Input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            className="h-12 text-center font-mono text-lg tracking-[0.5em]"
            {...register("code")}
          />
        </FormField>

        <FormField
          label="Nova senha"
          htmlFor="newPassword"
          required
          error={errors.newPassword?.message}
        >
          <PasswordInput
            id="newPassword"
            autoComplete="new-password"
            className="h-11"
            {...register("newPassword")}
          />
        </FormField>

        <FormField
          label="Confirmar nova senha"
          htmlFor="confirmPassword"
          required
          error={errors.confirmPassword?.message}
        >
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            className="h-11"
            {...register("confirmPassword")}
          />
        </FormField>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            "Salvar nova senha"
          )}
        </Button>

        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={resend}
          disabled={resending || cooldown.active}
        >
          {resending
            ? "Enviando..."
            : cooldown.active
              ? `Reenviar código em ${cooldown.remaining}s`
              : "Reenviar código"}
        </Button>
      </form>
    </AuthShell>
  );
}
