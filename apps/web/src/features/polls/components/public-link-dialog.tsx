import { Copy, Link2, Link2Off, LoaderCircle, Share2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  publicPollUrl,
  useDisablePublicLink,
  useEnablePublicLink,
  type Poll,
} from "@/features/polls/api";
import { formatDateTime } from "@/lib/format";

/**
 * Link para quem não tem conta votar (escrevendo o nome).
 * Os votos de fora aparecem como "Nome (fora)" para quem gerencia.
 */
export function PublicLinkDialog({
  poll,
  open,
  onOpenChange,
}: {
  poll: Poll;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const enable = useEnablePublicLink();
  const disable = useDisablePublicLink();
  const url = poll.publicToken ? publicPollUrl(poll.publicToken) : null;
  const optionText = new Map(poll.options.map((o) => [o.id, o.text]));

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não deu para copiar. Selecione o link e copie.");
    }
  }

  async function share() {
    if (!url) return;
    if (navigator.share) {
      await navigator
        .share({ title: poll.question, text: poll.question, url })
        .catch(() => undefined);
    } else {
      void copy();
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Link para quem não tem conta</DialogTitle>
          <DialogDescription>
            Quem abrir o link escreve o nome e vota, sem entrar no Lambkin. O
            voto conta no resultado como “Nome (fora)”. Cada nome vota uma vez.
          </DialogDescription>
        </DialogHeader>

        {url ? (
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                readOnly
                value={url}
                aria-label="Link da enquete"
                onFocus={(event) => event.currentTarget.select()}
              />
              <Button variant="outline" onClick={copy}>
                <Copy className="size-4" />
                Copiar
              </Button>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <Button onClick={share}>
                <Share2 className="size-4" />
                Compartilhar
              </Button>
              <Button
                variant="ghost"
                className="text-destructive"
                disabled={disable.isPending}
                onClick={() =>
                  disable.mutate(poll.id, {
                    onSuccess: () =>
                      toast.success("Link desligado. O antigo não abre mais."),
                  })
                }
              >
                <Link2Off className="size-4" />
                Desligar link
              </Button>
            </div>
          </div>
        ) : (
          <Button
            onClick={() => enable.mutate(poll.id)}
            disabled={enable.isPending || !poll.isOpen}
          >
            {enable.isPending ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Link2 className="size-4" />
            )}
            {poll.isOpen ? "Gerar link" : "Enquete encerrada"}
          </Button>
        )}

        <section className="mt-2">
          <h3 className="mb-2 text-sm font-semibold">
            Votos de fora ({poll.guests.length})
          </h3>
          {poll.guests.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Ninguém votou pelo link ainda.
            </p>
          ) : (
            <ul className="max-h-56 divide-y overflow-y-auto rounded-xl border text-sm">
              {poll.guests.map((guest) => (
                <li
                  key={`${guest.name}-${guest.createdAt}`}
                  className="flex items-start justify-between gap-3 p-3"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{guest.name}</span>
                    <span className="block text-muted-foreground">
                      {guest.optionIds
                        .map((id) => optionText.get(id))
                        .join(", ")}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatDateTime(guest.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}
