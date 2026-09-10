import { ArrowLeft, ArrowRight, KeyRound } from "lucide-react";
import { Link } from "react-router-dom";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <div className="w-full max-w-md">
        <Button
          asChild
          variant="ghost"
          className="-ml-3 mb-8 gap-2 text-muted-foreground"
        >
          <Link to="/login">
            <ArrowLeft className="size-4" />
            Voltar ao login
          </Link>
        </Button>

        <div className="mb-8 flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <KeyRound className="size-5" />
        </div>

        <h1 className="text-3xl font-semibold tracking-tight">
          Recuperar senha
        </h1>

        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Informe seu e-mail ou WhatsApp cadastrado para receber um código de
          verificação.
        </p>

        <div className="mt-8">
          <FormField label="E-mail ou WhatsApp" required>
            <Input
              placeholder="Digite seu e-mail ou WhatsApp"
              className="h-11"
            />
          </FormField>

          <Button asChild className="mt-6 h-11 w-full gap-2">
            <Link to="/auth/verify-code">
              Enviar código
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
