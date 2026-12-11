import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Send } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useCurrentUser } from "@/app/providers/use-auth";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { MediaPicker } from "@/features/media/components/media-picker";
import type { PendingMedia } from "@/features/media/pending-media";
import { postKeys } from "@/features/posts/api";
import { uploadAndAttach } from "@/features/posts/upload-post-media";
import { api, getErrorMessage } from "@/lib/api/client";
import { canPostForCongregation } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const MAX_CAPTION = 5000;

export function NewPostPage() {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [caption, setCaption] = useState("");
  const [media, setMedia] = useState<PendingMedia[]>([]);
  const [asCongregation, setAsCongregation] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canPostAsCongregation = canPostForCongregation(user);
  const trimmed = caption.trim();

  function updateItem(key: string, patch: Partial<PendingMedia>) {
    setMedia((items) =>
      items.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  async function publish() {
    if (!trimmed) {
      toast.error("Escreva uma legenda para a publicação.");
      return;
    }

    setSubmitting(true);
    let postId: number | null = null;

    try {
      const post = await api<{ id: number }>("/posts", {
        method: "POST",
        body: {
          caption: trimmed,
          ...(asCongregation ? { congregationId: user.congregation.id } : {}),
        },
      });
      postId = post.id;

      if (media.length > 0) {
        await uploadAndAttach(post.id, media, [], updateItem);
      }

      await queryClient.invalidateQueries({ queryKey: postKeys.all });
      toast.success("Publicação compartilhada!");
      navigate(`/posts/${post.id}`, { replace: true });
    } catch (error) {
      if (postId) {
        // O texto foi publicado; só as mídias falharam.
        await queryClient.invalidateQueries({ queryKey: postKeys.all });
        toast.error(
          `Publicamos o texto, mas houve erro nas mídias: ${getErrorMessage(error)}`,
        );
        navigate(`/posts/${postId}/edit`, { replace: true });
      } else {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageContainer size="narrow">
      <PageHeader
        backTo="/posts"
        title="Nova publicação"
        description="Compartilhe um momento com a comunidade."
      />

      <Card className="border-border/80 shadow-[var(--shadow-card)]">
        <CardContent className="space-y-5">
          <div className="flex items-center gap-3">
            <UserAvatar name={user.fullName} seed={user.id} />
            <div>
              <p className="text-sm font-semibold">{user.preferredName}</p>
              <p className="text-xs text-muted-foreground">
                {user.congregation.name}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="caption" className="sr-only">
              Legenda
            </label>
            <Textarea
              id="caption"
              rows={5}
              maxLength={MAX_CAPTION}
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              placeholder="O que você quer compartilhar?"
              className="resize-none rounded-2xl p-4 text-[15px] leading-6"
              disabled={submitting}
            />
            <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">
              {caption.length}/{MAX_CAPTION}
            </p>
          </div>

          <MediaPicker
            items={media}
            onChange={setMedia}
            disabled={submitting}
          />

          {canPostAsCongregation && (
            <div className="rounded-2xl border border-border p-4">
              <p className="text-sm font-medium">Publicar como</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {[
                  {
                    value: false,
                    title: "Eu mesmo",
                    detail: user.preferredName,
                  },
                  {
                    value: true,
                    title: "Congregação",
                    detail: user.congregation.name,
                  },
                ].map((option) => (
                  <button
                    key={String(option.value)}
                    type="button"
                    aria-pressed={asCongregation === option.value}
                    onClick={() => setAsCongregation(option.value)}
                    disabled={submitting}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors",
                      asCongregation === option.value
                        ? "border-primary bg-primary-soft"
                        : "border-border hover:bg-muted",
                    )}
                  >
                    <p className="text-sm font-semibold">{option.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {option.detail}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button onClick={publish} disabled={submitting || !trimmed}>
              {submitting ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              {submitting ? "Publicando..." : "Publicar"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
