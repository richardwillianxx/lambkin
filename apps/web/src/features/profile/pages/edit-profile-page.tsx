import { toast } from "sonner";
import { ArrowLeft, Save } from "lucide-react";
import { Link } from "react-router-dom";

import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function EditProfilePage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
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

      <h1 className="text-3xl font-semibold">Editar perfil</h1>

      <div className="mt-8 space-y-5">
        <FormSection title="Seus dados">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Nome preferido">
              <Input defaultValue="Richard" />
            </FormField>

            <FormField label="E-mail">
              <Input type="email" defaultValue="richard@exemplo.com" />
            </FormField>

            <FormField label="WhatsApp">
              <Input defaultValue="(11) 99999-9999" />
            </FormField>
          </div>
        </FormSection>

        <div className="flex justify-end">
          <Button
            onClick={() => toast.success("Alterações salvas (simulação).")}
            className="gap-2"
          >
            <Save className="size-4" />
            Salvar alterações
          </Button>
        </div>
      </div>
    </div>
  );
}
