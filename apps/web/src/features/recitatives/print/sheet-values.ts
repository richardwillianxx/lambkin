import type { Recitative } from "@/lib/api/types";

import type { SheetField } from "./design-config";

/** Texto de cada campo da ficha, a partir do recitativo. */
export function sheetValues(item: Recitative): Record<SheetField, string> {
  const [year, month, day] = item.recitative_date.slice(0, 10).split("-");

  // Registro antigo com texto livre: tudo no primeiro campo.
  const verseStart =
    item.verse_start !== null ? String(item.verse_start) : item.bible_verse;
  const verseEnd =
    item.verse_start !== null &&
    item.verse_end !== null &&
    item.verse_end !== item.verse_start
      ? String(item.verse_end)
      : "";

  return {
    name: item.name,
    book: item.bible_book,
    chapter: String(item.bible_chapter),
    verseStart,
    verseEnd,
    after: item.after_text ?? "",
    day,
    month,
    year,
    assistant: item.users.person.full_name,
  };
}
