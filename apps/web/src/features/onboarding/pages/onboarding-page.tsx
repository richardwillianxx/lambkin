import { ArrowRight, BookOpen, Heart, Users } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";

import lambkinImage from "@/assets/illustrations/states/lambkin-onboarding.png";

const features = [
  {
    icon: Users,
    title: "Sua comunidade",
    description: "Acompanhe os momentos da sua congregação.",
  },
  {
    icon: BookOpen,
    title: "Participe",
    description: "Quizzes, recitativos e atividades em um só lugar.",
  },
  {
    icon: Heart,
    title: "Compartilhe",
    description: "Guarde e compartilhe momentos especiais.",
  },
];

export function OnboardingPage() {
  return (
    <main className="min-h-screen bg-background px-6 py-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-5xl flex-col items-center justify-center">
        <img
          src={lambkinImage}
          alt=""
          className="mb-4 size-52 object-contain"
        />

        <p className="text-sm font-medium text-primary">Bem-vindo ao Lambkin</p>

        <h1 className="mt-2 max-w-2xl text-center text-3xl font-semibold tracking-tight sm:text-4xl">
          Um espaço feito para aproximar sua comunidade.
        </h1>

        <p className="mt-4 max-w-xl text-center text-sm leading-6 text-muted-foreground">
          Antes de começar, veja algumas das coisas que você poderá fazer por
          aqui.
        </p>

        <div className="mt-10 grid w-full gap-4 sm:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="rounded-2xl border bg-card p-5 text-center shadow-[var(--shadow-card)]"
              >
                <div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <Icon className="size-5" />
                </div>

                <h2 className="mt-4 font-semibold">{feature.title}</h2>

                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>

        <Button asChild className="mt-9 gap-2">
          <Link to="/feed">
            Começar
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </div>
    </main>
  );
}
