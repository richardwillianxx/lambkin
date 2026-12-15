import type { VideoAudience } from "@/features/videos/api";

export const audienceLabels: Record<VideoAudience, string> = {
  CHILDREN: "Crianças",
  YOUTH: "Jovens",
  ALL: "Todos",
};

export const audienceHints: Record<VideoAudience, string> = {
  CHILDREN: "Aparece em “Para crianças”.",
  YOUTH: "Aparece em “Recomendados”.",
  ALL: "Aparece nas duas abas.",
};

/**
 * Player do YouTube no modo de privacidade (youtube-nocookie):
 * rel=0 faz as sugestões do fim serem só do mesmo canal.
 */
export function embedUrl(youtubeId: string) {
  const params = new URLSearchParams({
    rel: "0",
    autoplay: "1",
    playsinline: "1",
    modestbranding: "1",
  });
  return `https://www.youtube-nocookie.com/embed/${youtubeId}?${params}`;
}
