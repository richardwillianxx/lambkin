import { Flag, MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDeleteComment } from "@/features/comments/api";
import { ReportDialog } from "@/features/moderation/components/report-dialog";
import type { PostComment } from "@/lib/api/types";
import { formatRelative } from "@/lib/format";

export function CommentItem({ comment }: { comment: PostComment }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const remove = useDeleteComment(comment.postId);
  const hasActions = comment.canDelete || comment.canReport;

  return (
    <li className="flex gap-3">
      <UserAvatar
        name={comment.author.name}
        seed={comment.author.id}
        size="sm"
      />

      <div className="min-w-0 flex-1">
        <div className="rounded-2xl bg-muted/60 px-3.5 py-2.5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold">{comment.author.name}</p>
            {hasActions && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Ações do comentário"
                    className="-mt-0.5 -mr-1.5"
                  >
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {comment.canReport && (
                    <DropdownMenuItem onSelect={() => setReportOpen(true)}>
                      <Flag className="size-4" />
                      Denunciar
                    </DropdownMenuItem>
                  )}
                  {comment.canDelete && (
                    <DropdownMenuItem
                      onSelect={() => setConfirmOpen(true)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="size-4" />
                      Apagar
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
          <p className="text-[15px] leading-6 whitespace-pre-line break-words">
            {comment.body}
          </p>
        </div>
        <p className="mt-1 px-3.5 text-xs text-muted-foreground">
          {formatRelative(comment.createdAt)}
        </p>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Apagar comentário?"
        description="Ele deixa de aparecer para todos."
        confirmLabel="Apagar"
        destructive
        onConfirm={() =>
          remove.mutate(comment.id, {
            onSuccess: () => toast.success("Comentário apagado."),
          })
        }
      />

      {comment.canReport && (
        <ReportDialog
          targetType="COMMENT"
          targetId={comment.id}
          open={reportOpen}
          onOpenChange={setReportOpen}
        />
      )}
    </li>
  );
}
