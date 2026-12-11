import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { CircleCheck, LoaderCircle, UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams } from "react-router-dom";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { NativeSelect } from "@/components/shared/native-select";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { api, ApiError, getErrorMessage } from "@/lib/api/client";
import type { PersonRole } from "@/lib/api/types";
import { formatDate, roleLabels } from "@/lib/format";

const schema = z
  .object({
    fullName: z.string().trim().min(3, "Informe o nome completo.").max(180),
    preferredName: z
      .string()
      .trim()
      .min(2, "Como prefere ser chamado?")
      .max(80),
    birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data."),
    gender: z.enum(["MALE", "FEMALE"]),
    email: z.string().trim().email("E-mail inválido.").max(254),
    whatsapp: z.string().trim().max(20),
    username: z
      .string()
      .trim()
      .regex(
        /^[a-zA-Z0-9._-]{3,80}$/,
        "De 3 a 80 caracteres: letras, números, ponto, hífen ou sublinhado.",
      ),
    password: z
      .string()
      .min(6, "Use pelo menos 6 caracteres.")
      .max(128, "Use no máximo 128 caracteres."),
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    path: ["confirm"],
    message: "As senhas não conferem.",
  });

type FormValues = z.infer<typeof schema>;

/** Página pública do link do convite (sem login). */
export function AcceptInvitePage() {
  const token = useParams().token ?? "";
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const invite = useQuery({
    queryKey: ["invite-preview", token],
    queryFn: () =>
      api<{ congregationName: string; role: PersonRole; expiresAt: string }>(
        `/invites/${encodeURIComponent(token)}`,
        { auth: false },
      ),
    retry: false,
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { gender: "FEMALE", whatsapp: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      const response = await api<{ message: string }>(
        `/invites/${encodeURIComponent(token)}/accept`,
        {
          method: "POST",
          auth: false,
          body: {
            fullName: values.fullName,
            preferredName: values.preferredName,
            birthDate: values.birthDate,
            gender: values.gender,
            email: values.email,
            whatsapp: values.whatsapp || null,
            username: values.username,
            password: values.password,
          },
        },
      );
      setDone(response.message);
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  });

  if (invite.isPending) {
    return (
      <AuthShell
        icon={UserPlus}
        title="Convite"
        description="Abrindo o convite..."
      >
        <LoaderCircle className="mx-auto size-6 animate-spin text-muted-foreground" />
      </AuthShell>
    );
  }

  if (invite.isError) {
    const gone =
      invite.error instanceof ApiError && invite.error.status === 410;
    return (
      <AuthShell
        icon={UserPlus}
        title={gone ? "Convite indisponível" : "Convite não encontrado"}
        description={
          gone
            ? "Este link expirou ou já foi usado. Peça um novo convite para a administração da sua congregação."
            : "Confira se o link está completo ou peça um novo para a administração."
        }
      >
        <Button asChild className="w-full">
          <Link to="/login">Ir para o login</Link>
        </Button>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell
        icon={CircleCheck}
        title="Cadastro enviado!"
        description={done}
      >
        <Button asChild className="w-full">
          <Link to="/login">Ir para o login</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      icon={UserPlus}
      title={`Bem-vindo à ${invite.data.congregationName}`}
      description={
        <>
          Você foi convidado como{" "}
          <strong>{roleLabels[invite.data.role]}</strong>. Preencha seus dados:
          a administração aprova e você já pode entrar. Convite válido até{" "}
          {formatDate(invite.data.expiresAt)}.
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormField
          label="Nome completo"
          htmlFor="fullName"
          required
          error={errors.fullName?.message}
        >
          <Input id="fullName" autoComplete="name" {...register("fullName")} />
        </FormField>
        <FormField
          label="Como prefere ser chamado"
          htmlFor="preferredName"
          required
          error={errors.preferredName?.message}
        >
          <Input id="preferredName" {...register("preferredName")} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Nascimento"
            htmlFor="birthDate"
            required
            error={errors.birthDate?.message}
          >
            <Input id="birthDate" type="date" {...register("birthDate")} />
          </FormField>
          <FormField label="Gênero" htmlFor="gender" required>
            <NativeSelect id="gender" {...register("gender")}>
              <option value="FEMALE">Feminino</option>
              <option value="MALE">Masculino</option>
            </NativeSelect>
          </FormField>
        </div>
        <FormField
          label="E-mail"
          htmlFor="email"
          required
          hint="Você recebe um código aqui no primeiro acesso."
          error={errors.email?.message}
        >
          <Input
            id="email"
            type="email"
            autoComplete="email"
            {...register("email")}
          />
        </FormField>
        <FormField
          label="WhatsApp"
          htmlFor="whatsapp"
          hint="Opcional. Com DDD."
          error={errors.whatsapp?.message}
        >
          <Input
            id="whatsapp"
            inputMode="tel"
            placeholder="(11) 98888-7777"
            {...register("whatsapp")}
          />
        </FormField>
        <FormField
          label="Usuário"
          htmlFor="username"
          required
          error={errors.username?.message}
        >
          <Input
            id="username"
            autoComplete="username"
            placeholder="ex.: maria.souza"
            {...register("username")}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Senha"
            htmlFor="password"
            required
            error={errors.password?.message}
          >
            <PasswordInput
              id="password"
              autoComplete="new-password"
              {...register("password")}
            />
          </FormField>
          <FormField
            label="Repita a senha"
            htmlFor="confirm"
            required
            error={errors.confirm?.message}
          >
            <PasswordInput
              id="confirm"
              autoComplete="new-password"
              {...register("confirm")}
            />
          </FormField>
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle className="size-4 animate-spin" />}
          Enviar cadastro
        </Button>
      </form>
    </AuthShell>
  );
}
