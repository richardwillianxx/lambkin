import { toast } from "sonner";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function VerificationCodePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <div className="w-full max-w-md">
        <Button
          asChild
          variant="ghost"
          className="-ml-3 mb-8 gap-2 text-muted-foreground"
        >
          <Link to="/auth/forgot-password">
            <ArrowLeft className="size-4" />
            Voltar
          </Link>
        </Button>

        <p className="text-sm font-medium text-primary">Verificação</p>

        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Digite o código
        </h1>

        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Enviamos um código de verificação para o contato informado.
        </p>

        <div className="mt-8 grid grid-cols-6 gap-2">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <Input
              key={item}
              aria-label={`Dígito ${item}`}
              inputMode="numeric"
              maxLength={1}
              className="h-14 text-center text-lg font-semibold"
            />
          ))}
        </div>

        <Button asChild className="mt-6 h-11 w-full gap-2">
          <Link to="/auth/reset-password">
            Continuar
            <ArrowRight className="size-4" />
          </Link>
        </Button>

        <button
          type="button"
          onClick={() => toast.success("Reenvio de código simulado.")}
          className="mt-5 w-full text-center text-sm font-medium text-primary"
        >
          Reenviar código
        </button>
      </div>
    </main>
  );
}
