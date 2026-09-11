import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ImagePlus, Images, Video, X } from "lucide-react";
import { Link } from "react-router-dom";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function NewPostPage() {
  const [media, setMedia] = useState<{ id: number; type: "image" | "video" }[]>(
    [],
  );
  function addMedia(type: "image" | "video") {
    setMedia((items) => [
      ...items,
      { id: Math.max(0, ...items.map((item) => item.id)) + 1, type },
    ]);
    toast.info("Mídia de exemplo selecionada. Nenhum arquivo foi enviado.");
  }
  return (
    <div className="mx-auto w-full max-w-[820px] px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-7">
        <Button
          asChild
          variant="ghost"
          className="-ml-3 mb-3 gap-2 text-muted-foreground"
        >
          <Link to="/posts">
            <ArrowLeft className="size-4" />
            Voltar
          </Link>
        </Button>

        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Nova publicação
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Compartilhe um momento com a sua congregação.
        </p>
      </div>

      <Card className="border-border/80 shadow-[var(--shadow-card)]">
        <CardHeader>
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback className="bg-brand-400 font-semibold text-white">
                RW
              </AvatarFallback>
            </Avatar>

            <div>
              <CardTitle className="text-base">Richard Willian</CardTitle>

              <p className="text-xs text-muted-foreground">
                Congregação do Planalto
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <textarea
            rows={5}
            placeholder="Compartilhe algo com a congregação..."
            className="w-full resize-none rounded-2xl border border-input bg-white p-4 text-[15px] leading-6 outline-none transition-shadow placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
          />

          <div className="rounded-2xl border border-dashed border-brand-200 bg-brand-50/60 p-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <ImagePlus className="size-5" />
            </div>

            <p className="mt-4 text-sm font-semibold">
              Adicione fotos ou vídeos
            </p>

            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Selecione fotos ou vídeos de exemplo para pré-visualizar.
            </p>

            <div className="mt-5 flex justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="gap-2 bg-white"
                onClick={() => addMedia("image")}
              >
                <Images className="size-4" />
                Fotos
              </Button>

              <Button
                type="button"
                variant="outline"
                className="gap-2 bg-white"
                onClick={() => addMedia("video")}
              >
                <Video className="size-4" />
                Vídeo
              </Button>
            </div>
          </div>

          <div>
            <p className="mb-3 text-sm font-medium">Pré-visualização</p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {media.map((item) => (
                <div
                  key={item.id}
                  className="group relative aspect-square overflow-hidden rounded-2xl bg-gradient-to-br from-brand-50 via-brand-100 to-brand-200"
                >
                  {item.type === "video" ? (
                    <Video className="absolute left-1/2 top-1/2 size-7 -translate-x-1/2 -translate-y-1/2 text-primary/25" />
                  ) : (
                    <ImagePlus className="absolute left-1/2 top-1/2 size-7 -translate-x-1/2 -translate-y-1/2 text-primary/25" />
                  )}

                  <button
                    type="button"
                    aria-label="Remover arquivo"
                    onClick={() =>
                      setMedia(media.filter((entry) => entry.id !== item.id))
                    }
                    className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-white/80 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-white"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Publicando em</p>

              <Badge variant="secondary" className="mt-1">
                Congregação do Planalto
              </Badge>
            </div>

            <div className="flex gap-3">
              <Button asChild variant="outline">
                <Link to="/posts">Cancelar</Link>
              </Button>

              <Button
                onClick={() => toast.success("Publicação criada (simulação).")}
                type="button"
              >
                Publicar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
