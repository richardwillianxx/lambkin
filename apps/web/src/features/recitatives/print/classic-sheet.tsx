import type { Recitative } from "@/lib/api/types";

import { CardBody } from "./card-body";
import { PAPER_LOOK } from "./card-look";
import { sheetValues } from "./sheet-values";

/**
 * Ficha Clássica: igual à de papel da Congregação Cristã no Brasil
 * (105 × 59,4 mm, Arial, sem enfeite), já preenchida.
 */
export function ClassicSheet({ item }: { item: Recitative }) {
  return (
    <div className="h-full bg-white px-[5mm] py-[4mm]">
      <CardBody values={sheetValues(item)} look={PAPER_LOOK} />
    </div>
  );
}
