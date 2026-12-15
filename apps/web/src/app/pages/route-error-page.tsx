import { RotateCw } from "lucide-react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";

import { NotFoundPage } from "@/app/pages/not-found-page";
import { LambkinState } from "@/components/shared/lambkin-state";
import { Button } from "@/components/ui/button";

/** Erros inesperados de rota, incluindo falha ao baixar uma página após deploy. */
export function RouteErrorPage() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />;
  }

  const isChunkError =
    error instanceof Error &&
    /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(
      error.message,
    );

  if (import.meta.env.DEV) {
    console.error(error);
  }

  return (
    <main className="min-h-screen bg-background px-6">
      <LambkinState
        variant="not-found"
        eyebrow={isChunkError ? "Nova versão disponível" : "Algo deu errado"}
        title={
          isChunkError
            ? "O Lambkin foi atualizado."
            : "Não conseguimos abrir esta página."
        }
        description={
          isChunkError
            ? "Recarregue para usar a versão mais recente."
            : "Tente recarregar. Se o problema continuar, avise a administração."
        }
        action={
          <Button onClick={() => window.location.reload()}>
            <RotateCw className="size-4" />
            Recarregar
          </Button>
        }
      />
    </main>
  );
}
