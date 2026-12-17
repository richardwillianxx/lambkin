import type { SheetDesign } from "@/features/sheet-designs/api";
import type { Recitative } from "@/lib/api/types";

import { BackgroundSheet } from "./background-sheet";
import { ClassicSheet } from "./classic-sheet";
import { ConfigurableSheet } from "./configurable-sheet";
import { pickDecoration } from "./pick-decoration";

/**
 * Desenha uma ficha no design escolhido: a Clássica (null) ou um design
 * cadastrado. `index` é a posição da ficha na impressão.
 */
export function DesignSheet({
  item,
  design,
  index,
  imageUrl,
}: {
  item: Recitative;
  design: SheetDesign | null;
  index: number;
  /** Imagem do design: fundo inteiro ou a foto do lugar escolhido. */
  imageUrl: string | null;
}) {
  if (!design) {
    return <ClassicSheet item={item} />;
  }

  if (design.kind === "CONFIGURABLE") {
    return (
      <ConfigurableSheet
        item={item}
        config={design.config}
        decoration={pickDecoration(design.config.decoration, index)}
        photoUrl={imageUrl}
      />
    );
  }

  return (
    <BackgroundSheet item={item} config={design.config} imageUrl={imageUrl} />
  );
}
