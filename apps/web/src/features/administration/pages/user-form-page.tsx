import { mockUsers } from "@/mocks/admin";
import { NotFoundPage } from "@/app/pages/not-found-page";
import { toast } from "sonner";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NewUserPage() {
  return <UserFormPage editing={false} />;
}

export function EditUserPage() {
  return <UserFormPage editing />;
}

function UserFormPage({ editing }: { editing: boolean }) {
  const { userId } = useParams();
  const user = mockUsers.find((item) => String(item.id) === userId);
  if (editing && !user) return <NotFoundPage />;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <Button
        asChild
        variant="ghost"
        className="-ml-3 mb-4 gap-2 text-muted-foreground"
      >
        <Link to="/admin/users">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <h1 className="text-3xl font-semibold tracking-tight">
        {editing ? "Editar conta" : "Nova conta"}
      </h1>

      <p className="mt-2 text-sm text-muted-foreground">
        Configure o acesso de uma pessoa ao Lambkin.
      </p>

      <div className="mt-8 space-y-5">
        <FormSection title="Conta">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Pessoa" htmlFor="person" required>
              <select
                id="person"
                defaultValue={user?.name}
                className="h-10 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option>Richard Willian</option>
                <option>Gabriel Alves</option>
                <option>Marina Costa</option>
              </select>
            </FormField>

            <FormField label="Usuário" htmlFor="username" required>
              <Input
                id="username"
                defaultValue={editing ? user?.username : ""}
                placeholder="usuario"
              />
            </FormField>

            <FormField label="Função" htmlFor="role" required>
              <select
                id="role"
                defaultValue={user?.role === "Auxiliar" ? "ASSISTANT" : "LAMB"}
                className="h-10 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option value="LAMB">Membro</option>
                <option value="GUARDIAN">Responsável</option>
                <option value="ASSISTANT">Auxiliar</option>
                <option value="MINISTRY">Ministério</option>
              </select>
            </FormField>

            <FormField label="Status" htmlFor="status">
              <select
                id="status"
                className="h-10 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option value="A">Ativo</option>
                <option value="I">Inativo</option>
              </select>
            </FormField>
          </div>
        </FormSection>

        <div className="flex justify-end gap-3">
          <Button asChild variant="outline">
            <Link to="/admin/users">Cancelar</Link>
          </Button>

          <Button
            onClick={() => toast.success("Alterações salvas (simulação).")}
            className="gap-2"
          >
            <Save className="size-4" />
            Salvar
          </Button>
        </div>
      </div>
    </div>
  );
}
