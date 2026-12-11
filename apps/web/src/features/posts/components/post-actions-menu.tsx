import {
  Flag,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Trash2,
} from "lucide-react";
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
import { ReportDialog } from "@/features/moderation/components/report-dialog";
import { useDeletePost, useUnpinPost } from "@/features/posts/api";
import { PinPostDialog } from "@/features/posts/components/pin-post-dialog";
import type { Post } from "@/lib/api/types";

/**
 * Menu "..." da publicação: Editar/Excluir para o autor (ou admin),
 * Fixar/Desafixar para Ministério, Auxiliar ou Admin (posts da congregação)
 * e Denunciar para quem não é o autor.
 */
export function PostActionsMenu({
  post,
  viewerId,
  redirectTo,
}: {
  post: Post;
  viewerId: number | undefined;
  redirectTo?: string;
}) {
  const postId = post.id;
  const canManage = post.canManage;
  const canReport = viewerId !== post.author_user_id;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const deletePost = useDeletePost();
  const unpin = useUnpinPost();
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
          {post.canPin && (
            <>
              <DropdownMenuItem onSelect={() => setPinOpen(true)}>
                <Pin className="size-4" />
                {post.pinnedUntil ? "Alterar aviso fixado" : "Fixar no topo"}
              </DropdownMenuItem>
              {post.pinnedUntil && (
                <DropdownMenuItem
                  onSelect={() =>
                    unpin.mutate(postId, {
                      onSuccess: () => toast.success("Aviso desafixado."),
                    })
                  }
                >
                  <PinOff className="size-4" />
                  Desafixar
                </DropdownMenuItem>
              )}
            </>
          )}
          {canManage && (
            <>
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
            </>
          )}
          {canReport && (
            <DropdownMenuItem onSelect={() => setReportOpen(true)}>
              <Flag className="size-4" />
              Denunciar
            </DropdownMenuItem>
          )}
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

      {post.canPin && pinOpen && (
        <PinPostDialog
          postId={postId}
          pinnedUntil={post.pinnedUntil}
          open={pinOpen}
          onOpenChange={setPinOpen}
        />
      )}

      {canReport && (
        <ReportDialog
          targetType="POST"
          targetId={postId}
          open={reportOpen}
          onOpenChange={setReportOpen}
        />
      )}
    </>
  );
}
