import { ArrowLeft, Save, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { Button } from "@/components/ui/button";

export function ImageAuthorizationFormPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <Button
        asChild
        variant="ghost"
        className="-ml-3 mb-4 gap-2 text-muted-foreground"
      >
        <Link to="/admin/image-authorizations">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <div className="mb-8">
        <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <ShieldCheck className="size-5" />
        </div>

        <h1 className="text-3xl font-semibold">Autorização de imagem</h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Registre ou altere a autorização de uso de imagem.
        </p>
      </div>

      <div className="space-y-5">
        <FormSection title="Autorização">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Pessoa" htmlFor="person" required>
              <select
                id="person"
                className="h-10 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option>Marina Costa</option>
                <option>Pedro Souza</option>
                <option>Lucas Martins</option>
              </select>
            </FormField>

            <FormField label="Situação" htmlFor="authorization" required>
              <select
                id="authorization"
                className="h-10 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option value="authorized">Autorizado</option>
                <option value="denied">Não autorizado</option>
              </select>
            </FormField>

            <FormField
              label="Responsável pela autorização"
              htmlFor="responsible"
            >
              <select
                id="responsible"
                className="h-10 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option>Próprio usuário</option>
                <option>Responsável vinculado</option>
              </select>
            </FormField>

            <FormField label="Data" htmlFor="date">
              <input
                id="date"
                type="date"
                className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm"
              />
            </FormField>
          </div>

          <div className="mt-5">
            <FormField label="Observação" htmlFor="notes">
              <textarea
                id="notes"
                rows={4}
                placeholder="Observação opcional..."
                className="w-full resize-none rounded-xl border border-input bg-white p-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
              />
            </FormField>
          </div>
        </FormSection>

        <div className="flex justify-end gap-3">
          <Button asChild variant="outline">
            <Link to="/admin/image-authorizations">Cancelar</Link>
          </Button>

          <Button className="gap-2">
            <Save className="size-4" />
            Salvar autorização
          </Button>
        </div>
      </div>
    </div>
  );
}
