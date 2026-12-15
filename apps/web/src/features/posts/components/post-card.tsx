import { Building2, MessageCircle, Pin } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "@/app/providers/use-auth";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Card, CardContent } from "@/components/ui/card";
import { PostActionsMenu } from "@/features/posts/components/post-actions-menu";
import { hasPostActions } from "@/features/posts/post-actions";
import { PostMediaGrid } from "@/features/posts/components/post-media-grid";
import { ReactionBar } from "@/features/posts/components/reaction-bar";
import type { Post } from "@/lib/api/types";
import { formatRelative, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const COLLAPSE_AT = 280;

export function PostAuthor({ post }: { post: Post }) {
  const author = post.users.person;

  if (post.congregations) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Building2 className="size-[18px]" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {post.congregations.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            por {author.preferred_name} · {formatRelative(post.created_at)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <UserAvatar name={author.full_name} seed={post.author_user_id} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">
          {author.preferred_name}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {author.congregations?.name ? `${author.congregations.name} · ` : ""}
          {formatRelative(post.created_at)}
        </p>
      </div>
    </div>
  );
}

export function PostCard({
  post,
  pinned = false,
}: {
  post: Post;
  /** Mostrado na área de avisos fixados (destaque e data). */
  pinned?: boolean;
}) {
  const { user } = useAuth();
  const caption = post.caption ?? "";
  const long = caption.length > COLLAPSE_AT;
  const [expanded, setExpanded] = useState(false);

  return (
    <Card
      className={cn(
        "overflow-hidden border-border/80 py-0 shadow-[var(--shadow-card)]",
        pinned && "border-primary/40 ring-1 ring-primary/15",
      )}
    >
      <CardContent className="p-0">
        {pinned && post.pinnedUntil && (
          <div className="flex items-center gap-2 border-b border-primary/15 bg-primary-soft px-5 py-2 text-xs font-medium text-primary">
            <Pin className="size-3.5" />
            Aviso fixado · até {formatShortDate(post.pinnedUntil)}
          </div>
        )}
        <div className="flex items-start justify-between gap-3 p-5 pb-3">
          <Link
            to={`/posts/${post.id}`}
            className="min-w-0 flex-1 hover:opacity-90"
          >
            <PostAuthor post={post} />
          </Link>
          {hasPostActions(post, user?.id) && (
            <PostActionsMenu post={post} viewerId={user?.id} />
          )}
        </div>

        {caption && (
          <div className="px-5 pb-4">
            <p className="text-[15px] leading-6 whitespace-pre-line break-words">
              {long && !expanded
                ? `${caption.slice(0, COLLAPSE_AT).trimEnd()}…`
                : caption}
            </p>
            {long && (
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                className="mt-1 text-sm font-medium text-primary hover:underline"
              >
                {expanded ? "Ver menos" : "Ver mais"}
              </button>
            )}
          </div>
        )}

        <PostMediaGrid media={post.post_media} className="mx-5" />

        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <ReactionBar post={post} />
            <Link
              to={`/posts/${post.id}#comentarios`}
              aria-label={`Comentários (${post.commentCount})`}
              className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <MessageCircle className="size-[18px]" />
              <span className="tabular-nums">
                {post.commentCount > 0 ? post.commentCount : "Comentar"}
              </span>
            </Link>
          </div>
          <Link
            to={`/posts/${post.id}`}
            className="hidden px-1 text-sm font-medium text-muted-foreground hover:text-primary sm:block"
          >
            Ver publicação
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
