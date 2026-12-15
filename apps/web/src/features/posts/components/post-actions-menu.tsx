import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDeletePost } from "@/features/posts/api";

export function PostActionsMenu({
  postId,
  redirectTo,
}: {
  postId: number;
  redirectTo?: string;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const deletePost = useDeletePost();
  const navigate = useNavigate();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Ações da publicação"
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link to={`/posts/${postId}/edit`}>
              <Pencil className="size-4" />
              Editar
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => setConfirmOpen(true)}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="size-4" />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Excluir publicação?"
        description="Ela deixa de aparecer no feed para todos."
        confirmLabel="Excluir"
        destructive
        onConfirm={() =>
          deletePost.mutate(postId, {
            onSuccess: () => {
              toast.success("Publicação excluída.");
              if (redirectTo) navigate(redirectTo, { replace: true });
            },
          })
        }
      />
    </>
  );
}
