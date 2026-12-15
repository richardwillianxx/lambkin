import { LoaderCircle, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useCurrentUser } from "@/app/providers/use-auth";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { NativeSelect } from "@/components/shared/native-select";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  resultsVisibilityLabels,
  useCreatePoll,
  type ResultsVisibility,
} from "@/features/polls/api";
import { canPostForCongregation } from "@/lib/permissions";

const MAX_OPTIONS = 10;

export function NewPollPage() {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const create = useCreatePoll();
  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [visibility, setVisibility] = useState<ResultsVisibility>("AFTER_VOTE");
  const [closesOn, setClosesOn] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!canPostForCongregation(user)) return <Navigate to="/polls" replace />;

  function setOption(index: number, value: string) {
    setOptions((current) =>
      current.map((option, i) => (i === index ? value : option)),
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const filled = options.map((option) => option.trim()).filter(Boolean);

    if (question.trim().length < 3) return setError("Escreva a pergunta.");
    if (filled.length < 2) return setError("Dê pelo menos 2 opções.");
    if (new Set(filled.map((o) => o.toLowerCase())).size !== filled.length)
      return setError("Há opções repetidas.");
    setError(null);

    create.mutate(
      {
        question: question.trim(),
        description: description.trim() || null,
        options: filled,
        allowMultiple,
        resultsVisibility: visibility,
        // Encerra no fim do dia escolhido (horário local).
        closesAt: closesOn
          ? new Date(`${closesOn}T23:59:00`).toISOString()
          : null,
      },
      {
        onSuccess: () => {
          toast.success("Enquete criada. A congregação foi avisada.");
          navigate("/polls", { replace: true });
        },
      },
    );
  }

  return (
    <PageContainer size="narrow">
      <PageHeader backTo="/polls" backLabel="Enquetes" title="Nova enquete" />

      <form onSubmit={submit} noValidate className="space-y-5">
        <FormSection title="Pergunta">
          <div className="space-y-5">
            <FormField label="Pergunta" htmlFor="question" required>
              <Input
                id="question"
                maxLength={300}
                placeholder="Ex.: Qual sábado fica melhor para o passeio?"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
              />
            </FormField>
            <FormField
              label="Explicação"
              htmlFor="description"
              hint="Opcional."
            >
              <Textarea
                id="description"
                rows={3}
                maxLength={2000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection title="Opções" description="De 2 a 10 opções.">
          <div className="space-y-2">
            {options.map((option, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  aria-label={`Opção ${index + 1}`}
                  placeholder={`Opção ${index + 1}`}
                  maxLength={150}
                  value={option}
                  onChange={(event) => setOption(index, event.target.value)}
                />
                {options.length > 2 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remover opção ${index + 1}`}
                    onClick={() =>
                      setOptions((current) =>
                        current.filter((_, i) => i !== index),
                      )
                    }
                  >
                    <X className="size-4" />
                  </Button>
                )}
              </div>
            ))}
            {options.length < MAX_OPTIONS && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setOptions((current) => [...current, ""])}
              >
                <Plus className="size-4" />
                Adicionar opção
              </Button>
            )}
            <label className="flex items-center gap-2 pt-2 text-sm">
              <input
                type="checkbox"
                checked={allowMultiple}
                onChange={(event) => setAllowMultiple(event.target.checked)}
                className="size-4 accent-[var(--primary)]"
              />
              Pode marcar mais de uma opção
            </label>
          </div>
        </FormSection>

        <FormSection title="Resultado e prazo">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Quem vota vê o resultado" htmlFor="visibility">
              <NativeSelect
                id="visibility"
                value={visibility}
                onChange={(event) =>
                  setVisibility(event.target.value as ResultsVisibility)
                }
              >
                {Object.entries(resultsVisibilityLabels).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ),
                )}
              </NativeSelect>
            </FormField>
            <FormField
              label="Encerrar em"
              htmlFor="closesOn"
              hint="Opcional. Sem data, você encerra quando quiser."
            >
              <Input
                id="closesOn"
                type="date"
                value={closesOn}
                onChange={(event) => setClosesOn(event.target.value)}
              />
            </FormField>
          </div>
        </FormSection>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Cancelar
          </Button>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending && (
              <LoaderCircle className="size-4 animate-spin" />
            )}
            Criar enquete
          </Button>
        </div>
      </form>
    </PageContainer>
  );
}
