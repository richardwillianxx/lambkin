import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { youtubeWatchUrl } from './youtube';

export type OembedResult =
  | { status: 'OK'; title: string; channelName: string | null }
  /** Vídeo privado, removido ou inexistente. */
  | { status: 'NOT_FOUND' }
  /** O dono do vídeo não deixa tocar fora do YouTube. */
  | { status: 'NOT_EMBEDDABLE' }
  /** Não deu para consultar agora (rede, tempo esgotado, desligado). */
  | { status: 'UNAVAILABLE' };

const TIMEOUT_MS = 4000;

/**
 * Busca título e canal pelo oEmbed público do YouTube (sem chave de API).
 * Desligue com VIDEO_OEMBED=off (ex.: ambiente sem internet).
 */
@Injectable()
export class YoutubeOembedService {
  private readonly logger = new Logger(YoutubeOembedService.name);
  private readonly enabled: boolean;

  constructor(config: ConfigService) {
    this.enabled = config.get<string>('VIDEO_OEMBED') !== 'off';
  }

  async lookup(youtubeId: string): Promise<OembedResult> {
    if (!this.enabled) {
      return { status: 'UNAVAILABLE' };
    }

    const url = new URL('https://www.youtube.com/oembed');
    url.searchParams.set('url', youtubeWatchUrl(youtubeId));
    url.searchParams.set('format', 'json');

    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });

      if (response.status === 401 || response.status === 403) {
        return { status: 'NOT_EMBEDDABLE' };
      }
      if (response.status === 400 || response.status === 404) {
        return { status: 'NOT_FOUND' };
      }
      if (!response.ok) {
        return { status: 'UNAVAILABLE' };
      }

      const data = (await response.json()) as {
        title?: unknown;
        author_name?: unknown;
      };

      if (typeof data.title !== 'string' || !data.title.trim()) {
        return { status: 'UNAVAILABLE' };
      }

      return {
        status: 'OK',
        title: data.title.trim().slice(0, 200),
        channelName:
          typeof data.author_name === 'string' && data.author_name.trim()
            ? data.author_name.trim().slice(0, 150)
            : null,
      };
    } catch (error) {
      this.logger.warn(
        `Não foi possível consultar o YouTube: ${(error as Error).message}`,
      );
      return { status: 'UNAVAILABLE' };
    }
  }
}
