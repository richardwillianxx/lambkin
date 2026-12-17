/**
 * Configuração dos designs de ficha (espelha apps/api/src/sheet-designs/
 * design-config.ts: mesmos nomes, opções e padrões).
 */

export type DesignKind = "CONFIGURABLE" | "BACKGROUND";
export type FontFamily = "sans" | "serif" | "rounded" | "handwriting";
export type BorderStyle = "none" | "solid" | "double" | "dashed" | "rounded";
export type DecorationChoice =
  "none" | "rotate" | "lamb" | "butterfly" | "bee" | "flower";
export type TextAlign = "left" | "center";
export type PhotoPosition =
  | "none"
  | "left"
  | "right"
  | "header-left"
  | "header-right"
  | "header-both"
  | "watermark";
export type PhotoShape = "square" | "rounded" | "circle";

export const SHEET_FIELDS = [
  "name",
  "book",
  "chapter",
  "verseStart",
  "verseEnd",
  "after",
  "day",
  "month",
  "year",
  "assistant",
] as const;
export type SheetField = (typeof SHEET_FIELDS)[number];

export type ConfigurableConfig = {
  headerText: string;
  headerAlign: TextAlign;
  fontFamily: FontFamily;
  textColor: string;
  accentColor: string;
  lineColor: string;
  backgroundColor: string;
  border: BorderStyle;
  borderColor: string;
  decoration: DecorationChoice;
  decorationPosition: "left" | "right";
  photoPosition: PhotoPosition;
  photoShape: PhotoShape;
};

export type FieldPlacement = {
  /** Começo do campo, em % da largura da ficha. */
  x: number;
  /** Linha onde o texto se apoia, em % da altura da ficha. */
  y: number;
  /** Largura máxima, em % da largura da ficha. */
  width: number;
  /** Tamanho da letra, em pontos. */
  fontSize: number;
  align: TextAlign;
  visible: boolean;
};

export type BackgroundConfig = {
  fontFamily: FontFamily;
  textColor: string;
  fields: Record<SheetField, FieldPlacement>;
};

export const DEFAULT_CONFIGURABLE: ConfigurableConfig = {
  headerText: "Congregação Cristã no Brasil",
  headerAlign: "center",
  fontFamily: "sans",
  textColor: "#000000",
  accentColor: "#000000",
  lineColor: "#000000",
  backgroundColor: "#ffffff",
  border: "none",
  borderColor: "#737373",
  decoration: "none",
  decorationPosition: "right",
  photoPosition: "none",
  photoShape: "rounded",
};

const place = (
  x: number,
  y: number,
  width: number,
  align: TextAlign = "left",
): FieldPlacement => ({ x, y, width, fontSize: 9.5, align, visible: true });

export const DEFAULT_BACKGROUND: BackgroundConfig = {
  fontFamily: "sans",
  textColor: "#171717",
  fields: {
    name: place(15.2, 30.8, 80),
    book: place(15.2, 43, 80),
    chapter: place(21.6, 55.5, 12.4, "center"),
    verseStart: place(48.2, 55.5, 11.4, "center"),
    verseEnd: place(66, 55.5, 11.4, "center"),
    after: place(14.5, 67.8, 80.7),
    day: place(43, 80.2, 7.6, "center"),
    month: place(51.5, 80.2, 7.6, "center"),
    year: place(60.1, 80.2, 11.4, "center"),
    assistant: place(20.2, 92.6, 75.1),
  },
};

/** Pilhas de fontes do sistema (imprimem sem baixar nada). */
export const FONT_STACKS: Record<FontFamily, string> = {
  sans: 'Arial, "Liberation Sans", Helvetica, sans-serif',
  serif: 'Georgia, "Times New Roman", Times, serif',
  rounded:
    'ui-rounded, "Arial Rounded MT Bold", "Varela Round", "Nunito", system-ui, sans-serif',
  handwriting:
    '"Comic Neue", "Comic Sans MS", "Chalkboard SE", "Segoe Print", cursive',
};

export const fontLabels: Record<FontFamily, string> = {
  sans: "Simples (Arial, como no papel)",
  serif: "Clássica (com serifa)",
  rounded: "Arredondada",
  handwriting: "Escrita à mão",
};

export const borderLabels: Record<BorderStyle, string> = {
  none: "Sem borda",
  solid: "Linha",
  double: "Linha dupla",
  dashed: "Tracejada",
  rounded: "Cantos arredondados",
};

export const decorationChoiceLabels: Record<DecorationChoice, string> = {
  rotate: "Variar (um em cada ficha)",
  lamb: "Cordeirinho",
  butterfly: "Borboleta",
  bee: "Abelhinha",
  flower: "Florzinha",
  none: "Sem enfeite",
};

export const photoPositionLabels: Record<PhotoPosition, string> = {
  none: "Sem foto",
  "header-left": "Ao lado do cabeçalho (esquerda)",
  "header-right": "Ao lado do cabeçalho (direita)",
  "header-both": "Dos dois lados do cabeçalho",
  left: "Coluna à esquerda",
  right: "Coluna à direita",
  watermark: "Marca d'água (clarinha, atrás do texto)",
};

export const photoShapeLabels: Record<PhotoShape, string> = {
  rounded: "Cantos arredondados",
  square: "Quadrada",
  circle: "Redonda",
};

export const fieldLabels: Record<SheetField, string> = {
  name: "Nome",
  book: "Livro",
  chapter: "Capítulo",
  verseStart: "Verso (do)",
  verseEnd: "Verso (ao)",
  after: "Após",
  day: "Dia",
  month: "Mês",
  year: "Ano",
  assistant: "Auxiliar",
};
