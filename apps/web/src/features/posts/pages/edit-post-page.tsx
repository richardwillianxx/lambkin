import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Trash2 } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { MediaPicker } from "@/features/media/components/media-picker";
import type { PendingMedia } from "@/features/media/pending-media";
import type { Post } from "@/lib/api/types";
import {
  postKeys,
  useDetachMedia,
  usePost,
  useUpdatePost,
} from "@/features/posts/api";
import { uploadAndAttach } from "@/features/posts/upload-post-media";
import { getErrorMessage } from "@/lib/api/client";

export function EditPostPage() {
  const postId = Number(useParams().postId);
  const post = usePost(postId);

  if (post.isPending)
    return (
      <PageContainer size="narrow">
        <DetailSkeleton />
      </PageContainer>
    );
  if (post.isError)
    return (
      <PageContainer size="narrow">
        <QueryError error={post.error} onRetry={() => post.refetch()} />
      </PageContainer>
    );
  if (!post.data.canManage) return <Navigate to={`/posts/${postId}`} replace />;

  return <EditPostForm post={post.data} />;
}

function EditPostForm({ post }: { post: Post }) {
  const postId = post.id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const updatePost = useUpdatePost();
  const detachMedia = useDetachMedia();
  const [caption, setCaption] = useState(post.caption ?? "");
  const [media, setMedia] = useState<PendingMedia[]>([]);
  const [saving, setSaving] = useState(false);

  const existing = post.post_media;
  const nextPosition =
    Math.max(0, ...existing.map((item) => item.position)) + 1;

  async function save() {
    const trimmed = caption.trim();
    if (!trimmed) {
      toast.error("A legenda não pode ficar vazia.");
      return;
    }
    setSaving(true);
    try {
      if (trimmed !== (post.caption ?? "")) {
        await updatePost.mutateAsync({ postId, caption: trimmed });
      }
      if (media.length > 0) {
        await uploadAndAttach(postId, media, nextPosition, (key, patch) =>
          setMedia((items) =>
            items.map((item) =>
              item.key === key ? { ...item, ...patch } : item,
            ),
          ),
        );
      }
      await queryClient.invalidateQueries({ queryKey: postKeys.all });
      toast.success("Publicação atualizada.");
      navigate(`/posts/${postId}`, { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageContainer size="narrow">
      <PageHeader backTo={`/posts/${postId}`} title="Editar publicação" />

      <Card className="border-border/80 shadow-[var(--shadow-card)]">
        <CardContent className="space-y-5">
          <Textarea
            aria-label="Legenda"
            rows={5}
            maxLength={5000}
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            className="resize-none rounded-2xl p-4 text-[15px] leading-6"
            disabled={saving}
          />

          {existing.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium">Mídias publicadas</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {existing.map((item) => (
                  <div
                    key={item.id}
                    className="relative aspect-square overflow-hidden rounded-xl bg-muted"
                  >
                    {item.media.url &&
                      (item.media.mime_type.startsWith("video/") ? (
                        <video
                          src={item.media.url}
                          muted
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src={item.media.url}
                          alt={item.media.original_filename}
                          className="h-full w-full object-cover"
                        />
                      ))}
                    <button
                      type="button"
                      disabled={saving || detachMedia.isPending}
                      onClick={() =>
                        detachMedia.mutate(
                          { postId, mediaId: item.media.id },
                          {
                            onSuccess: () =>
                              toast.success("Mídia removida da publicação."),
                          },
                        )
                      }
                      aria-label={`Remover ${item.media.original_filename}`}
                      className="absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <MediaPicker
            items={media}
            onChange={setMedia}
            existingCount={existing.length}
            disabled={saving}
          />

          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving && <LoaderCircle className="size-4 animate-spin" />}
              Salvar alterações
            </Button>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
