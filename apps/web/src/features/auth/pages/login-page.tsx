import { toast } from "sonner";
import {
  ArrowRight,
  LockKeyhole,
  MessageCircle,
  Sparkles,
  UserRound,
} from "lucide-react";

import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoginHeroCarousel } from "@/features/auth/components/login-hero-carousel";
import { Link, useNavigate } from "react-router-dom";

export function LoginPage() {
  const navigate = useNavigate();
  return (
    <main className="grid min-h-screen bg-[#f8faff] lg:grid-cols-[minmax(430px,0.78fr)_1.22fr]">
      <section className="flex min-h-screen items-center justify-center px-6 py-10 sm:px-10 lg:px-14 xl:px-20">
        <div className="w-full max-w-md">
          {/* Marca */}
          <div className="mb-12 flex items-center gap-3">
            <div className="relative flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
              <div className="absolute -right-0.5 -top-0.5 size-3 rounded-full bg-brand-200" />

              <span className="text-lg font-semibold">L</span>
            </div>

            <span className="text-xl font-semibold tracking-tight">
              Lambkin
            </span>
          </div>

          {/* Introdução */}
          <div className="mb-8">
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-primary">
              <Sparkles className="size-4" />

              <span>Bem-vindo de volta</span>
            </div>

            <h1 className="max-w-sm text-4xl font-semibold leading-[1.05] tracking-tight text-[#182f4d]">
              Entre na sua comunidade.
            </h1>

            <p className="mt-4 max-w-sm text-[15px] leading-6 text-muted-foreground">
              Um espaço para compartilhar momentos, participar e acompanhar a
              vida da sua congregação.
            </p>
          </div>

          {/* Formulário */}
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              toast.info(
                "Acesso de demonstração. Nenhuma autenticação foi realizada.",
              );
              navigate("/onboarding");
            }}
          >
            <div className="space-y-2">
              <label htmlFor="username" className="text-sm font-medium">
                Usuário
              </label>

              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  id="username"
                  autoComplete="username"
                  placeholder="Digite seu usuário"
                  className="h-12 rounded-xl border-brand-100 bg-white pl-10 shadow-sm transition-shadow focus-visible:shadow-md"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="password" className="text-sm font-medium">
                  Senha
                </label>

                <Link
                  to="/auth/forgot-password"
                  className="text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                >
                  Esqueci minha senha
                </Link>
              </div>

              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground" />

                <PasswordInput
                  id="password"
                  autoComplete="current-password"
                  placeholder="Digite sua senha"
                  className="h-12 rounded-xl border-brand-100 bg-white pl-10 shadow-sm transition-shadow focus-visible:shadow-md"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="h-12 w-full gap-2 rounded-xl shadow-[0_8px_20px_rgb(99_142_203_/_18%)] transition-all duration-200 hover:-translate-y-px hover:bg-primary-hover hover:shadow-[0_10px_26px_rgb(99_142_203_/_25%)] active:translate-y-0 active:bg-primary-active"
            >
              Entrar
              <ArrowRight className="size-4" />
            </Button>
          </form>

          {/* Separador */}
          <div className="my-6 flex items-center gap-4">
            <div className="h-px flex-1 bg-border" />

            <span className="text-xs text-muted-foreground">ou</span>

            <div className="h-px flex-1 bg-border" />
          </div>

          {/* Placeholder visual - conectaremos depois se fizer sentido */}
          <Button
            type="button"
            onClick={() =>
              toast.info(
                "Acesso com WhatsApp disponível apenas como demonstração.",
              )
            }
            variant="outline"
            className="h-12 w-full gap-2 rounded-xl border-brand-100 bg-white text-foreground shadow-sm transition-colors hover:bg-brand-50"
          >
            <MessageCircle className="size-4 text-primary" />
            Entrar com WhatsApp
          </Button>

          <p className="mt-9 text-center text-xs text-muted-foreground">
            Acesso exclusivo aos membros autorizados.
          </p>
        </div>
      </section>

      <LoginHeroCarousel />
    </main>
  );
}
