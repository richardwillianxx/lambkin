import type { ComponentType } from "react";

import type { Recitative } from "@/lib/api/types";

import { ClassicSheet } from "./classic-sheet";
import type { DecorationId } from "./decoration-labels";

export type SheetDesign = {
  id: string;
  name: string;
  description: string;
  Component: ComponentType<{ item: Recitative; decoration: DecorationId }>;
};

/**
 * Modelos de ficha disponíveis. Para criar um novo design, faça um
 * componente como o ClassicSheet e acrescente aqui: ele aparece na tela de
 * impressão automaticamente.
 */
export const sheetDesigns: SheetDesign[] = [
  {
    id: "ccb-classic",
    name: "Clássica",
    description: "Modelo de papel da Congregação Cristã no Brasil.",
    Component: ClassicSheet,
  },
];
