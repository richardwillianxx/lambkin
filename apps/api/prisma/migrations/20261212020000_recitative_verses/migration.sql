-- ============================================================
-- LAMBKIN — Ficha de recitativo: versos "do ... ao ..."
-- bible_verse continua existindo (texto pronto, ex.: "16-17").
-- verse_start/verse_end guardam os números separados.
-- ============================================================

ALTER TABLE recitatives
    ADD COLUMN verse_start SMALLINT UNSIGNED NULL AFTER bible_verse,
    ADD COLUMN verse_end SMALLINT UNSIGNED NULL AFTER verse_start;

-- Preenche a partir do texto existente: "16" e "16-17" (ou "16 – 17")
UPDATE recitatives
SET verse_start = CAST(bible_verse AS UNSIGNED),
    verse_end = CAST(bible_verse AS UNSIGNED)
WHERE bible_verse REGEXP '^[0-9]+$';

UPDATE recitatives
SET verse_start = CAST(TRIM(SUBSTRING_INDEX(REPLACE(bible_verse, '–', '-'), '-', 1)) AS UNSIGNED),
    verse_end = CAST(TRIM(SUBSTRING_INDEX(REPLACE(bible_verse, '–', '-'), '-', -1)) AS UNSIGNED)
WHERE REPLACE(bible_verse, '–', '-') REGEXP '^[0-9]+ *- *[0-9]+$';
