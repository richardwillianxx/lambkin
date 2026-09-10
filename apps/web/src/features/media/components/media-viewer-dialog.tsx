import { Image as ImageIcon, Maximize2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";

export function MediaViewerDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-50 via-brand-100 to-brand-200"
        >
          <ImageIcon className="size-12 text-primary/25" />

          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="absolute right-3 top-3 opacity-0 transition-opacity group-hover:opacity-100"
          >
            <Maximize2 className="size-4" />
          </Button>
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-5xl border-0 bg-[#101419] p-3">
        <div className="flex min-h-[70vh] items-center justify-center rounded-xl bg-black/30">
          <ImageIcon className="size-20 text-white/20" />
        </div>
      </DialogContent>
    </Dialog>
  );
}
