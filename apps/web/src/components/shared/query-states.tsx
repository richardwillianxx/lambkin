import { AlertCircle, RotateCw } from "lucide-react";

import { LambkinState } from "@/components/shared/lambkin-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, getErrorMessage } from "@/lib/api/client";

/** Esqueleto genérico de lista enquanto os dados carregam. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: rows }).map((_, index) => (
        <Card key={index} className="border-border/80">
          <CardContent className="flex items-center gap-4 p-4">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-48 w-full rounded-2xl" />
      <Skeleton className="h-32 w-full rounded-2xl" />
    </div>
  );
}

/**
 * Estado de erro de uma consulta. 404 e 403 usam as ilustrações do Lambkin;
 * os demais mostram a mensagem e um botão de tentar de novo.
 */
export function QueryError({
  error,
  onRetry,
  compact = true,
}: {
  error: unknown;
  onRetry?: () => void;
  compact?: boolean;
}) {
  if (error instanceof ApiError && error.status === 404) {
    return (
      <LambkinState
        variant="not-found"
        compact={compact}
        title="Não encontramos isso"
        description="O conteúdo pode ter sido removido ou o endereço está incorreto."
      />
    );
  }

  if (error instanceof ApiError && error.status === 403) {
    return (
      <LambkinState
        variant="forbidden"
        compact={compact}
        title="Acesso restrito"
        description="Você não tem permissão para ver este conteúdo."
      />
    );
  }

  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center">
        <AlertCircle className="size-5 shrink-0 text-destructive" />
        <p className="flex-1 text-sm">{getErrorMessage(error)}</p>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RotateCw className="size-4" />
            Tentar de novo
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
