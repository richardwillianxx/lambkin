import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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
import { usePinPost } from "@/features/posts/api";
import { formatDateLong } from "@/lib/format";
import { cn } from "@/lib/utils";

const MAX_DAYS = 30;

const quickOptions = [
  { label: "Até amanhã", days: 1 },
  { label: "3 dias", days: 3 },
  { label: "1 semana", days: 7 },
  { label: "2 semanas", days: 14 },
  { label: "30 dias", days: 30 },
];

const pad = (value: number) => String(value).padStart(2, "0");

/** AAAA-MM-DD no fuso local. */
function toLocalDateOnly(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** AAAA-MM-DD no fuso local, daqui a N dias. */
function localDate(daysFromToday: number) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return toLocalDateOnly(date);
}

/** Fim do dia escolhido (23:59) no fuso local, em ISO. */
function endOfDayIso(dateOnly: string) {
  const [year, month, day] = dateOnly.split("-").map(Number);
  return new Date(year, month - 1, day, 23, 59, 0).toISOString();
}

/** Fixar (ou mudar a data de) um aviso no topo do feed da congregação. */
export function PinPostDialog({
  postId,
  pinnedUntil,
  open,
  onOpenChange,
}: {
  postId: number;
  pinnedUntil: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [date, setDate] = useState(() =>
    pinnedUntil ? toLocalDateOnly(new Date(pinnedUntil)) : localDate(7),
  );
  const pin = usePinPost();
  const today = localDate(0);
  const max = localDate(MAX_DAYS - 1);
  const valid = date >= today && date <= max;

  function submit() {
    if (!valid) return;
    pin.mutate(
      { postId, until: endOfDayIso(date) },
      {
        onSuccess: () => {
          toast.success(
            pinnedUntil ? "Data do aviso atualizada." : "Aviso fixado no topo.",
          );
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {pinnedUntil ? "Alterar aviso fixado" : "Fixar no topo do feed"}
          </DialogTitle>
          <DialogDescription>
            O aviso aparece em destaque para toda a congregação e sai do topo
            sozinho no fim do dia escolhido (até {MAX_DAYS} dias).
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {quickOptions.map((option) => {
            const value = localDate(Math.min(option.days, MAX_DAYS - 1));
            return (
              <button
                key={option.label}
                type="button"
                onClick={() => setDate(value)}
                className={cn(
                  "h-8 rounded-full border px-3 text-sm transition-colors",
                  date === value
                    ? "border-primary/40 bg-primary-soft text-primary"
                    : "hover:bg-muted",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="pin-until" className="text-sm font-medium">
            Fixado até
          </label>
          <Input
            id="pin-until"
            type="date"
            value={date}
            min={today}
            max={max}
            onChange={(event) => setDate(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {valid
              ? `Sai do topo em ${formatDateLong(date)}, às 23h59.`
              : `Escolha uma data entre hoje e ${formatDateLong(max)}.`}
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={!valid || pin.isPending}>
            {pin.isPending && <LoaderCircle className="size-4 animate-spin" />}
            {pinnedUntil ? "Salvar" : "Fixar aviso"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
