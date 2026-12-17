/** Maior imagem de fundo aceita (o navegador já reduz antes de enviar). */
export const MAX_BACKGROUND_BYTES = 2 * 1024 * 1024;

export type BackgroundMime = 'image/png' | 'image/jpeg' | 'image/webp';

/**
 * Descobre o tipo pela assinatura do arquivo (não confia na extensão nem no
 * Content-Type enviado). Só PNG, JPEG e WebP.
 */
export function detectImageMime(buffer: Buffer): BackgroundMime | null {
  if (
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}
