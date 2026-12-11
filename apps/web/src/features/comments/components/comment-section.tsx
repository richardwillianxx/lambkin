import { LoaderCircle, SendHorizontal } from "lucide-react";
import { useState, type FormEvent, type KeyboardEvent } from "react";

import { useAuth } from "@/app/providers/use-auth";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useComments, useCreateComment } from "@/features/comments/api";
import { CommentItem } from "@/features/comments/components/comment-item";
import { pluralize } from "@/lib/format";

const MAX_LENGTH = 1000;

export function CommentSection({
  postId,
  commentCount,
}: {
  postId: number;
  commentCount: number;
}) {
  const { user } = useAuth();
  const comments = useComments(postId);
  const create = useCreateComment(postId);
  const [body, setBody] = useState("");

  const items = comments.data?.pages.flatMap((page) => page.items) ?? [];
  const trimmed = body.trim();

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!trimmed || create.isPending) return;
    create.mutate(trimmed, { onSuccess: () => setBody("") });
  }

  // Ctrl/Cmd + Enter envia; Enter sozinho quebra a linha.
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      submit();
    }
  }

  return (
    <section
      id="comentarios"
      aria-labelledby="comentarios-titulo"
      className="space-y-4"
    >
      <h2 id="comentarios-titulo" className="text-base font-semibold">
        {commentCount > 0
          ? pluralize(commentCount, "comentário", "comentários")
          : "Comentários"}
      </h2>

      {comments.isPending ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" />
          Carregando comentários...
        </p>
      ) : comments.isError ? (
        <p className="text-sm text-destructive">
          Não foi possível carregar os comentários.{" "}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => comments.refetch()}
          >
            Tentar de novo
          </button>
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Ninguém comentou ainda. Seja o primeiro!
        </p>
      ) : (
        <ul className="space-y-4">
          {items.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </ul>
      )}

      {comments.hasNextPage && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => comments.fetchNextPage()}
          disabled={comments.isFetchingNextPage}
        >
          {comments.isFetchingNextPage && (
            <LoaderCircle className="size-4 animate-spin" />
          )}
          Ver mais comentários
        </Button>
      )}

      <form onSubmit={submit} className="flex items-start gap-3 border-t pt-4">
        <UserAvatar name={user?.fullName} seed={user?.id} size="sm" />
        <div className="min-w-0 flex-1 space-y-2">
          <label htmlFor={`comment-${postId}`} className="sr-only">
            Escreva um comentário
          </label>
          <Textarea
            id={`comment-${postId}`}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Escreva um comentário..."
            maxLength={MAX_LENGTH}
            rows={2}
            className="min-h-[72px] resize-none"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground tabular-nums">
              {body.length > MAX_LENGTH * 0.8
                ? `${body.length}/${MAX_LENGTH}`
                : ""}
            </span>
            <Button
              type="submit"
              size="sm"
              disabled={!trimmed || create.isPending}
            >
              {create.isPending ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <SendHorizontal className="size-4" />
              )}
              Comentar
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
