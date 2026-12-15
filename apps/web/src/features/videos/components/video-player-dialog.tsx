import { ExternalLink, Pencil, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDeleteVideo, type Video } from "@/features/videos/api";
import { AudienceChip } from "@/features/videos/components/video-card";
import { embedUrl } from "@/features/videos/labels";

/**
 * Toca o vídeo dentro do Lambkin (modo de privacidade do YouTube).
 * Fechar o diálogo desmonta o iframe e para o vídeo.
 */
export function VideoPlayerDialog({
  video,
  onClose,
}: {
  video: Video | null;
  onClose: () => void;
}) {
  const remove = useDeleteVideo();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <Dialog open={Boolean(video)} onOpenChange={(open) => !open && onClose()}>
        <DialogContent
          showCloseButton={false}
          className="gap-0 overflow-hidden p-0 sm:max-w-3xl"
        >
          {video && (
            <>
              <div className="relative aspect-video w-full bg-black">
                {/* Fundo próprio: o X precisa aparecer sobre qualquer vídeo. */}
                <DialogClose asChild>
                  <Button
                    size="icon-sm"
                    variant="secondary"
                    className="absolute top-3 right-3 z-10 rounded-full bg-black/60 text-white hover:bg-black/80"
                  >
                    <X className="size-4" />
                    <span className="sr-only">Fechar</span>
                  </Button>
                </DialogClose>
                <iframe
                  key={video.youtubeId}
                  src={embedUrl(video.youtubeId)}
                  title={video.title}
                  className="size-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
              <div className="space-y-3 p-5">
                <div>
                  <DialogTitle className="text-base leading-snug">
                    {video.title}
                  </DialogTitle>
                  {video.channelName && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {video.channelName}
                    </p>
                  )}
                </div>
                {video.description ? (
                  <DialogDescription className="whitespace-pre-line">
                    {video.description}
                  </DialogDescription>
                ) : (
                  <DialogDescription className="sr-only">
                    Vídeo recomendado pela congregação.
                  </DialogDescription>
                )}
                <div className="flex flex-wrap gap-1.5">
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
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button asChild variant="ghost" size="sm">
                    <a href={video.watchUrl} target="_blank" rel="noreferrer">
                      <ExternalLink className="size-4" />
                      Abrir no YouTube
                    </a>
                  </Button>
                  {video.canManage && (
                    <>
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/videos/${video.id}/edit`}>
                          <Pencil className="size-4" />
                          Editar
                        </Link>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive"
                        onClick={() => setConfirmDelete(true)}
                      >
                        <Trash2 className="size-4" />
                        Excluir
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Excluir este vídeo?"
        description="Ele sai da lista de recomendados da congregação. O vídeo continua no YouTube."
        confirmLabel="Excluir"
        destructive
        onConfirm={() => {
          if (!video) return;
          remove.mutate(video.id, {
            onSuccess: () => {
              toast.success("Vídeo excluído.");
              onClose();
            },
          });
        }}
      />
    </>
  );
}
