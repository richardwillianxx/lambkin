import type { SheetDesign } from "@/features/sheet-designs/api";
import type { Recitative } from "@/lib/api/types";

import { BackgroundSheet } from "./background-sheet";
import { ClassicSheet } from "./classic-sheet";
import { ConfigurableSheet } from "./configurable-sheet";
import type { DecorationId } from "./decoration-labels";
import { pickDecoration } from "./pick-decoration";

/**
 * Desenha uma ficha no design escolhido: a Clássica (null) ou um design
 * cadastrado. `index` é a posição da ficha na impressão.
 */
export function DesignSheet({
  item,
  design,
  index,
  classicDecoration,
  imageUrl,
}: {
  item: Recitative;
  design: SheetDesign | null;
  index: number;
  /** Escolha de enfeite da tela de impressão (só para a Clássica). */
  classicDecoration: DecorationId | "rotate";
  imageUrl: string | null;
}) {
  if (!design) {
    return (
      <ClassicSheet
        item={item}
        decoration={pickDecoration(classicDecoration, index) ?? "lamb"}
      />
    );
  }

  if (design.kind === "CONFIGURABLE") {
    return (
      <ConfigurableSheet
        item={item}
        config={design.config}
        decoration={pickDecoration(design.config.decoration, index)}
      />
    );
  }

  return (
    <BackgroundSheet item={item} config={design.config} imageUrl={imageUrl} />
  );
}
