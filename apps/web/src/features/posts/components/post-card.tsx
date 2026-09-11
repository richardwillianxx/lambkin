import { useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Image as ImageIcon, Play } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { PostPreview } from "@/features/posts/types/post";

type PostCardProps = {
  post: PostPreview;
};

export function PostCard({ post }: PostCardProps) {
  const [reacted, setReacted] = useState(false);
  return (
    <Card className="overflow-hidden border-border/80 shadow-[var(--shadow-card)] transition-shadow duration-200 hover:shadow-[var(--shadow-card-hover)]">
      <CardContent className="p-0">
        <div className="flex items-start gap-3 p-5 pb-4">
          <Avatar>
            <AvatarFallback className="bg-primary-soft font-semibold text-primary">
              {post.author.initials}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{post.author.name}</p>

            <p className="text-xs text-muted-foreground">{post.publishedAt}</p>
          </div>

          <Button asChild variant="ghost" size="sm">
            <Link to={`/posts/${post.id}`}>Ver publicação</Link>
          </Button>
        </div>

        <p className="px-5 pb-4 text-[15px] leading-6">{post.content}</p>

        {post.media.length > 0 && <PostMediaPreview media={post.media} />}

        <div className="flex items-center gap-5 px-5 py-4">
          <button
            type="button"
            aria-pressed={reacted}
            onClick={() => setReacted(!reacted)}
            className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            <Heart
              className={`size-[18px] ${reacted ? "fill-primary text-primary" : ""}`}
            />
            {post.reactions + Number(reacted)} reações
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

type PostMediaPreviewProps = {
  media: PostPreview["media"];
};

function PostMediaPreview({ media }: PostMediaPreviewProps) {
  if (media.length === 1) {
    return (
      <div className="mx-5 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-50 via-brand-100 to-brand-200">
        {media[0].type === "video" ? (
          <div className="flex size-14 items-center justify-center rounded-full bg-white/75 text-primary shadow-sm">
            <Play className="ml-0.5 size-6" />
          </div>
        ) : (
          <ImageIcon className="size-10 text-primary/25" />
        )}
      </div>
    );
  }

  return (
    <div className="mx-5 grid aspect-[16/9] grid-cols-2 gap-1.5 overflow-hidden rounded-2xl">
      {media.slice(0, 4).map((item, index) => (
        <div
          key={item.id}
          className="relative flex items-center justify-center bg-gradient-to-br from-brand-50 via-brand-100 to-brand-200"
        >
          {item.type === "video" ? (
            <Play className="size-7 text-primary/35" />
          ) : (
            <ImageIcon className="size-7 text-primary/25" />
          )}

          {index === 3 && media.length > 4 && (
            <div className="absolute inset-0 flex items-center justify-center bg-primary/45 text-lg font-semibold text-white">
              +{media.length - 3}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
