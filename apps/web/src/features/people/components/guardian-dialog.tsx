import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
export function GuardianDialog({
  trigger,
  onSelect,
}: {
  trigger?: ReactNode;
  onSelect: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Carlos Willian");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button type="button" size="sm" variant="outline" className="gap-2">
            <Plus className="size-4" />
            Vincular
          </Button>
        )}
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar responsável</DialogTitle>

          <DialogDescription>
            Selecione uma pessoa responsável para criar o vínculo.
          </DialogDescription>
        </DialogHeader>

        <select
          aria-label="Responsável"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="h-11 rounded-md border border-input bg-white px-3 text-sm"
        >
          <option>Carlos Willian</option>
          <option>Marina Costa</option>
          <option>Gabriel Alves</option>
        </select>

        <Button
          type="button"
          onClick={() => {
            onSelect(name);
            toast.success("Responsável vinculado (simulação).");
            setOpen(false);
          }}
        >
          Vincular responsável
        </Button>
      </DialogContent>
    </Dialog>
  );
}
