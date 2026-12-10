import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import { useCurrentUser } from "@/app/providers/use-auth";
import { FormField } from "@/components/shared/form-field";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useQuiz, useSaveQuiz } from "@/features/quizzes/api";
import { canCreateQuiz } from "@/lib/permissions";

const schema = z.object({
  title: z.string().trim().min(3, "Use pelo menos 3 caracteres.").max(150),
  description: z.string().trim().max(2000).optional(),
  maxAttempts: z.coerce
    .number()
    .int()
    .min(1, "Mínimo de 1 tentativa.")
    .max(20, "Máximo de 20."),
});

type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;

function QuizForm({ quizId }: { quizId?: number }) {
  const navigate = useNavigate();
  const save = useSaveQuiz();
  const quiz = useQuiz(quizId ?? Number.NaN);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", description: "", maxAttempts: 1 },
  });

  useEffect(() => {
    if (quiz.data) {
      reset({
        title: quiz.data.title,
        description: quiz.data.description ?? "",
        maxAttempts: quiz.data.max_attempts,
      });
    }
  }, [quiz.data, reset]);

  if (quizId && quiz.isPending) return <DetailSkeleton />;
  if (quizId && quiz.isError) return <QueryError error={quiz.error} />;
  if (quizId && quiz.data && quiz.data.quiz_state !== "DRAFT") {
    return <Navigate to={`/quizzes/${quizId}`} replace />;
  }

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      { id: quizId, ...values, description: values.description || null },
      {
        onSuccess: (saved) => {
          toast.success(
            quizId
              ? "Quiz atualizado."
              : "Quiz criado! Agora adicione as perguntas.",
          );
          navigate(
            quizId ? `/quizzes/${quizId}` : `/quizzes/${saved.id}/questions`,
            { replace: true },
          );
        },
      },
    ),
  );

  return (
    <Card className="border-border/80 shadow-[var(--shadow-card)]">
      <CardContent>
        <form onSubmit={onSubmit} noValidate className="space-y-5">
          <FormField
            label="Título"
            htmlFor="title"
            required
            error={errors.title?.message}
          >
            <Input
              id="title"
              placeholder="Ex.: Personagens do Antigo Testamento"
              {...register("title")}
            />
          </FormField>

          <FormField
            label="Descrição"
            htmlFor="description"
            hint="Opcional. Aparece para quem vai responder."
            error={errors.description?.message}
          >
            <Textarea id="description" rows={3} {...register("description")} />
          </FormField>

          <FormField
            label="Tentativas por pessoa"
            htmlFor="maxAttempts"
            required
            hint="O ranking considera a melhor tentativa de cada pessoa."
            error={errors.maxAttempts?.message}
          >
            <Input
              id="maxAttempts"
              type="number"
              min={1}
              max={20}
              className="max-w-32"
              {...register("maxAttempts")}
            />
          </FormField>

          <div className="flex justify-end gap-3 border-t pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && (
                <LoaderCircle className="size-4 animate-spin" />
              )}
              {quizId ? "Salvar" : "Criar e adicionar perguntas"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function NewQuizPage() {
  const user = useCurrentUser();
  if (!canCreateQuiz(user)) return <Navigate to="/403" replace />;

  return (
    <PageContainer size="narrow">
      <PageHeader
        backTo="/quizzes"
        title="Novo quiz"
        description="Comece pelas informações básicas."
      />
      <QuizForm />
    </PageContainer>
  );
}

export function EditQuizPage() {
  const quizId = Number(useParams().quizId);
  return (
    <PageContainer size="narrow">
      <PageHeader backTo={`/quizzes/${quizId}`} title="Editar quiz" />
      <QuizForm quizId={quizId} />
    </PageContainer>
  );
}
