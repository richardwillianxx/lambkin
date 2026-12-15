import { useState } from "react";
import { mockPosts } from "@/mocks/posts";
import { NotFoundPage } from "@/app/pages/not-found-page";
import { toast } from "sonner";
import { ArrowLeft, ImagePlus, Save, Trash2 } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function EditPostPage() {
  const { postId } = useParams();
  const post = mockPosts.find((item) => String(item.id) === postId);
  const [mediaItems, setMediaItems] = useState(
    () => post?.media.map((item) => item.id) ?? [],
  );
  if (!post) return <NotFoundPage />;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-6 lg:py-10">
      <Button asChild variant="ghost" className="-ml-3 mb-5 gap-2">
        <Link to={`/posts/${postId}`}>
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <h1 className="text-3xl font-semibold">Editar publicação</h1>

      <Card className="mt-7">
        <CardContent className="space-y-6 p-6">
          <textarea
            defaultValue={post.content}
            rows={6}
            className="w-full resize-none rounded-xl border border-input bg-white p-4 text-sm"
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {mediaItems.map((media) => (
              <div
                key={media}
                className="relative aspect-square rounded-2xl bg-gradient-to-br from-brand-50 to-brand-200"
              >
                <ConfirmDialog
                  title="Remover mídia?"
                  onConfirm={() => {
                    setMediaItems(mediaItems.filter((id) => id !== media));
                    toast.success("Mídia removida (simulação).");
                  }}
                  description="Esta mídia será removida da publicação."
                  confirmLabel="Remover"
                  destructive
                  trigger={
                    <Button
                      variant="secondary"
                      aria-label="Remover mídia"
                      size="icon"
                      className="absolute right-2 top-2"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  }
                />
              </div>
            ))}
          </div>

          <Button
            onClick={() => {
              setMediaItems([...mediaItems, Math.max(0, ...mediaItems) + 1]);
              toast.info("Mídia de exemplo adicionada.");
            }}
            variant="outline"
            className="gap-2"
          >
            <ImagePlus className="size-4" />
            Adicionar mídia
          </Button>

          <div className="flex justify-end gap-3 border-t pt-5">
            <Button asChild variant="outline">
              <Link to={`/posts/${postId}`}>Cancelar</Link>
            </Button>

            <Button
              onClick={() => toast.success("Publicação salva (simulação).")}
              className="gap-2"
            >
              <Save className="size-4" />
              Salvar alterações
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
