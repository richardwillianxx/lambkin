import { Image as ImageIcon, Maximize2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export function MediaViewerDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Ver mídia"
          className="group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-50 via-brand-100 to-brand-200"
        >
          <ImageIcon className="size-12 text-primary/25" />

          <span className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-md bg-secondary text-secondary-foreground opacity-0 transition-opacity group-hover:opacity-100">
            <Maximize2 className="size-4" />
          </span>
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-5xl border-0 bg-[#101419] p-3">
        <DialogTitle className="sr-only">Visualizador de mídia</DialogTitle>
        <DialogDescription className="sr-only">
          Pré-visualização de uma mídia de exemplo.
        </DialogDescription>
        <div className="flex min-h-[70vh] items-center justify-center rounded-xl bg-black/30">
          <ImageIcon className="size-20 text-white/20" />
        </div>
      </DialogContent>
    </Dialog>
  );
}
