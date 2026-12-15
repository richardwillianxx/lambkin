import { ImagePlus, Play, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  ALLOWED_MEDIA_TYPES,
  MAX_MEDIA_PER_POST,
  validateMediaFile,
} from "@/features/media/upload";
import {
  createPendingMedia,
  type PendingMedia,
} from "@/features/media/pending-media";
import { cn } from "@/lib/utils";

/**
 * Seleção de fotos/vídeos com pré-visualização local.
 * O envio acontece só ao publicar.
 */
export function MediaPicker({
  items,
  onChange,
  existingCount = 0,
  disabled,
}: {
  items: PendingMedia[];
  onChange: (items: PendingMedia[]) => void;
  existingCount?: number;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Libera as URLs de pré-visualização ao sair da tela.
  useEffect(
    () => () => {
      for (const item of itemsRef.current) URL.revokeObjectURL(item.previewUrl);
    },
    [],
  );

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const room = MAX_MEDIA_PER_POST - existingCount - items.length;
    const accepted: PendingMedia[] = [];

    for (const file of Array.from(fileList)) {
      const error = validateMediaFile(file);
      if (error) {
        toast.error(error);
        continue;
      }
      if (accepted.length >= room) {
        toast.error(
          `Cada publicação pode ter até ${MAX_MEDIA_PER_POST} arquivos.`,
        );
        break;
      }
      accepted.push(createPendingMedia(file));
    }

    if (accepted.length) onChange([...items, ...accepted]);
    if (inputRef.current) inputRef.current.value = "";
  }

  function remove(key: string) {
    const item = items.find((entry) => entry.key === key);
    if (item) URL.revokeObjectURL(item.previewUrl);
    onChange(items.filter((entry) => entry.key !== key));
  }

  const full = existingCount + items.length >= MAX_MEDIA_PER_POST;

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ALLOWED_MEDIA_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => addFiles(event.target.files)}
      />

      {items.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.key}
              className="relative aspect-square overflow-hidden rounded-xl bg-muted"
            >
              {item.file.type.startsWith("video/") ? (
                <>
                  <video
                    src={item.previewUrl}
                    muted
                    className="h-full w-full object-cover"
                  />
                  <Play className="absolute top-1/2 left-1/2 size-6 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow" />
                </>
              ) : (
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-full w-full object-cover"
                />
              )}

              {item.progress > 0 && item.progress < 1 && (
                <div className="absolute inset-x-2 bottom-2 h-1.5 overflow-hidden rounded-full bg-black/40">
                  <div
                    className="h-full bg-primary transition-[width]"
                    style={{ width: `${item.progress * 100}%` }}
                  />
                </div>
              )}

              {item.error && (
                <div className="absolute inset-0 flex items-center justify-center bg-destructive/70 p-2 text-center text-xs font-medium text-white">
                  {item.error}
                </div>
              )}

              {!disabled && (
                <button
                  type="button"
                  onClick={() => remove(item.key)}
                  aria-label={`Remover ${item.file.name}`}
                  className="absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        disabled={disabled || full}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-surface-subtle p-6 text-center transition-colors",
          "hover:border-primary/40 hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-60",
        )}
      >
        <span className="flex size-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <ImagePlus className="size-5" />
        </span>
        <span className="text-sm font-semibold">
          {full ? "Limite de arquivos atingido" : "Adicionar fotos ou vídeos"}
        </span>
        <span className="text-xs text-muted-foreground">
          JPG, PNG ou WebP até 10 MB · MP4 até 100 MB · até {MAX_MEDIA_PER_POST}{" "}
          por publicação
        </span>
      </button>

      <Button
        type="button"
        variant="ghost"
        className="sr-only"
        onClick={() => inputRef.current?.click()}
      >
        Escolher arquivos
      </Button>
    </div>
  );
}
