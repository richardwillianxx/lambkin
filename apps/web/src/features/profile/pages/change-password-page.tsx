import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useChangeMyPassword } from "@/features/profile/api";
import { ApiError } from "@/lib/api/client";

const schema = z
  .object({
    currentPassword: z.string().min(1, "Informe a senha atual."),
    newPassword: z.string().min(6, "Use pelo menos 6 caracteres.").max(128),
    confirmPassword: z.string(),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "As senhas não conferem.",
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ["newPassword"],
    message: "A nova senha precisa ser diferente da atual.",
  });

export function ChangePasswordPage() {
  const navigate = useNavigate();
  const change = useChangeMyPassword();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(({ currentPassword, newPassword }) =>
    change.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: (response) => {
          toast.success(response.message);
          navigate("/profile");
        },
        onError: (error) => {
          if (error instanceof ApiError && error.status === 400) {
            setError("currentPassword", { message: error.message });
          } else {
            toast.error(error.message);
          }
        },
      },
    ),
  );

  return (
    <PageContainer size="narrow">
      <PageHeader
        backTo="/profile"
        title="Alterar senha"
        description="Por segurança, as outras sessões abertas serão encerradas."
      />

      <Card className="border-border/80 shadow-[var(--shadow-card)]">
        <CardContent>
          <form onSubmit={onSubmit} noValidate className="space-y-5">
            <FormField
              label="Senha atual"
              htmlFor="currentPassword"
              required
              error={errors.currentPassword?.message}
            >
              <PasswordInput
                id="currentPassword"
                autoComplete="current-password"
                {...register("currentPassword")}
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
                {...register("confirmPassword")}
              />
            </FormField>
            <div className="flex justify-end gap-3 border-t pt-5">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/profile")}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={change.isPending}>
                {change.isPending && (
                  <LoaderCircle className="size-4 animate-spin" />
                )}
                Alterar senha
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
