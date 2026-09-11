import { mockImageAuthorizations } from "@/mocks/admin";
import { NotFoundPage } from "@/app/pages/not-found-page";
import { ArrowLeft, Edit3, ShieldCheck } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function ImageAuthorizationDetailsPage() {
  const { authorizationId } = useParams();
  const authorization = mockImageAuthorizations.find(
    (item) => String(item.id) === authorizationId,
  );
  if (!authorization) return <NotFoundPage />;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-6 lg:py-10">
      <Button asChild variant="ghost" className="-ml-3 mb-5 gap-2">
        <Link to="/admin/image-authorizations">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-primary">
            Autorização de imagem
          </p>

          <h1 className="mt-1 text-3xl font-semibold">{authorization.name}</h1>

          <p className="mt-1 text-sm text-muted-foreground">
            {authorization.age} anos · {authorization.congregation}
          </p>
        </div>

        <Button asChild variant="outline" className="gap-2">
          <Link to={`/admin/image-authorizations/${authorizationId}/edit`}>
            <Edit3 className="size-4" />
            Alterar
          </Link>
        </Button>
      </div>

      <Card className="mt-8">
        <CardContent className="p-6">
          <div className="flex items-start gap-4 rounded-2xl bg-[#e8f3ee] p-5">
            <ShieldCheck className="size-6 text-[#4f7865]" />

            <div>
              <p className="font-semibold">
                {authorization.authorized
                  ? "Uso de imagem autorizado"
                  : "Uso de imagem não autorizado"}
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                {authorization.date
                  ? `Autorização registrada em ${authorization.date}.`
                  : "Nenhuma autorização ativa."}
              </p>

              <p className="mt-4 text-sm">
                Responsável pela autorização:
                <strong className="ml-1">
                  {authorization.authorizedBy ?? "Não informado"}
                </strong>
              </p>
            </div>
          </div>

          <div className="mt-6 border-t pt-5">
            <p className="text-sm font-semibold">Histórico</p>

            <div className="mt-4 border-l-2 border-primary-soft pl-4">
              <p className="text-sm font-medium">
                {authorization.authorized
                  ? "Autorização concedida"
                  : "Sem autorização"}
              </p>

              <p className="text-xs text-muted-foreground">
                {authorization.date ?? "Sem registro"} ·{" "}
                {authorization.authorizedBy ?? "Não informado"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
