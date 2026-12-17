/** ID de vídeo do YouTube: 11 caracteres (letras, números, - e _). */
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

/** Caminhos do tipo /<prefixo>/<id> (shorts, embed, live, v). */
const PATH_PREFIXES = new Set(['shorts', 'embed', 'live', 'v']);

/**
 * Extrai o ID de um link do YouTube (ou aceita o próprio ID).
 * Aceita watch?v=, youtu.be/, /shorts/, /embed/, /live/ e youtube-nocookie.
 * Devolve null para qualquer outra coisa (inclusive outros sites).
 */
export function parseYoutubeId(input: string): string | null {
  const value = input.trim();

  if (VIDEO_ID.test(value)) {
    return value;
  }

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return null;
  }

  const host = url.hostname.toLowerCase();
  let candidate: string | null = null;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    candidate = url.pathname.split('/')[1] ?? null;
  } else if (YOUTUBE_HOSTS.has(host)) {
    const [, first, second] = url.pathname.split('/');
    if (first === 'watch') {
      candidate = url.searchParams.get('v');
    } else if (first && PATH_PREFIXES.has(first)) {
      candidate = second ?? null;
    }
  }

  return candidate && VIDEO_ID.test(candidate) ? candidate : null;
}

/** Link público do vídeo. */
export function youtubeWatchUrl(id: string) {
  return `https://www.youtube.com/watch?v=${id}`;
}

/** Capa do vídeo (sempre existe para vídeos públicos). */
export function youtubeThumbnailUrl(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
