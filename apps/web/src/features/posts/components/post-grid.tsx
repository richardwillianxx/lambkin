import { Hand, Heart, MessageCircle, Play } from "lucide-react";
import { Link } from "react-router-dom";

import type { Post } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/**
 * Grade de publicações em quadradinhos (como no perfil do Instagram).
 * Com foto/vídeo mostra a primeira mídia; só texto mostra o começo do texto.
 */
export function PostGrid({ posts }: { posts: Post[] }) {
  return (
    <ul className="grid grid-cols-3 gap-1 sm:gap-2">
      {posts.map((post) => (
        <li key={post.id}>
          <PostTile post={post} />
        </li>
      ))}
    </ul>
  );
}

function PostTile({ post }: { post: Post }) {
  const first = [...post.post_media].sort((a, b) => a.position - b.position)[0]
    ?.media;
  const isVideo = first?.mime_type.startsWith("video/");

  return (
    <Link
      to={`/posts/${post.id}`}
      className="group relative block aspect-square overflow-hidden rounded-md bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:rounded-lg"
      aria-label={post.caption ? `Publicação: ${post.caption}` : "Publicação"}
    >
      {first?.url ? (
        isVideo ? (
          <>
            <video
              src={`${first.url}#t=0.1`}
              preload="metadata"
              muted
              className="size-full object-cover"
            />
            <Play className="absolute top-2 right-2 size-4 fill-white text-white drop-shadow" />
          </>
        ) : (
          <img
            src={first.url}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        )
      ) : (
        <span
          className={cn(
            "flex size-full items-center justify-center p-3 text-center text-xs leading-snug font-medium sm:p-4 sm:text-sm",
            "bg-gradient-to-br from-primary-soft to-surface text-foreground",
          )}
        >
          <span className="line-clamp-5">{post.caption}</span>
        </span>
      )}
      {post.post_media.length > 1 && (
        <span className="absolute top-2 left-2 rounded-full bg-black/55 px-1.5 text-[11px] font-semibold text-white">
          +{post.post_media.length - 1}
        </span>
      )}
      <span className="absolute inset-0 flex items-center justify-center gap-4 bg-black/45 text-sm font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        <span className="flex items-center gap-1">
          {post.reactionCounts.CLAP > post.reactionCounts.HEART ? (
            <Hand className="size-4 fill-current" />
          ) : (
            <Heart className="size-4 fill-current" />
          )}
          {post.reactionTotal}
        </span>
        <span className="flex items-center gap-1">
          <MessageCircle className="size-4 fill-current" />
          {post.commentCount}
        </span>
      </span>
    </Link>
  );
}
