import { useQuery } from "@tanstack/react-query";
import { Check, CircleCheck, LoaderCircle, Lock, Vote } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { useParams } from "react-router-dom";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PublicPoll } from "@/features/polls/api";
import { api, getErrorMessage } from "@/lib/api/client";
import { formatDateTime, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

const storageKey = (token: string) => `lambkin.poll.${token}`;

function readVotedName(token: string) {
  try {
    return localStorage.getItem(storageKey(token));
  } catch {
    return null;
  }
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-start justify-center bg-background px-4 py-10 sm:items-center">
      <div className="w-full max-w-md">
        <p className="mb-6 flex items-center justify-center gap-2 text-sm font-semibold text-primary">
          <img src="/favicon.svg" alt="" className="size-7 rounded-lg" />
          Lambkin
        </p>
        <div className="rounded-2xl border bg-surface p-6 shadow-[var(--shadow-card)]">
          {children}
        </div>
      </div>
    </main>
  );
}

/**
 * Página pública da enquete (sem login): quem não tem conta escreve o nome
 * e vota. O voto aparece como "Nome (fora)" para quem gerencia.
 */
export function PublicPollPage() {
  const token = useParams().token ?? "";
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<PublicPoll | null>(null);
  const [votedAs, setVotedAs] = useState(() => readVotedName(token));

  const poll = useQuery({
    queryKey: ["public-poll", token],
    queryFn: () =>
      api<PublicPoll>(`/public/polls/${encodeURIComponent(token)}`, {
        auth: false,
      }),
    retry: false,
  });

  if (poll.isPending) {
    return (
      <Shell>
        <LoaderCircle className="mx-auto size-6 animate-spin text-muted-foreground" />
      </Shell>
    );
  }

  if (poll.isError) {
    return (
      <Shell>
        <h1 className="text-lg font-semibold">Enquete não encontrada</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {getErrorMessage(poll.error)}
        </p>
      </Shell>
    );
  }

  const data = result ?? poll.data;

  function toggle(optionId: number) {
    setError(null);
    setSelected((current) =>
      data.allowMultiple
        ? current.includes(optionId)
          ? current.filter((id) => id !== optionId)
          : [...current, optionId]
        : [optionId],
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) return setError("Escreva seu nome.");
    if (selected.length === 0) return setError("Escolha uma opção.");
    setError(null);
    setSending(true);
    try {
      const response = await api<PublicPoll>(
        `/public/polls/${encodeURIComponent(token)}/vote`,
        {
          method: "POST",
          auth: false,
          body: { name: name.trim(), optionIds: selected },
        },
      );
      setResult(response);
      setVotedAs(name.trim());
      try {
        localStorage.setItem(storageKey(token), name.trim());
      } catch {
        // sem armazenamento: só não lembra na próxima visita
      }
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setSending(false);
    }
  }

  const showForm = data.isOpen && !votedAs;

  return (
    <Shell>
      <p className="text-xs font-medium text-muted-foreground">
        Enquete · {data.congregationName}
      </p>
      <h1 className="mt-1 text-xl leading-snug font-semibold">
        {data.question}
      </h1>
      {data.description && (
        <p className="mt-2 text-sm whitespace-pre-line text-muted-foreground">
          {data.description}
        </p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        {data.isOpen
          ? data.closesAt
            ? `Encerra em ${formatDateTime(data.closesAt)}`
            : "Aberta"
          : "Encerrada"}
        {data.allowMultiple && data.isOpen ? " · pode marcar mais de uma" : ""}
      </p>

      {!data.isOpen && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-muted p-3 text-sm">
          <Lock className="size-4" />
          Esta enquete já encerrou.
        </p>
      )}

      {votedAs && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-success/10 p-3 text-sm text-success">
          <CircleCheck className="size-4 shrink-0" />
          Voto registrado como “{votedAs}”. Obrigado!
        </p>
      )}

      {showForm ? (
        <form onSubmit={submit} noValidate className="mt-5 space-y-4">
          <div
            role={data.allowMultiple ? "group" : "radiogroup"}
            aria-label="Opções"
            className="space-y-2"
          >
            {data.options.map((option) => {
              const isSelected = selected.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  role={data.allowMultiple ? "checkbox" : "radio"}
                  aria-checked={isSelected}
                  onClick={() => toggle(option.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border p-3 text-left text-sm transition-colors",
                    isSelected
                      ? "border-primary bg-primary-soft font-medium text-primary"
                      : "hover:bg-muted",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center border",
                      data.allowMultiple ? "rounded-md" : "rounded-full",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/40",
                    )}
                  >
                    {isSelected && <Check className="size-3" />}
                  </span>
                  {option.text}
                </button>
              );
            })}
          </div>

          <FormField
            label="Seu nome"
            htmlFor="guest-name"
            required
            hint="Aparece para quem organizou a enquete."
          >
            <Input
              id="guest-name"
              autoComplete="name"
              maxLength={80}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
            />
          </FormField>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={sending}>
            {sending ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Vote className="size-4" />
            )}
            Votar
          </Button>
        </form>
      ) : data.canSeeResults ? (
        <ul className="mt-5 space-y-3" aria-label="Resultado">
          {data.options.map((option) => (
            <li key={option.id}>
              <div className="mb-1 flex justify-between gap-3 text-sm">
                <span>{option.text}</span>
                <span className="font-semibold tabular-nums">
                  {option.percent}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${option.percent ?? 0}%` }}
                />
              </div>
            </li>
          ))}
          {data.totalVoters !== null && (
            <li className="pt-1 text-xs text-muted-foreground">
              {pluralize(data.totalVoters, "pessoa votou", "pessoas votaram")}
            </li>
          )}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-muted-foreground">
          {data.resultsVisibility === "AFTER_CLOSE"
            ? "O resultado aparece quando a enquete encerrar."
            : "O resultado aparece depois do voto."}
        </p>
      )}
    </Shell>
  );
}
