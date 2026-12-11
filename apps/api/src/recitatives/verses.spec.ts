import { BadRequestException } from '@nestjs/common';
import { resolveVerses } from './verses';

describe('resolveVerses', () => {
  it('números separados', () => {
    expect(resolveVerses({ verseStart: 16, verseEnd: 18 })).toEqual({
      bible_verse: '16-18',
      verse_start: 16,
      verse_end: 18,
    });
  });

  it('um verso só', () => {
    expect(resolveVerses({ verseStart: 16 })).toEqual({
      bible_verse: '16',
      verse_start: 16,
      verse_end: 16,
    });
  });

  it('texto antigo continua funcionando', () => {
    expect(resolveVerses({ bibleVerse: '1 – 4' })).toEqual({
      bible_verse: '1-4',
      verse_start: 1,
      verse_end: 4,
    });
    expect(resolveVerses({ bibleVerse: '1, 3-5' })).toEqual({
      bible_verse: '1, 3-5',
      verse_start: null,
      verse_end: null,
    });
  });

  it('final antes do inicial é erro', () => {
    expect(() => resolveVerses({ verseStart: 5, verseEnd: 2 })).toThrow(
      BadRequestException,
    );
  });

  it('nada informado: não mexe', () => {
    expect(resolveVerses({})).toBeUndefined();
  });
});
