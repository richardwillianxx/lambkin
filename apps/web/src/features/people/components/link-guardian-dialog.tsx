import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { NativeSelect } from "@/components/shared/native-select";
import { SearchInput } from "@/components/shared/search-input";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLinkGuardian, usePeople } from "@/features/people/api";
import type { GuardianRelationship } from "@/lib/api/types";
import { relationshipLabels } from "@/lib/format";
import { cn } from "@/lib/utils";

export function LinkGuardianDialog({
  personId,
  excludeIds,
  open,
  onOpenChange,
}: {
  personId: number;
  excludeIds: number[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [relationship, setRelationship] =
    useState<GuardianRelationship>("MOTHER");
  const people = usePeople({ search: search || undefined, status: "A" });
  const link = useLinkGuardian();

  const candidates = (people.data ?? [])
    .filter(
      (person) => person.id !== personId && !excludeIds.includes(person.id),
    )
    .slice(0, 8);

  function submit() {
    if (!selected) return;
    link.mutate(
      { personId, guardianPersonId: selected, relationship },
      {
        onSuccess: () => {
          toast.success("Responsável vinculado.");
          setSelected(null);
          setSearch("");
          onOpenChange(false);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Vincular responsável</DialogTitle>
          <DialogDescription>
            O responsável precisa estar cadastrado. Para menores de 12 anos, ele
            autoriza o uso de imagem e pode receber os códigos de verificação.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Buscar pessoa pelo nome"
          />

          <ul className="max-h-64 space-y-1 overflow-y-auto">
            {candidates.map((person) => (
              <li key={person.id}>
                <button
                  type="button"
                  onClick={() => setSelected(person.id)}
                  aria-pressed={selected === person.id}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left",
                    selected === person.id
                      ? "border-primary bg-primary-soft"
                      : "border-transparent hover:bg-muted",
                  )}
                >
                  <UserAvatar
                    name={person.full_name}
                    seed={person.id}
                    size="sm"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {person.full_name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {person.age} anos · {person.congregations.name}
                    </span>
                  </span>
                </button>
              </li>
            ))}
            {people.data && candidates.length === 0 && (
              <li className="py-4 text-center text-sm text-muted-foreground">
                Ninguém encontrado.
              </li>
            )}
          </ul>

          <FormField label="Parentesco" htmlFor="relationship">
            <NativeSelect
              id="relationship"
              value={relationship}
              onChange={(event) =>
                setRelationship(event.target.value as GuardianRelationship)
              }
            >
              {Object.entries(relationshipLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={!selected || link.isPending}>
            {link.isPending && <LoaderCircle className="size-4 animate-spin" />}
            Vincular
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
