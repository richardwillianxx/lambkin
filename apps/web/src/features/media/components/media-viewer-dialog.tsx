import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PostMedia } from "@/lib/api/types";

export function MediaViewerDialog({
  media,
  initialIndex,
  open,
  onOpenChange,
}: {
  media: PostMedia[];
  initialIndex: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  // O componente pai troca a key ao abrir, então o índice inicial é aplicado de novo.
  const [index, setIndex] = useState(initialIndex);

  const current = media[index]?.media;
  const hasMany = media.length > 1;

  function go(step: number) {
    setIndex((value) => (value + step + media.length) % media.length);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-5xl border-0 bg-black p-2 sm:p-3"
        onKeyDown={(event) => {
          if (!hasMany) return;
          if (event.key === "ArrowRight") go(1);
          if (event.key === "ArrowLeft") go(-1);
        }}
      >
        <DialogTitle className="sr-only">Mídia da publicação</DialogTitle>
        <DialogDescription className="sr-only">
          {hasMany
            ? `Mídia ${index + 1} de ${media.length}. Use as setas para navegar.`
            : "Mídia da publicação."}
        </DialogDescription>

        <div className="relative flex min-h-[50vh] items-center justify-center">
          {!current?.url ? (
            <ImageOff className="size-12 text-white/40" />
          ) : current.mime_type.startsWith("video/") ? (
            <video
              src={current.url}
              controls
              autoPlay
              className="max-h-[80vh] w-full rounded-lg"
            />
          ) : (
            <img
              src={current.url}
              alt={current.original_filename}
              className="max-h-[80vh] w-auto rounded-lg object-contain"
            />
          )}

          {hasMany && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Anterior"
                className="absolute left-2 flex size-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Próxima"
                className="absolute right-2 flex size-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70"
              >
                <ChevronRight className="size-5" />
              </button>
              <span className="absolute bottom-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">
                {index + 1} / {media.length}
              </span>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
