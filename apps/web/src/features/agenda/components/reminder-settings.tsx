import { BellRing, Check, LoaderCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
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
import {
  useReminderPrefs,
  useSaveReminderPrefs,
  type EventCategory,
  type ReminderPrefs,
} from "@/features/agenda/api";
import { categoryIcons, categoryLabels } from "@/features/agenda/event-labels";
import { cn } from "@/lib/utils";

const WHEN: { key: "week" | "day" | "hour"; label: string; hint: string }[] = [
  { key: "week", label: "1 semana antes", hint: "Para se organizar" },
  { key: "day", label: "1 dia antes", hint: "Na véspera" },
  { key: "hour", label: "1 hora antes", hint: "Em cima da hora" },
];

const CATEGORIES = Object.keys(categoryLabels) as EventCategory[];

/** Opção marcável em forma de cartão (checkbox de verdade por baixo). */
function Choice({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
        checked
          ? "border-primary bg-primary-soft text-foreground"
          : "hover:bg-muted/60",
      )}
    >
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-md border",
          checked
            ? "border-primary bg-primary text-primary-foreground"
            : "bg-background",
        )}
        aria-hidden
      >
        {checked && <Check className="size-3.5" />}
      </span>
      {children}
    </label>
  );
}

/** Botão "Meus lembretes" + janela para escolher quando e de quais eventos. */
export function ReminderSettingsButton({
  variant = "outline",
}: {
  variant?: "outline" | "ghost";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <BellRing className="size-4" />
        Meus lembretes
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          {open && <ReminderForm onDone={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function ReminderForm({ onDone }: { onDone: () => void }) {
  const prefs = useReminderPrefs();
  const save = useSaveReminderPrefs();
  const [draft, setDraft] = useState<ReminderPrefs | null>(null);
  const value = draft ?? prefs.data ?? null;

  function update(patch: Partial<ReminderPrefs>) {
    if (value) setDraft({ ...value, ...patch });
  }

  function toggleCategory(category: EventCategory, on: boolean) {
    if (!value) return;
    update({
      categories: on
        ? CATEGORIES.filter(
            (item) => item === category || value.categories.includes(item),
          )
        : value.categories.filter((item) => item !== category),
    });
  }

  const nothing =
    value &&
    ((!value.week && !value.day && !value.hour) ||
      value.categories.length === 0);

  return (
    <>
      <DialogHeader>
        <DialogTitle>Meus lembretes da agenda</DialogTitle>
        <DialogDescription>
          Escolha quando quer o aviso no sininho e de quais eventos. Vale só
          para você.
        </DialogDescription>
      </DialogHeader>

      {!value ? (
        <div className="grid h-40 place-items-center">
          <LoaderCircle className="size-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-5">
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">
              Quando avisar
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {WHEN.map((item) => (
                <Choice
                  key={item.key}
                  checked={value[item.key]}
                  onChange={(checked) => update({ [item.key]: checked })}
                >
                  <span>
                    <span className="block font-medium">{item.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {item.hint}
                    </span>
                  </span>
                </Choice>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="mb-2 flex w-full items-center justify-between text-sm font-semibold">
              De quais eventos
              <button
                type="button"
                className="text-xs font-medium text-primary hover:underline"
                onClick={() =>
                  update({
                    categories:
                      value.categories.length === CATEGORIES.length
                        ? []
                        : CATEGORIES,
                  })
                }
              >
                {value.categories.length === CATEGORIES.length
                  ? "Desmarcar todos"
                  : "Marcar todos"}
              </button>
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CATEGORIES.map((category) => {
                const Icon = categoryIcons[category];
                return (
                  <Choice
                    key={category}
                    checked={value.categories.includes(category)}
                    onChange={(checked) => toggleCategory(category, checked)}
                  >
                    <Icon className="size-4 text-muted-foreground" />
                    {categoryLabels[category]}
                  </Choice>
                );
              })}
            </div>
          </fieldset>

          {nothing && (
            <p className="rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">
              Assim você não recebe nenhum lembrete da agenda.
            </p>
          )}
        </div>
      )}

      <DialogFooter>
        <Button variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button
          disabled={!value || save.isPending}
          onClick={() =>
            value &&
            save.mutate(value, {
              onSuccess: () => {
                toast.success("Lembretes salvos.");
                onDone();
              },
            })
          }
        >
          {save.isPending && <LoaderCircle className="size-4 animate-spin" />}
          Salvar
        </Button>
      </DialogFooter>
    </>
  );
}
