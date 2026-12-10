import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, KeyRound, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { ChannelPicker } from "@/features/auth/components/channel-picker";
import { api, getErrorMessage } from "@/lib/api/client";
import type { CodeResponse, VerificationChannel } from "@/lib/api/types";

const schema = z.object({
  username: z.string().trim().min(1, "Informe seu usuário."),
});

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [channel, setChannel] = useState<VerificationChannel>("EMAIL");
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async ({ username }) => {
    setError(null);
    try {
      const response = await api<CodeResponse>("/auth/password/forgot", {
        method: "POST",
        auth: false,
        body: { username, channel },
      });
      navigate("/auth/reset-password", {
        state: { username, channel, developmentCode: response.developmentCode },
      });
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  });

  return (
    <AuthShell
      icon={KeyRound}
      title="Recuperar senha"
      description="Informe seu usuário e escolha onde receber o código. Ele vai para o contato cadastrado na sua conta."
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <FormField
          label="Usuário"
          htmlFor="username"
          required
          error={errors.username?.message}
        >
          <Input
            id="username"
            autoComplete="username"
            autoCapitalize="none"
            placeholder="Digite seu usuário"
            className="h-11"
            {...register("username")}
          />
        </FormField>

        <FormField label="Receber código por">
          <ChannelPicker value={channel} onChange={setChannel} />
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
            <>
              Enviar código <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>
    </AuthShell>
  );
}
