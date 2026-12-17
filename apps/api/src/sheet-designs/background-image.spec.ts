import { detectImageMime } from './background-image';

describe('detectImageMime', () => {
  it('reconhece PNG, JPEG e WebP pela assinatura', () => {
    expect(
      detectImageMime(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]),
      ),
    ).toBe('image/png');
    expect(detectImageMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      'image/jpeg',
    );
    expect(
      detectImageMime(Buffer.from('RIFF\u0000\u0000\u0000\u0000WEBPVP8 ')),
    ).toBe('image/webp');
  });

  it('recusa o resto (SVG, GIF, texto, vazio)', () => {
    expect(detectImageMime(Buffer.from('<svg onload="x"></svg>'))).toBeNull();
    expect(detectImageMime(Buffer.from('GIF89a'))).toBeNull();
    expect(detectImageMime(Buffer.from('oi'))).toBeNull();
    expect(detectImageMime(Buffer.alloc(0))).toBeNull();
  });
});
