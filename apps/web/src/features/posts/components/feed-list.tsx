import { LoaderCircle } from "lucide-react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/shared/empty-state";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { useFeed } from "@/features/posts/api";
import { PostCard } from "@/features/posts/components/post-card";

export function FeedList({ authorUserId }: { authorUserId?: number }) {
  const feed = useFeed({ authorUserId });

  if (feed.isPending) return <ListSkeleton rows={3} />;
  if (feed.isError)
    return <QueryError error={feed.error} onRetry={() => feed.refetch()} />;

  const posts = feed.data.pages.flat();

  if (posts.length === 0) {
    return (
      <EmptyState
        title="Nenhuma publicação ainda"
        description="Quando alguém compartilhar um momento, ele aparece aqui."
        action={
          <Button asChild>
            <Link to="/posts/new">Criar a primeira publicação</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}

      {feed.hasNextPage && (
        <div className="flex justify-center pt-2">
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
