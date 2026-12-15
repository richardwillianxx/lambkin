import { Clapperboard } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Capa do vídeo. Se a imagem não carregar (vídeo removido, sem internet),
 * mostra um fundo neutro com ícone no lugar da imagem quebrada.
 */
export function VideoThumbnail({
  src,
  className,
}: {
  src: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === src) {
    return (
      <span
        className={cn(
          "grid place-items-center bg-muted text-muted-foreground",
          className,
        )}
        aria-hidden
      >
        <Clapperboard className="size-6" />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={cn("bg-muted object-cover", className)}
    />
  );
}
