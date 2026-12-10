import { ArrowLeft, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";

/** Layout das telas de recuperação e verificação (centralizado, sem menu). */
export function AuthShell({
  icon: Icon,
  title,
  description,
  backTo = "/login",
  backLabel = "Voltar ao login",
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  backTo?: string;
  backLabel?: string;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <div className="w-full max-w-md">
        <Button
          asChild
          variant="ghost"
          className="mb-8 -ml-3 gap-2 text-muted-foreground"
        >
          <Link to={backTo}>
            <ArrowLeft className="size-4" />
            {backLabel}
          </Link>
        </Button>

        <div className="mb-8 flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Icon className="size-5" />
        </div>

        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <div className="mt-3 text-sm leading-6 text-muted-foreground">
          {description}
        </div>

        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}

/** Aviso exibido só em desenvolvimento, quando a API devolve o código. */
export function DevelopmentCodeHint({ code }: { code?: string }) {
  if (!code) return null;
  return (
    <div className="mt-4 rounded-xl border border-dashed border-warning/50 bg-warning/10 p-3 text-sm">
      <span className="font-medium">Ambiente de desenvolvimento:</span> o código
      é <span className="font-mono font-semibold tracking-widest">{code}</span>
    </div>
  );
}
