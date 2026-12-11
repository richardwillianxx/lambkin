import { BadRequestException } from '@nestjs/common';

export type VerseInput = {
  bibleVerse?: string;
  verseStart?: number;
  verseEnd?: number | null;
};

export type VerseColumns = {
  bible_verse: string;
  verse_start: number | null;
  verse_end: number | null;
};

const SINGLE = /^(\d{1,3})$/;
const RANGE = /^(\d{1,3})\s*[-–]\s*(\d{1,3})$/;

/**
 * Versos da ficha ("do verso ... ao ...").
 * Aceita os números separados (verseStart/verseEnd, o formato novo) ou o
 * texto antigo (bibleVerse: "16" ou "16-17"). Devolve as três colunas
 * sempre coerentes. Texto em outro formato (ex.: "1, 3-5") continua aceito
 * como texto, sem os números.
 */
export function resolveVerses(input: VerseInput): VerseColumns | undefined {
  if (input.verseStart !== undefined) {
    const start = input.verseStart;
    const end = input.verseEnd ?? start;

    if (end < start) {
      throw new BadRequestException(
        'O verso final deve ser igual ou maior que o inicial.',
      );
    }

    return {
      bible_verse: start === end ? String(start) : `${start}-${end}`,
      verse_start: start,
      verse_end: end,
    };
  }

  if (input.bibleVerse === undefined) return undefined;

  const text = input.bibleVerse.trim();
  const single = SINGLE.exec(text);
  if (single) {
    const verse = Number(single[1]);
    return { bible_verse: text, verse_start: verse, verse_end: verse };
  }

  const range = RANGE.exec(text);
  if (range) {
    const start = Number(range[1]);
    const end = Number(range[2]);
    if (end < start) {
      throw new BadRequestException(
        'O verso final deve ser igual ou maior que o inicial.',
      );
    }
    return {
      bible_verse: `${start}-${end}`,
      verse_start: start,
      verse_end: end,
    };
  }

  return { bible_verse: text, verse_start: null, verse_end: null };
}
