import {
  Check,
  Link2,
  Lock,
  LoaderCircle,
  MoreHorizontal,
  Trash2,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PublicLinkDialog } from "@/features/polls/components/public-link-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useClosePoll,
  useDeletePoll,
  useVotePoll,
  useWithdrawVote,
  type Poll,
} from "@/features/polls/api";
import { formatDateTime, formatRelative, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PollCard({ poll }: { poll: Poll }) {
  const [selected, setSelected] = useState<number[]>(poll.myOptionIds);
  const [editing, setEditing] = useState(!poll.hasVoted);
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const vote = useVotePoll();
  const withdraw = useWithdrawVote();
  const close = useClosePoll();
  const remove = useDeletePoll();

  const choosing = poll.canVote && editing;
  const showResults = poll.canSeeResults && !choosing;

  function toggle(optionId: number) {
    setSelected((current) =>
      poll.allowMultiple
        ? current.includes(optionId)
          ? current.filter((id) => id !== optionId)
          : [...current, optionId]
        : [optionId],
    );
  }

  function submit() {
    vote.mutate(
      { pollId: poll.id, optionIds: selected },
      {
        onSuccess: () => {
          toast.success(poll.hasVoted ? "Voto alterado." : "Voto registrado.");
          setEditing(false);
        },
      },
    );
  }

  const maxVotes = Math.max(
    0,
    ...poll.options.map((option) => option.votes ?? 0),
  );

  return (
    <Card className="gap-0 border-border/80 py-0 shadow-[var(--shadow-card)]">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              {poll.isOpen ? (
                <Badge variant="secondary">Aberta</Badge>
              ) : (
                <Badge variant="outline" className="gap-1">
                  <Lock className="size-3" />
                  Encerrada
                </Badge>
              )}
              {poll.allowMultiple && (
                <Badge variant="outline">Pode marcar mais de uma</Badge>
              )}
            </div>
            <h2 className="text-lg leading-snug font-semibold">
              {poll.question}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              por {poll.createdBy} · {formatRelative(poll.createdAt)}
              {poll.isOpen && poll.closesAt
                ? ` · encerra em ${formatDateTime(poll.closesAt)}`
                : ""}
            </p>
          </div>
          {poll.canManage && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Ações da enquete"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setLinkOpen(true)}>
                  <Link2 className="size-4" />
                  Link para quem não tem conta
                </DropdownMenuItem>
                {poll.isOpen && (
                  <DropdownMenuItem onSelect={() => setConfirmClose(true)}>
                    <Lock className="size-4" />
                    Encerrar agora
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onSelect={() => setConfirmDelete(true)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="size-4" />
                  Excluir
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {poll.description && (
          <p className="text-sm leading-6 whitespace-pre-line text-muted-foreground">
            {poll.description}
          </p>
        )}

        <ul
          className="space-y-2"
          role={
            choosing ? (poll.allowMultiple ? "group" : "radiogroup") : undefined
          }
        >
          {poll.options.map((option) => {
            const mine = poll.myOptionIds.includes(option.id);
            const checked = selected.includes(option.id);

            if (choosing) {
              return (
                <li key={option.id}>
                  <button
                    type="button"
                    role={poll.allowMultiple ? "checkbox" : "radio"}
                    aria-checked={checked}
                    onClick={() => toggle(option.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                      checked
                        ? "border-primary/50 bg-primary-soft"
                        : "hover:bg-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center border-2",
                        poll.allowMultiple ? "rounded-md" : "rounded-full",
                        checked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border",
                      )}
                    >
                      {checked && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    {option.text}
                  </button>
                </li>
              );
            }

            const percent = option.percent ?? 0;
            return (
              <li
                key={option.id}
                className="relative overflow-hidden rounded-xl border px-4 py-3 text-sm"
              >
                {showResults && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-y-0 left-0 transition-all",
                      (option.votes ?? 0) === maxVotes && maxVotes > 0
                        ? "bg-primary/20"
                        : "bg-muted",
                    )}
                    style={{ width: `${percent}%` }}
                  />
                )}
                <span className="relative flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2">
                    {option.text}
                    {mine && (
                      <Check
                        className="size-4 text-primary"
                        aria-label="Seu voto"
                      />
                    )}
                  </span>
                  {showResults && (
                    <span className="text-xs font-semibold tabular-nums">
                      {percent}% · {option.votes}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p className="text-xs text-muted-foreground">
            {poll.totalVoters !== null
              ? `${pluralize(poll.totalVoters, "pessoa votou", "pessoas votaram")}${
                  poll.guestVoters
                    ? ` (${poll.guestVoters} de fora, pelo link)`
                    : ""
                }.`
              : poll.resultsVisibility === "AFTER_CLOSE"
                ? "O resultado aparece quando a enquete encerrar."
                : "Vote para ver o resultado."}
            {" Os votos são anônimos."}
          </p>

          {poll.canVote && (
            <div className="flex gap-2">
              {choosing ? (
                <>
                  {poll.hasVoted && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelected(poll.myOptionIds);
                        setEditing(false);
                      }}
                    >
                      Cancelar
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={submit}
                    disabled={selected.length === 0 || vote.isPending}
                  >
                    {vote.isPending && (
                      <LoaderCircle className="size-4 animate-spin" />
                    )}
                    {poll.hasVoted ? "Salvar voto" : "Votar"}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      withdraw.mutate(poll.id, {
                        onSuccess: () => {
                          toast.success("Voto retirado.");
                          setSelected([]);
                          setEditing(true);
                        },
                      })
                    }
                    disabled={withdraw.isPending}
                  >
                    <Undo2 className="size-4" />
                    Tirar voto
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(true)}
                  >
                    Mudar voto
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </CardContent>

      {poll.canManage && (
        <PublicLinkDialog
          poll={poll}
          open={linkOpen}
          onOpenChange={setLinkOpen}
        />
      )}
      <ConfirmDialog
        open={confirmClose}
        onOpenChange={setConfirmClose}
        title="Encerrar enquete?"
        description="Ninguém mais vota e o resultado fica visível para todos."
        confirmLabel="Encerrar"
        onConfirm={() =>
          close.mutate(poll.id, {
            onSuccess: () => toast.success("Enquete encerrada."),
          })
        }
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Excluir enquete?"
        description="Ela some para todos, junto com os votos."
        confirmLabel="Excluir"
        destructive
        onConfirm={() =>
          remove.mutate(poll.id, {
            onSuccess: () => toast.success("Enquete excluída."),
          })
        }
      />
    </Card>
  );
}
