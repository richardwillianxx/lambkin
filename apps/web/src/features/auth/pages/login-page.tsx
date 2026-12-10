import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  LoaderCircle,
  LockKeyhole,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";

import { useAuth } from "@/app/providers/use-auth";
import { BrandMark } from "@/components/shared/brand-mark";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoginHeroCarousel } from "@/features/auth/components/login-hero-carousel";
import { ApiError, getErrorMessage } from "@/lib/api/client";

const schema = z.object({
  username: z.string().trim().min(1, "Informe seu usuário."),
  password: z.string().min(1, "Informe sua senha."),
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async ({ username, password }) => {
    setFormError(null);
    try {
      // Após o login, o guard da rota redireciona (boas-vindas ou destino original).
      await login(username, password);
    } catch (error) {
      if (error instanceof ApiError && error.code === "ACCOUNT_NOT_VERIFIED") {
        navigate("/auth/verify-code", {
          state: { username: getValues("username"), purpose: "verification" },
        });
        return;
      }
      setFormError(
        error instanceof ApiError && error.status === 401
          ? "Usuário ou senha inválidos."
          : getErrorMessage(error),
      );
    }
  });

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[minmax(430px,0.78fr)_1.22fr]">
      <section className="flex min-h-screen items-center justify-center px-6 py-10 sm:px-10 lg:px-14 xl:px-20">
        <div className="w-full max-w-md">
          <BrandMark size="lg" className="mb-12" />

          <div className="mb-8">
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-primary">
              <Sparkles className="size-4" />
              <span>Bem-vindo de volta</span>
            </div>
            <h1 className="max-w-sm text-4xl leading-[1.05] font-semibold tracking-tight">
              Entre na sua comunidade.
            </h1>
            <p className="mt-4 max-w-sm text-[15px] leading-6 text-muted-foreground">
              Um espaço para compartilhar momentos, participar e acompanhar a
              vida da sua congregação.
            </p>
          </div>

          <form className="space-y-5" onSubmit={onSubmit} noValidate>
            <div className="space-y-2">
              <label htmlFor="username" className="text-sm font-medium">
                Usuário
              </label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="username"
                  autoComplete="username"
                  autoCapitalize="none"
                  placeholder="Digite seu usuário"
                  aria-invalid={Boolean(errors.username)}
                  className="h-12 rounded-xl pl-10"
                  {...register("username")}
                />
              </div>
              {errors.username && (
                <p className="text-xs text-destructive">
                  {errors.username.message}
                </p>
              )}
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
                <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
                <PasswordInput
                  id="password"
                  autoComplete="current-password"
                  placeholder="Digite sua senha"
                  aria-invalid={Boolean(errors.password)}
                  className="h-12 rounded-xl pl-10"
                  {...register("password")}
                />
              </div>
              {errors.password && (
                <p className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-xl bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                {formError}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              className="h-12 w-full rounded-xl"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <>
                  Entrar
                  <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-9 text-center text-xs text-muted-foreground">
            Acesso exclusivo aos membros autorizados. Sua conta é criada pela
            administração da congregação.
          </p>
        </div>
      </section>

      <LoginHeroCarousel />
    </main>
  );
}
