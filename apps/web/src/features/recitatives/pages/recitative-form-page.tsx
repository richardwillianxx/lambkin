import { ArrowLeft, Save } from "lucide-react";
import { Link } from "react-router-dom";

import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function RecitativeFormPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <Button
        asChild
        variant="ghost"
        className="-ml-3 mb-4 gap-2 text-muted-foreground"
      >
        <Link to="/recitatives">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <h1 className="text-3xl font-semibold">Novo recitativo</h1>

      <p className="mt-2 text-sm text-muted-foreground">
        Cadastre o participante e a passagem do recitativo.
      </p>

      <div className="mt-8 space-y-5">
        <FormSection title="Participante">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Pessoa" htmlFor="person" required>
              <select
                id="person"
                className="h-10 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option>João Silva</option>
                <option>Marina Costa</option>
                <option>Pedro Souza</option>
              </select>
            </FormField>

            <FormField label="Gênero" htmlFor="gender">
              <select
                id="gender"
                className="h-10 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option>Masculino</option>
                <option>Feminino</option>
              </select>
            </FormField>

            <FormField label="Congregação" htmlFor="congregation" required>
              <select
                id="congregation"
                className="h-10 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option>Congregação do Planalto</option>
              </select>
            </FormField>

            <FormField
              label="Auxiliar responsável"
              htmlFor="assistant"
              required
            >
              <select
                id="assistant"
                className="h-10 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option>Carlos</option>
                <option>Ana</option>
              </select>
            </FormField>
          </div>
        </FormSection>

        <FormSection title="Recitativo">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Conjunto" htmlFor="group" required>
              <select
                id="group"
                className="h-10 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option>Primeiro</option>
                <option>Segundo</option>
                <option>Terceiro</option>
                <option>Quarto</option>
              </select>
            </FormField>

            <FormField label="Passagem" htmlFor="passage" required>
              <Input id="passage" placeholder="Ex.: João 3:16" />
            </FormField>

            <FormField label="Data" htmlFor="date" required>
              <Input id="date" type="date" />
            </FormField>

            <FormField label="Após" htmlFor="after">
              <Input id="after" placeholder="Opcional" />
            </FormField>

            <FormField
              label="Quantidade"
              htmlFor="quantity"
              hint="Campo opcional."
            >
              <Input id="quantity" type="number" min="1" />
            </FormField>
          </div>
        </FormSection>

        <div className="flex justify-end gap-3">
          <Button asChild variant="outline">
            <Link to="/recitatives">Cancelar</Link>
          </Button>

          <Button className="gap-2">
            <Save className="size-4" />
            Salvar recitativo
          </Button>
        </div>
      </div>
    </div>
  );
}
