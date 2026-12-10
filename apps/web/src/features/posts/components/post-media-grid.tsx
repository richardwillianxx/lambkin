import { ImageOff, Play } from "lucide-react";
import { useState } from "react";

import { MediaViewerDialog } from "@/features/media/components/media-viewer-dialog";
import type { PostMedia } from "@/lib/api/types";
import { cn } from "@/lib/utils";

function Thumb({ item, className }: { item: PostMedia; className?: string }) {
  const { media } = item;
  if (!media.url) {
    return (
      <div
        className={cn("flex items-center justify-center bg-muted", className)}
      >
        <ImageOff className="size-7 text-muted-foreground/50" />
      </div>
    );
  }
  if (media.mime_type.startsWith("video/")) {
    return (
      <div className={cn("relative bg-black", className)}>
        <video
          src={`${media.url}#t=0.1`}
          preload="metadata"
          muted
          className="h-full w-full object-cover"
        />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur">
            <Play className="ml-0.5 size-5" />
          </span>
        </span>
      </div>
    );
  }
  return (
    <img
      src={media.url}
      alt={media.original_filename}
      loading="lazy"
      className={cn("h-full w-full bg-muted object-cover", className)}
    />
  );
}

export function PostMediaGrid({
  media,
  className,
}: {
  media: PostMedia[];
  className?: string;
}) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  if (media.length === 0) return null;

  const visible = media.slice(0, 4);

  return (
    <>
      <div
        className={cn(
          "grid gap-1.5 overflow-hidden rounded-2xl",
          media.length === 1 ? "grid-cols-1" : "grid-cols-2",
          media.length === 1 ? "aspect-[4/3]" : "aspect-[16/10]",
          className,
        )}
      >
        {visible.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setViewerIndex(index)}
            aria-label={`Abrir mídia ${index + 1}`}
            className={cn(
              "relative min-h-0 overflow-hidden focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              media.length === 3 && index === 0 && "row-span-2",
            )}
          >
            <Thumb item={item} className="h-full w-full" />
            {index === 3 && media.length > 4 && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-lg font-semibold text-white">
                +{media.length - 4}
              </span>
            )}
          </button>
        ))}
      </div>

      <MediaViewerDialog
        key={viewerIndex ?? -1}
        media={media}
        initialIndex={viewerIndex ?? 0}
        open={viewerIndex !== null}
        onOpenChange={(open) => !open && setViewerIndex(null)}
      />
    </>
  );
}
