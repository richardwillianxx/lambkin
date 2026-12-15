import { useState } from "react";
import { GuardianDialog } from "@/features/people/components/guardian-dialog";
import { mockPeople } from "@/mocks/admin";
import { NotFoundPage } from "@/app/pages/not-found-page";
import { toast } from "sonner";
import { ArrowLeft, Edit3, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { mockPersonDetail } from "@/mocks/visual-flows";

export function PersonDetailsPage() {
  const { personId } = useParams();
  const preview = mockPeople.find((item) => String(item.id) === personId);
  const [guardians, setGuardians] = useState(mockPersonDetail.guardians);
  if (!preview) return <NotFoundPage />;
  const person = {
    ...mockPersonDetail,
    ...preview,
    preferredName: preview.name.split(" ")[0],
    account: {
      ...mockPersonDetail.account,
      username: preview.name.split(" ")[0].toLowerCase(),
      role: preview.role,
      status: preview.status,
    },
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <Button
        asChild
        variant="ghost"
        className="-ml-3 mb-5 gap-2 text-muted-foreground"
      >
        <Link to="/admin/people">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            <AvatarFallback className="bg-primary-soft text-xl font-semibold text-primary">
              {person.initials}
            </AvatarFallback>
          </Avatar>

          <div>
            <h1 className="text-2xl font-semibold">{person.name}</h1>

            <p className="text-sm text-muted-foreground">
              {person.congregation}
            </p>

            <Badge className="mt-2 bg-primary-soft text-primary">
              {person.status}
            </Badge>
          </div>
        </div>

        <Button asChild variant="outline" className="gap-2">
          <Link to={`/admin/people/${personId}/edit`}>
            <Edit3 className="size-4" />
            Editar pessoa
          </Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dados pessoais</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <Info label="Nome preferido" value={person.preferredName} />
            <Info label="Nascimento" value={person.birthDate} />
            <Info label="E-mail" value={person.email} />
            <Info label="WhatsApp" value={person.whatsapp} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Conta</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <Info label="Usuário" value={`@${person.account.username}`} />
            <Info label="Função" value={person.account.role} />
            <Info label="Status" value={person.account.status} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Responsáveis</CardTitle>

            <GuardianDialog
              onSelect={(name) => {
                if (!guardians.some((item) => item.name === name))
                  setGuardians([
                    ...guardians,
                    {
                      id: Math.max(0, ...guardians.map((item) => item.id)) + 1,
                      name,
                      relationship: "Responsável",
                    },
                  ]);
              }}
            />
          </CardHeader>

          <CardContent>
            {guardians.map((guardian) => (
              <div
                key={guardian.id}
                className="flex items-center gap-3 rounded-xl border p-3"
              >
                <div className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <UserRound className="size-4" />
                </div>

                <div className="flex-1">
                  <p className="text-sm font-semibold">{guardian.name}</p>

                  <p className="text-xs text-muted-foreground">
                    {guardian.relationship}
                  </p>
                </div>

                <ConfirmDialog
                  title="Remover responsável?"
                  onConfirm={() => {
                    setGuardians(
                      guardians.filter((item) => item.id !== guardian.id),
                    );
                    toast.success("Remoção do responsável simulada.");
                  }}
                  description="O vínculo desta pessoa responsável será removido."
                  confirmLabel="Remover"
                  destructive
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover ${guardian.name}`}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  }
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Uso de imagem</CardTitle>
          </CardHeader>

          <CardContent>
            <div className="flex items-center gap-3 rounded-xl bg-[#e8f3ee] p-4">
              <ShieldCheck className="size-5 text-[#4f7865]" />

              <div>
                <p className="text-sm font-semibold">
                  {person.imageAuthorization}
                </p>

                <p className="text-xs text-muted-foreground">
                  Existe uma autorização válida.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}
