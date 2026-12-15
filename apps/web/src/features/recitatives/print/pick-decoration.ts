import { DECORATION_ROTATION, type DecorationId } from "./decoration-labels";

/** Enfeite da ficha na posição `index` (o "variar" troca a cada ficha). */
export function pickDecoration(
  choice: DecorationId | "rotate" | "none",
  index: number,
): DecorationId | null {
  if (choice === "none") return null;
  if (choice === "rotate")
    return DECORATION_ROTATION[index % DECORATION_ROTATION.length];
  return choice;
}
