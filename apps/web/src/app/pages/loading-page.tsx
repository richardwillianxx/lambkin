import { LoaderCircle } from "lucide-react";

import { LambkinState } from "@/components/shared/lambkin-state";

export function LoadingPage() {
  return (
    <main className="min-h-screen bg-background px-6">
      <LambkinState
        variant="loading"
        eyebrow="Só um instante"
        title="Preparando tudo para você."
        description="Estamos carregando as informações da sua comunidade."
        action={<LoaderCircle className="size-6 animate-spin text-primary" />}
      />
    </main>
  );
}
