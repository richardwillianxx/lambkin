import { ArrowLeft, Home } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { LambkinState } from "@/components/shared/lambkin-state";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <main className="min-h-screen bg-background px-6">
      <LambkinState
        variant="not-found"
        eyebrow="Erro 404"
        title="Acho que este caminho se perdeu."
        description="A página que você tentou acessar não existe ou não está mais disponível."
        action={
          <Button asChild>
            <Link to="/feed">
              <Home className="size-4" />
              Ir para o início
            </Link>
          </Button>
        }
        secondaryAction={
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="size-4" />
            Voltar
          </Button>
        }
      />
    </main>
  );
}
