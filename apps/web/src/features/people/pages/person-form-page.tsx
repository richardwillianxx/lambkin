import { ArrowLeft, Save, ShieldCheck, UserRoundPlus } from "lucide-react";
import { Link } from "react-router-dom";

import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NewPersonPage() {
  return <PersonFormPage mode="create" />;
}

export function EditPersonPage() {
  return <PersonFormPage mode="edit" />;
}

type PersonFormPageProps = {
  mode: "create" | "edit";
};

function PersonFormPage({ mode }: PersonFormPageProps) {
  const editing = mode === "edit";

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <Button
        asChild
        variant="ghost"
        className="-ml-3 mb-4 gap-2 text-muted-foreground"
      >
        <Link to="/admin/people">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <header className="mb-8">
        <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <UserRoundPlus className="size-5" />
        </div>

        <h1 className="text-3xl font-semibold tracking-tight">
          {editing ? "Editar pessoa" : "Nova pessoa"}
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Cadastre os dados pessoais e defina o acesso à plataforma.
        </p>
      </header>

      <form className="space-y-5">
        <FormSection
          title="Dados pessoais"
          description="Informações básicas da pessoa."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Nome completo" htmlFor="full-name" required>
              <Input
                id="full-name"
                defaultValue={editing ? "Richard Willian" : ""}
                placeholder="Nome completo"
              />
            </FormField>

            <FormField
              label="Nome preferido"
              htmlFor="preferred-name"
              required
              hint="Nome utilizado dentro da plataforma."
            >
              <Input
                id="preferred-name"
                defaultValue={editing ? "Richard" : ""}
                placeholder="Como deseja ser chamado"
              />
            </FormField>

            <FormField label="Data de nascimento" htmlFor="birth-date" required>
              <Input
                id="birth-date"
                type="date"
                defaultValue={editing ? "2000-01-01" : ""}
              />
            </FormField>

            <FormField label="Congregação" htmlFor="congregation" required>
              <select
                id="congregation"
                className="flex h-10 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
              >
                <option>Congregação do Planalto</option>
              </select>
            </FormField>
          </div>
        </FormSection>

        <FormSection
          title="Contato"
          description="Os contatos também poderão ser utilizados para verificação da conta."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="E-mail" htmlFor="email">
              <Input
                id="email"
                type="email"
                defaultValue={editing ? "richard@exemplo.com" : ""}
                placeholder="nome@exemplo.com"
              />
            </FormField>

            <FormField label="WhatsApp" htmlFor="whatsapp">
              <Input
                id="whatsapp"
                defaultValue={editing ? "(11) 99999-9999" : ""}
                placeholder="(00) 00000-0000"
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection
          title="Conta de acesso"
          description="Opcional. A pessoa pode existir no sistema sem possuir uma conta."
        >
          <label className="mb-5 flex cursor-pointer items-start gap-3 rounded-xl border bg-background p-4">
            <input
              type="checkbox"
              defaultChecked={editing}
              className="mt-1 size-4"
            />

            <div>
              <p className="text-sm font-medium">
                Criar conta para esta pessoa
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Permite que ela acesse o Lambkin.
              </p>
            </div>
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Nome de usuário" htmlFor="username">
              <Input
                id="username"
                defaultValue={editing ? "richard" : ""}
                placeholder="usuario"
              />
            </FormField>

            <FormField label="Função" htmlFor="role">
              <select
                id="role"
                className="flex h-10 w-full rounded-md border border-input bg-white px-3 text-sm"
              >
                <option value="LAMB">Membro</option>
                <option value="ASSISTANT">Auxiliar</option>
                <option value="MINISTRY">Ministério</option>
                <option value="GUARDIAN">Responsável</option>
              </select>
            </FormField>
          </div>
        </FormSection>

        <FormSection
          title="Responsáveis"
          description="Utilizado principalmente para menores que necessitam de um responsável vinculado."
        >
          <div className="rounded-2xl border border-dashed border-brand-200 bg-primary-soft/30 p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <ShieldCheck className="size-5" />
              </div>

              <div className="flex-1">
                <p className="text-sm font-semibold">
                  Nenhum responsável selecionado
                </p>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Quando necessário, será possível vincular uma pessoa
                  responsável à conta.
                </p>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4 bg-white"
                >
                  Adicionar responsável
                </Button>
              </div>
            </div>
          </div>
        </FormSection>

        <div className="flex justify-end gap-3 pt-2">
          <Button asChild type="button" variant="outline">
            <Link to="/admin/people">Cancelar</Link>
          </Button>

          <Button type="button" className="gap-2">
            <Save className="size-4" />
            {editing ? "Salvar alterações" : "Cadastrar pessoa"}
          </Button>
        </div>
      </form>
    </div>
  );
}
