import type { Recitative } from "@/lib/api/types";

/** Recitativo de exemplo para a prévia dos designs. */
export const SAMPLE_RECITATIVE: Recitative = {
  id: 0,
  name: "Maria Clara Souza",
  group_number: "FIRST",
  bible_book: "Salmos",
  bible_chapter: 23,
  bible_verse: "1-3",
  verse_start: 1,
  verse_end: 3,
  gender: "FEMALE",
  congregation_id: 0,
  created_by_user_id: 0,
  recitative_date: "2026-12-20",
  after_text: "Hino 5",
  reciters_count: 1,
  created_at: "2026-12-15T00:00:00.000Z",
  updated_at: "2026-12-15T00:00:00.000Z",
  congregations: { id: 0, name: "Congregação" },
  users: {
    id: 0,
    username: "exemplo",
    person: { id: 0, full_name: "Ana Paula Lima", preferred_name: "Ana" },
  },
};
