import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import { FormField } from "@/components/shared/form-field";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";

export function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <div className="w-full max-w-md">
        <p className="text-sm font-medium text-primary">Segurança</p>

        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Crie uma nova senha
        </h1>

        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Sua nova senha deve possuir pelo menos 6 caracteres.
        </p>

        <div className="mt-8 space-y-5">
          <FormField label="Nova senha">
            <PasswordInput />
          </FormField>

          <FormField label="Confirmar senha">
            <PasswordInput />
          </FormField>

          <Button asChild className="h-11 w-full gap-2">
            <Link to="/auth/password-success">
              Alterar senha
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
