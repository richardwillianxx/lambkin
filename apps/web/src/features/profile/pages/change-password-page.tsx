import { toast } from "sonner";
import { ArrowLeft, KeyRound } from "lucide-react";
import { Link } from "react-router-dom";

import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";

export function ChangePasswordPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <Button
        asChild
        variant="ghost"
        className="-ml-3 mb-4 gap-2 text-muted-foreground"
      >
        <Link to="/profile">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <h1 className="text-3xl font-semibold">Alterar senha</h1>

      <div className="mt-8">
        <FormSection title="Segurança">
          <div className="space-y-5">
            <FormField label="Senha atual">
              <PasswordInput />
            </FormField>

            <FormField
              label="Nova senha"
              hint="Utilize pelo menos 6 caracteres."
            >
              <PasswordInput />
            </FormField>

            <FormField label="Confirmar nova senha">
              <PasswordInput />
            </FormField>

            <Button
              onClick={() => toast.success("Alterações salvas (simulação).")}
              className="gap-2"
            >
              <KeyRound className="size-4" />
              Alterar senha
            </Button>
          </div>
        </FormSection>
      </div>
    </div>
  );
}
