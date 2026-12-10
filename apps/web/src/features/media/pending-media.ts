/** Arquivo escolhido para envio, com pré-visualização local e progresso. */
export type PendingMedia = {
  key: string;
  file: File;
  previewUrl: string;
  progress: number;
  error?: string;
};

export function createPendingMedia(file: File): PendingMedia {
  return {
    key: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
    file,
    previewUrl: URL.createObjectURL(file),
    progress: 0,
  };
}
