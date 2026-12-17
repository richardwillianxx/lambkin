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
  headerAlign: "left",
  fontFamily: "sans",
  textColor: "#171717",
  accentColor: "#171717",
  lineColor: "#737373",
  backgroundColor: "#ffffff",
  border: "none",
  borderColor: "#737373",
  decoration: "rotate",
  decorationPosition: "right",
};

const place = (
  x: number,
  y: number,
  width: number,
  align: TextAlign = "left",
): FieldPlacement => ({ x, y, width, fontSize: 13, align, visible: true });

export const DEFAULT_BACKGROUND: BackgroundConfig = {
  fontFamily: "sans",
  textColor: "#171717",
  fields: {
    name: place(17, 30, 55),
    book: place(17, 41, 55),
    chapter: place(21, 52, 9, "center"),
    verseStart: place(41, 52, 9, "center"),
    verseEnd: place(55, 52, 9, "center"),
    after: place(14, 63, 58),
    day: place(42, 74, 6, "center"),
    month: place(50, 74, 6, "center"),
    year: place(58, 74, 9, "center"),
    assistant: place(19, 85, 53),
  },
};

/** Pilhas de fontes do sistema (imprimem sem baixar nada). */
export const FONT_STACKS: Record<FontFamily, string> = {
  sans: 'ui-sans-serif, system-ui, "Segoe UI", Roboto, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", Times, serif',
  rounded:
    'ui-rounded, "Arial Rounded MT Bold", "Varela Round", "Nunito", system-ui, sans-serif',
  handwriting:
    '"Comic Neue", "Comic Sans MS", "Chalkboard SE", "Segoe Print", cursive',
};

export const fontLabels: Record<FontFamily, string> = {
  sans: "Simples",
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
