import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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
  useCreateVideoCategory,
  useDeleteVideoCategory,
  useRenameVideoCategory,
  useVideoCategories,
  type VideoCategory,
} from "@/features/videos/api";

/** Cria, renomeia e exclui as categorias de vídeo da congregação. */
export function CategoriesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const categories = useVideoCategories();
  const create = useCreateVideoCategory();
  const [name, setName] = useState("");

  function add(event: FormEvent) {
    event.preventDefault();
    const value = name.trim();
    if (!value) return;
    create.mutate(value, {
      onSuccess: () => {
        setName("");
        toast.success("Categoria criada.");
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Categorias de vídeo</DialogTitle>
          <DialogDescription>
            Ex.: Histórias bíblicas, Hinos, Estudos, Testemunhos. Todo vídeo
            precisa de pelo menos uma.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={add} className="flex gap-2">
          <Input
            aria-label="Nova categoria"
            placeholder="Nova categoria"
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="submit" disabled={!name.trim() || create.isPending}>
            <Plus className="size-4" />
            Criar
          </Button>
        </form>

        <ul className="max-h-80 divide-y overflow-y-auto rounded-xl border">
          {categories.data?.length === 0 && (
            <li className="p-4 text-sm text-muted-foreground">
              Nenhuma categoria ainda.
            </li>
          )}
          {categories.data?.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function CategoryRow({ category }: { category: VideoCategory }) {
  const rename = useRenameVideoCategory();
  const remove = useDeleteVideoCategory();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(category.name);
  const [confirm, setConfirm] = useState(false);

  function save(event: FormEvent) {
    event.preventDefault();
    const value = draft.trim();
    if (!value || value === category.name) {
      setEditing(false);
      return;
    }
    rename.mutate(
      { id: category.id, name: value },
      {
        onSuccess: () => {
          setEditing(false);
          toast.success("Categoria renomeada.");
        },
      },
    );
  }

  if (editing) {
    return (
      <li className="p-2">
        <form onSubmit={save} className="flex items-center gap-2">
          <Input
            aria-label={`Novo nome de ${category.name}`}
            autoFocus
            maxLength={60}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button type="submit" size="icon-sm" aria-label="Salvar nome">
            <Check className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Cancelar"
            onClick={() => {
              setDraft(category.name);
              setEditing(false);
            }}
          >
            <X className="size-4" />
          </Button>
        </form>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-2 p-2 pl-4">
      <span className="flex-1 truncate text-sm font-medium">
        {category.name}
      </span>
      <span className="text-xs text-muted-foreground">
        {category.videoCount === 1
          ? "1 vídeo"
          : `${category.videoCount} vídeos`}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Renomear ${category.name}`}
        onClick={() => setEditing(true)}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-destructive"
        aria-label={`Excluir ${category.name}`}
        onClick={() => setConfirm(true)}
      >
        <Trash2 className="size-4" />
      </Button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Excluir “${category.name}”?`}
        description="A categoria sai dos vídeos. Se algum vídeo ficar sem nenhuma categoria, a exclusão é recusada."
        confirmLabel="Excluir"
        destructive
        onConfirm={() =>
          remove.mutate(category.id, {
            onSuccess: () => toast.success("Categoria excluída."),
          })
        }
      />
    </li>
  );
}
