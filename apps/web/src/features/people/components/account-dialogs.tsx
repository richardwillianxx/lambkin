import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  useCreateAccount,
  useResetAccountPassword,
} from "@/features/people/api";

const createSchema = z.object({
  username: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9._-]{3,80}$/,
      "3 a 80 caracteres: letras, números, ponto, hífen ou sublinhado.",
    ),
  password: z.string().min(6, "Use pelo menos 6 caracteres.").max(128),
  isSystemAdmin: z.boolean(),
});

type DialogProps = {
  personId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CreateAccountDialog({
  personId,
  open,
  onOpenChange,
  suggestedUsername,
}: DialogProps & { suggestedUsername: string }) {
  const create = useCreateAccount();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof createSchema>>({
    resolver: zodResolver(createSchema),
    values: { username: suggestedUsername, password: "", isSystemAdmin: false },
  });

  const onSubmit = handleSubmit((values) =>
    create.mutate(
      { personId, ...values },
      {
        onSuccess: () => {
          toast.success(
            "Conta criada. No primeiro acesso, a pessoa confirma o contato com um código.",
          );
          reset();
          onOpenChange(false);
        },
      },
    ),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Criar conta de acesso</DialogTitle>
          <DialogDescription>
            Defina usuário e senha inicial e combine com a pessoa. Ela poderá
            trocar a senha depois.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormField
            label="Usuário"
            htmlFor="new-username"
            required
            error={errors.username?.message}
          >
            <Input
              id="new-username"
              autoCapitalize="none"
              {...register("username")}
            />
          </FormField>
          <FormField
            label="Senha inicial"
            htmlFor="new-password"
            required
            error={errors.password?.message}
          >
            <PasswordInput
              id="new-password"
              autoComplete="new-password"
              {...register("password")}
            />
          </FormField>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              {...register("isSystemAdmin")}
            />
            Administrador do sistema
          </label>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending && (
                <LoaderCircle className="size-4 animate-spin" />
              )}
              Criar conta
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const resetSchema = z.object({
  newPassword: z.string().min(6, "Use pelo menos 6 caracteres.").max(128),
});

export function ResetPasswordDialog({
  personId,
  open,
  onOpenChange,
}: DialogProps) {
  const resetPassword = useResetAccountPassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  });

  const onSubmit = handleSubmit((values) =>
    resetPassword.mutate(
      { personId, newPassword: values.newPassword },
      {
        onSuccess: (response) => {
          toast.success(response.message);
          reset();
          onOpenChange(false);
        },
      },
    ),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Redefinir senha</DialogTitle>
          <DialogDescription>
            A pessoa será desconectada de todos os dispositivos e entrará com a
            nova senha.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormField
            label="Nova senha"
            htmlFor="reset-password"
            required
            error={errors.newPassword?.message}
          >
            <PasswordInput
              id="reset-password"
              autoComplete="new-password"
              {...register("newPassword")}
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={resetPassword.isPending}>
              {resetPassword.isPending && (
                <LoaderCircle className="size-4 animate-spin" />
              )}
              Redefinir
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
