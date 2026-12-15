/**
 * Upload de mídia direto para o S3:
 * 1. pede uma URL assinada à API;
 * 2. envia o arquivo com PUT direto ao S3 (a API não recebe o binário);
 * 3. confirma na API, que confere tamanho e tipo no S3 e registra a mídia.
 */
import { ApiError, api } from "@/lib/api/client";
import type { MediaRecord, UploadUrlResponse } from "@/lib/api/types";

export const ALLOWED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
];
export const IMAGE_LIMIT_BYTES = 10 * 1024 * 1024;
export const VIDEO_LIMIT_BYTES = 100 * 1024 * 1024;
export const MAX_MEDIA_PER_POST = 10;

/** Retorna a mensagem de erro, ou null se o arquivo for aceito. */
export function validateMediaFile(file: File): string | null {
  if (!ALLOWED_MEDIA_TYPES.includes(file.type)) {
    return `"${file.name}": use JPG, PNG, WebP ou MP4.`;
  }
  const isImage = file.type.startsWith("image/");
  if (isImage && file.size > IMAGE_LIMIT_BYTES) {
    return `"${file.name}": imagens podem ter até 10 MB.`;
  }
  if (!isImage && file.size > VIDEO_LIMIT_BYTES) {
    return `"${file.name}": vídeos podem ter até 100 MB.`;
  }
  return null;
}

function putToStorage(
  url: string,
  file: File,
  headers: Record<string, string>,
  onProgress?: (fraction: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    for (const [key, value] of Object.entries(headers)) {
      request.setRequestHeader(key, value);
    }
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(
            new ApiError(
              request.status,
              "Falha ao enviar o arquivo. Tente novamente.",
            ),
          );
    request.onerror = () =>
      reject(
        new ApiError(
          0,
          "Não foi possível enviar o arquivo. Verifique a conexão e o CORS do bucket.",
        ),
      );
    request.send(file);
  });
}

export async function uploadMedia(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<MediaRecord> {
  const target = await api<UploadUrlResponse>("/media/upload-url", {
    method: "POST",
    body: {
      originalFilename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    },
  });

  await putToStorage(
    target.uploadUrl,
    file,
    target.requiredHeaders,
    onProgress,
  );

  return api<MediaRecord>("/media/confirm", {
    method: "POST",
    body: {
      storageKey: target.storageKey,
      originalFilename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    },
  });
}

export function deleteMedia(mediaId: number) {
  return api(`/media/${mediaId}`, { method: "DELETE" });
}
