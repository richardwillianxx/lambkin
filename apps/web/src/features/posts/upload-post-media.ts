import type { PendingMedia } from "@/features/media/pending-media";
import { deleteMedia, uploadMedia } from "@/features/media/upload";
import { api, getErrorMessage } from "@/lib/api/client";

/**
 * Envia os arquivos ao S3 e associa ao post na ordem escolhida.
 * Se algum arquivo falhar, os já enviados (ainda não associados) são removidos
 * e o erro é repassado; nada fica pela metade no post.
 */
export async function uploadAndAttach(
  postId: number,
  items: PendingMedia[],
  startPosition: number,
  onItemUpdate: (key: string, patch: Partial<PendingMedia>) => void,
) {
  const uploaded: { key: string; mediaId: number }[] = [];

  try {
    for (const item of items) {
      const media = await uploadMedia(item.file, (progress) =>
        onItemUpdate(item.key, { progress, error: undefined }),
      ).catch((error: unknown) => {
        onItemUpdate(item.key, { error: "Falhou" });
        throw error;
      });
      onItemUpdate(item.key, { progress: 1 });
      uploaded.push({ key: item.key, mediaId: media.id });
    }
  } catch (error) {
    await Promise.allSettled(
      uploaded.map((entry) => deleteMedia(entry.mediaId)),
    );
    throw new Error(getErrorMessage(error), { cause: error });
  }

  for (const [index, entry] of uploaded.entries()) {
    await api(`/posts/${postId}/media`, {
      method: "POST",
      body: { mediaId: entry.mediaId, position: startPosition + index },
    });
  }
}
