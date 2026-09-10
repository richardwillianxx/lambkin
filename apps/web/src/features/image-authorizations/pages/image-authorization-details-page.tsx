import { ArrowLeft, Edit3, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function ImageAuthorizationDetailsPage() {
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

          <h1 className="mt-1 text-3xl font-semibold">Marina Costa</h1>

          <p className="mt-1 text-sm text-muted-foreground">
            15 anos · Congregação do Planalto
          </p>
        </div>

        <Button asChild variant="outline" className="gap-2">
          <Link to="/admin/image-authorizations/new">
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
              <p className="font-semibold">Uso de imagem autorizado</p>

              <p className="mt-1 text-sm text-muted-foreground">
                Autorização registrada em 02/09/2026.
              </p>

              <p className="mt-4 text-sm">
                Responsável pela autorização:
                <strong className="ml-1">Responsável vinculado</strong>
              </p>
            </div>
          </div>

          <div className="mt-6 border-t pt-5">
            <p className="text-sm font-semibold">Histórico</p>

            <div className="mt-4 border-l-2 border-primary-soft pl-4">
              <p className="text-sm font-medium">Autorização concedida</p>

              <p className="text-xs text-muted-foreground">
                02/09/2026 · Responsável
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
