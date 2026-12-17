import { FONT_STACKS } from "./design-config";

export type CardLook = {
  fontFamily: string;
  /** Texto preenchido (nome, livro...). */
  textColor: string;
  /** Rótulos (NOME:, LIVRO:...) e cabeçalho. */
  labelColor: string;
  lineColor: string;
  headerText: string;
  headerAlign: "left" | "center";
};

/** A ficha de papel: Arial, tudo em preto, cabeçalho centralizado. */
export const PAPER_LOOK: CardLook = {
  fontFamily: FONT_STACKS.sans,
  textColor: "#000000",
  labelColor: "#000000",
  lineColor: "#000000",
  headerText: "Congregação Cristã no Brasil",
  headerAlign: "center",
};
