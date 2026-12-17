import { parseYoutubeId } from './youtube';

const ID = 'dQw4w9WgXcQ';

describe('parseYoutubeId', () => {
  it.each([
    ID,
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&t=42s`,
    `https://m.youtube.com/watch?feature=share&v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=abc123`,
    `youtu.be/${ID}`,
    `www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}?rel=0`,
    `https://www.youtube.com/live/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `  https://youtu.be/${ID}  `,
  ])('aceita %s', (input) => {
    expect(parseYoutubeId(input)).toBe(ID);
  });

  it.each([
    '',
    'abc',
    'https://vimeo.com/123456',
    `https://evil.com/watch?v=${ID}`,
    `https://youtube.com.evil.com/watch?v=${ID}`,
    'https://www.youtube.com/watch?v=curto',
    'https://www.youtube.com/@canal',
    'https://www.youtube.com/playlist?list=PL123',
    `javascript:alert(1)//${ID}`,
    `ftp://youtube.com/watch?v=${ID}`,
  ])('recusa %s', (input) => {
    expect(parseYoutubeId(input)).toBeNull();
  });
});
