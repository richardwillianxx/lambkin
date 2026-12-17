/**
 * Tamanho da ficha de papel da CCB: A4 dividido em 2 colunas × 5 linhas.
 * 210 / 2 = 105 mm de largura; 297 / 5 = 59,4 mm de altura.
 */
export const CARD_WIDTH_MM = 105;
export const CARD_HEIGHT_MM = 59.4;
export const CARDS_PER_ROW = 2;
export const CARDS_PER_COLUMN = 5;
export const CARDS_PER_PAGE = CARDS_PER_ROW * CARDS_PER_COLUMN;

/** Milímetros para pixels CSS (96 por polegada). */
export const mmToPx = (mm: number) => (mm * 96) / 25.4;
