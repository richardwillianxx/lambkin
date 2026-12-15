import { CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";

import { LambkinState } from "@/components/shared/lambkin-state";
import { Button } from "@/components/ui/button";

export function PasswordResetSuccessPage() {
  return (
    <main className="min-h-screen px-6">
      <LambkinState
        variant="success"
        eyebrow="Tudo certo"
        title="Sua senha foi alterada."
        description="Agora você já pode acessar o Lambkin utilizando sua nova senha."
        action={
          <Button asChild>
            <Link to="/login">
              <CheckCircle2 className="size-4" />
              Ir para o login
            </Link>
          </Button>
        }
      />
    </main>
  );
}
