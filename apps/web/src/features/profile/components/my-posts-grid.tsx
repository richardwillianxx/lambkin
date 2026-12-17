import { LoaderCircle, Plus } from "lucide-react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/shared/empty-state";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { useFeed } from "@/features/posts/api";
import { PostGrid } from "@/features/posts/components/post-grid";

/** Publicações da pessoa em grade (aba do perfil). */
export function MyPostsGrid({ userId }: { userId: number }) {
  const feed = useFeed({ authorUserId: userId, limit: 30 });

  if (feed.isPending) return <ListSkeleton rows={2} />;
  if (feed.isError)
    return <QueryError error={feed.error} onRetry={() => feed.refetch()} />;

  const posts = feed.data.pages.flat();

  if (posts.length === 0) {
    return (
      <EmptyState
        title="Você ainda não publicou"
        description="Compartilhe um momento com a sua congregação."
        action={
          <Button asChild>
            <Link to="/posts/new">
              <Plus className="size-4" />
              Nova publicação
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <PostGrid posts={posts} />
      {feed.hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={() => feed.fetchNextPage()}
            disabled={feed.isFetchingNextPage}
          >
            {feed.isFetchingNextPage && (
              <LoaderCircle className="size-4 animate-spin" />
            )}
            Carregar mais
          </Button>
        </div>
      )}
    </div>
  );
}
