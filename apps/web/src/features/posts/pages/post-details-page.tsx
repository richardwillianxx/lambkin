import { useEffect } from "react";
import { useLocation, useParams } from "react-router-dom";

import { useAuth } from "@/app/providers/use-auth";

import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Card, CardContent } from "@/components/ui/card";
import { CommentSection } from "@/features/comments/components/comment-section";
import { usePost } from "@/features/posts/api";
import { PostActionsMenu } from "@/features/posts/components/post-actions-menu";
import { PostAuthor } from "@/features/posts/components/post-card";
import { PostMediaGrid } from "@/features/posts/components/post-media-grid";
import { ReactionBar } from "@/features/posts/components/reaction-bar";
import { formatDateTime } from "@/lib/format";

export function PostDetailsPage() {
  const postId = Number(useParams().postId);
  const post = usePost(postId);
  const { user } = useAuth();
  const { hash } = useLocation();
  const loaded = Boolean(post.data);

  // Link "Comentar" do feed abre direto nos comentários.
  useEffect(() => {
    if (loaded && hash === "#comentarios") {
      document
        .getElementById("comentarios")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loaded, hash]);

  return (
    <PageContainer size="narrow">
      <PageHeader backTo="/posts" title="Publicação" className="mb-5" />

      {post.isPending ? (
        <DetailSkeleton />
      ) : post.isError ? (
        <QueryError error={post.error} onRetry={() => post.refetch()} />
      ) : (
        <Card className="overflow-hidden border-border/80 py-0 shadow-[var(--shadow-card)]">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <PostAuthor post={post.data} />
              {(post.data.canManage ||
                user?.id !== post.data.author_user_id) && (
                <PostActionsMenu
                  postId={post.data.id}
                  canManage={post.data.canManage}
                  canReport={user?.id !== post.data.author_user_id}
                  redirectTo="/posts"
                />
              )}
            </div>

            {post.data.caption && (
              <p className="text-[15px] leading-7 whitespace-pre-line break-words">
                {post.data.caption}
              </p>
            )}

            <PostMediaGrid media={post.data.post_media} />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <ReactionBar post={post.data} />
              <p className="text-xs text-muted-foreground">
                Publicado em {formatDateTime(post.data.created_at)}
                {post.data.updated_at !== post.data.created_at && " · editado"}
              </p>
            </div>

            <div className="border-t pt-5">
              <CommentSection
                postId={post.data.id}
                commentCount={post.data.commentCount}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </PageContainer>
  );
}
