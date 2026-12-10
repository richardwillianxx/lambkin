import { ArrowLeft, ShieldX } from "lucide-react";
import { Link } from "react-router-dom";

import { LambkinState } from "@/components/shared/lambkin-state";
import { Button } from "@/components/ui/button";

export function ForbiddenPage() {
  return (
    <main className="min-h-screen bg-background px-6">
      <LambkinState
        variant="forbidden"
        eyebrow="Acesso restrito"
        title="Você não pode acessar esta área."
        description="Sua conta não possui permissão para visualizar este conteúdo."
        action={
          <Button asChild>
            <Link to="/feed">
              <ArrowLeft className="size-4" />
              Voltar ao início
            </Link>
          </Button>
        }
        secondaryAction={
          <Button asChild variant="outline">
            <Link to="/profile">
              <ShieldX className="size-4" />
              Ver meu perfil
            </Link>
          </Button>
        }
      />
    </main>
  );
}
