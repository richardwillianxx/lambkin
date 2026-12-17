import { Play, Star } from "lucide-react";

import type { Video } from "@/features/videos/api";
import { VideoThumbnail } from "@/features/videos/components/video-thumbnail";
import { audienceLabels } from "@/features/videos/labels";
import { cn } from "@/lib/utils";

/** Capa clicável do vídeo, com título, canal, público e categorias. */
export function VideoCard({
  video,
  onPlay,
}: {
  video: Video;
  onPlay: (video: Video) => void;
}) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border bg-surface">
      <button
        type="button"
        onClick={() => onPlay(video)}
        className="relative block aspect-video w-full overflow-hidden bg-muted text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        aria-label={`Assistir: ${video.title}`}
      >
        <VideoThumbnail
          src={video.thumbnailUrl}
          className="size-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute inset-0 grid place-items-center bg-black/0 transition-colors group-hover:bg-black/20">
          <span className="grid size-12 place-items-center rounded-full bg-black/60 text-white shadow-lg transition-transform group-hover:scale-110">
            <Play className="size-5 translate-x-px fill-current" />
          </span>
        </span>
        {video.featured && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-amber-950 shadow">
            <Star className="size-3 fill-current" />
            Destaque
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 leading-snug font-semibold">
          {video.title}
        </h3>
        {video.channelName && (
          <p className="text-xs text-muted-foreground">{video.channelName}</p>
        )}
        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          <AudienceChip audience={video.audience} />
          {video.categories.map((category) => (
            <span
              key={category.id}
              className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
            >
              {category.name}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

export function AudienceChip({ audience }: { audience: Video["audience"] }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-medium",
        audience === "CHILDREN" &&
          "bg-pink-100 text-pink-800 dark:bg-pink-500/15 dark:text-pink-300",
        audience === "YOUTH" &&
          "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
        audience === "ALL" && "bg-primary-soft text-primary",
      )}
    >
      {audienceLabels[audience]}
    </span>
  );
}
