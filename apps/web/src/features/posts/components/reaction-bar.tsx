import { Hand, Heart } from "lucide-react";

import { useReactToPost } from "@/features/posts/api";
import type { Post, ReactionType } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const reactions: { type: ReactionType; label: string; icon: typeof Heart }[] = [
  { type: "HEART", label: "Amei", icon: Heart },
  { type: "CLAP", label: "Aplausos", icon: Hand },
];

/** Uma reação por pessoa: tocar na mesma remove, tocar na outra troca. */
export function ReactionBar({ post }: { post: Post }) {
  const react = useReactToPost();

  return (
    <div className="flex items-center gap-2">
      {reactions.map(({ type, label, icon: Icon }) => {
        const active = post.myReaction === type;
        const count = post.reactionCounts[type];
        return (
          <button
            key={type}
            type="button"
            aria-pressed={active}
            aria-label={`${label}${count ? ` (${count})` : ""}`}
            onClick={() =>
              react.mutate({
                postId: post.id,
                reactionType: active ? null : type,
              })
            }
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-all active:scale-95",
              active
                ? "border-primary/30 bg-primary-soft text-primary"
                : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon
              className={cn(
                "size-[18px]",
                active && type === "HEART" && "fill-current",
              )}
            />
            <span className="tabular-nums">{count > 0 ? count : label}</span>
          </button>
        );
      })}
    </div>
  );
}
