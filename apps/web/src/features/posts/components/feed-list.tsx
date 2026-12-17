import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUp, LoaderCircle } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/shared/empty-state";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { postKeys, useFeed } from "@/features/posts/api";
import { api } from "@/lib/api/client";
import type { Post } from "@/lib/api/types";
import { PostCard } from "@/features/posts/components/post-card";

/**
 * Lista de publicações.
 * watchNew: confere a cada minuto se chegou publicação nova e mostra o
 * aviso "Novas publicações" (no Início).
 */
export function FeedList({
  authorUserId,
  watchNew = false,
}: {
  authorUserId?: number;
  watchNew?: boolean;
}) {
  const feed = useFeed({ authorUserId });
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();
  const latest = useQuery({
    queryKey: ["posts", "latest-id"],
    queryFn: () => api<Post[]>("/posts", { query: { limit: 1 } }),
    enabled: watchNew,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });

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

  const newest = latest.data?.[0]?.id;
  const hasNew = watchNew && newest !== undefined && newest > posts[0].id;

  return (
    <div className="space-y-5">
      {hasNew && (
        <div className="sticky top-3 z-20 flex justify-center">
          <Button
            size="sm"
            className="rounded-full shadow-lg"
            onClick={() => {
              void queryClient.invalidateQueries({ queryKey: postKeys.all });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <ArrowUp className="size-4" />
            Novas publicações
          </Button>
        </div>
      )}
      {posts.map((post, index) => (
        <motion.div
          key={post.id}
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: Math.min(index, 6) * 0.05 }}
        >
          <PostCard post={post} />
        </motion.div>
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
