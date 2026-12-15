import { describeUserAgent } from './sessions.service';

describe('describeUserAgent', () => {
  it('Chrome no Android', () => {
    expect(
      describeUserAgent(
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
      ),
    ).toEqual({ browser: 'Chrome', device: 'Celular Android' });
  });

  it('Safari no iPhone', () => {
    expect(
      describeUserAgent(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      ),
    ).toEqual({ browser: 'Safari', device: 'iPhone' });
  });

  it('Edge no Windows', () => {
    expect(
      describeUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0',
      ),
    ).toEqual({ browser: 'Edge', device: 'Computador Windows' });
  });

  it('sem User-Agent', () => {
    expect(describeUserAgent(null)).toEqual({
      browser: 'Navegador',
      device: 'Aparelho desconhecido',
    });
  });
});
