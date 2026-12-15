import { Check, Copy, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useCurrentUser } from "@/app/providers/use-auth";
import { FormField } from "@/components/shared/form-field";
import { NativeSelect } from "@/components/shared/native-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useCongregations } from "@/features/congregations/api";
import { inviteLink, useCreateInvite } from "@/features/invites/api";
import type { PersonRole } from "@/lib/api/types";
import { roleLabels } from "@/lib/format";

/** Gera o link de convite. O link aparece uma única vez. */
export function CreateInviteDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const user = useCurrentUser();
  const congregations = useCongregations();
  const create = useCreateInvite();
  const [congregationId, setCongregationId] = useState(user.congregation.id);
  const [role, setRole] = useState<PersonRole>("GUARDIAN");
  const [validDays, setValidDays] = useState(7);
  const [maxUses, setMaxUses] = useState(1);
  const [note, setNote] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function close(next: boolean) {
    if (!next) {
      setLink(null);
      setCopied(false);
      setNote("");
    }
    onOpenChange(next);
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não deu para copiar. Selecione o link e copie.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        {link ? (
          <>
            <DialogHeader>
              <DialogTitle>Convite criado</DialogTitle>
              <DialogDescription>
                Mande este link para a pessoa (WhatsApp, e-mail...). Ele aparece
                só agora: guarde ou copie antes de fechar.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-2">
              <Input
                readOnly
                value={link}
                onFocus={(event) => event.target.select()}
              />
              <Button onClick={copy} variant="outline" aria-label="Copiar link">
                {copied ? (
                  <Check className="size-4" />
                ) : (
                  <Copy className="size-4" />
                )}
              </Button>
            </div>
            <DialogFooter>
              <Button onClick={() => close(false)}>Pronto</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Novo convite</DialogTitle>
              <DialogDescription>
                A pessoa preenche o próprio cadastro pelo link e você aprova
                antes de liberar o acesso. Para crianças menores de 12 anos,
                continue cadastrando em Pessoas, com o responsável.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Congregação"
                htmlFor="invite-congregation"
                className="sm:col-span-2"
              >
                <NativeSelect
                  id="invite-congregation"
                  value={congregationId}
                  onChange={(event) =>
                    setCongregationId(Number(event.target.value))
                  }
                >
                  {congregations.data
                    ?.filter((item) => item.status === "A")
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                </NativeSelect>
              </FormField>
              <FormField label="Função" htmlFor="invite-role">
                <NativeSelect
                  id="invite-role"
                  value={role}
                  onChange={(event) =>
                    setRole(event.target.value as PersonRole)
                  }
                >
                  {Object.entries(roleLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Vale por" htmlFor="invite-days">
                <NativeSelect
                  id="invite-days"
                  value={validDays}
                  onChange={(event) => setValidDays(Number(event.target.value))}
                >
                  {[1, 3, 7, 15, 30].map((days) => (
                    <option key={days} value={days}>
                      {days === 1 ? "1 dia" : `${days} dias`}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField
                label="Quantas pessoas podem usar"
                htmlFor="invite-uses"
                hint="Ex.: 1 para uma pessoa, 5 para uma família."
              >
                <Input
                  id="invite-uses"
                  type="number"
                  min={1}
                  max={200}
                  value={maxUses}
                  onChange={(event) =>
                    setMaxUses(
                      Math.min(
                        200,
                        Math.max(1, Number(event.target.value) || 1),
                      ),
                    )
                  }
                />
              </FormField>
              <FormField
                label="Observação"
                htmlFor="invite-note"
                hint="Opcional. Só você vê."
              >
                <Input
                  id="invite-note"
                  maxLength={150}
                  placeholder="Ex.: Família Souza"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </FormField>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => close(false)}>
                Cancelar
              </Button>
              <Button
                disabled={create.isPending}
                onClick={() =>
                  create.mutate(
                    {
                      congregationId,
                      role,
                      validDays,
                      maxUses,
                      note: note.trim() || undefined,
                    },
                    {
                      onSuccess: (invite) => setLink(inviteLink(invite.token)),
                    },
                  )
                }
              >
                {create.isPending && (
                  <LoaderCircle className="size-4 animate-spin" />
                )}
                Gerar link
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
