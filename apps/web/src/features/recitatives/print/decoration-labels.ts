export type DecorationId = "lamb" | "butterfly" | "bee" | "flower";

export const decorationLabels: Record<DecorationId, string> = {
  lamb: "Cordeirinho",
  butterfly: "Borboleta",
  bee: "Abelhinha",
  flower: "Florzinha",
};

/** Ordem do "variar": um enfeite diferente em cada ficha. */
export const DECORATION_ROTATION: DecorationId[] = [
  "lamb",
  "butterfly",
  "bee",
  "flower",
];
