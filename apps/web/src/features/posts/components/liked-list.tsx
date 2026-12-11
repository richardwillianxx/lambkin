import { Hand, Heart, LoaderCircle } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { useReactedPosts } from "@/features/posts/api";
import { PostCard } from "@/features/posts/components/post-card";
import type { ReactionType } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const filters: {
  value: ReactionType | undefined;
  label: string;
  icon?: typeof Heart;
}[] = [
  { value: undefined, label: "Todas" },
  { value: "HEART", label: "Amei", icon: Heart },
  { value: "CLAP", label: "Aplausos", icon: Hand },
];

/** Publicações em que eu reagi (aba do perfil). */
export function LikedList() {
  const [type, setType] = useState<ReactionType | undefined>();
  const liked = useReactedPosts(type);
  const items = liked.data?.pages.flat() ?? [];

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {filters.map((filter) => {
          const Icon = filter.icon;
          return (
            <button
              key={filter.label}
              type="button"
              aria-pressed={type === filter.value}
              onClick={() => setType(filter.value)}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors",
                type === filter.value
                  ? "border-primary/40 bg-primary-soft text-primary"
                  : "hover:bg-muted",
              )}
            >
              {Icon && <Icon className="size-4" />}
              {filter.label}
            </button>
          );
        })}
      </div>

      {liked.isPending ? (
        <ListSkeleton rows={3} />
      ) : liked.isError ? (
        <QueryError error={liked.error} onRetry={() => liked.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhuma curtida ainda"
          description="Quando você reagir a uma publicação, ela aparece aqui para ver de novo."
        />
      ) : (
        items.map((item) => <PostCard key={item.reactionId} post={item.post} />)
      )}

      {liked.hasNextPage && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            onClick={() => liked.fetchNextPage()}
            disabled={liked.isFetchingNextPage}
          >
            {liked.isFetchingNextPage && (
              <LoaderCircle className="size-4 animate-spin" />
            )}
            Carregar mais
          </Button>
        </div>
      )}
    </div>
  );
}
