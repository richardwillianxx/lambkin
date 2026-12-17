import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";

import type { SheetField } from "./design-config";

import type { CardLook } from "./card-look";

/** Espaço em branco com linha embaixo, com o valor escrito em cima. */
function Blank({
  value,
  className,
  look,
  center = false,
  field,
}: {
  value: string;
  className: string;
  look: CardLook;
  center?: boolean;
  field: SheetField;
}) {
  return (
    <span
      data-field={field}
      className={cn(
        "block h-[1.25em] overflow-hidden border-b-[0.25mm] px-[0.6mm] leading-[1.25em] whitespace-nowrap normal-case",
        center && "text-center",
        className,
      )}
      style={{ borderColor: look.lineColor, color: look.textColor }}
    >
      {value}
    </span>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <span className="shrink-0 leading-[1.25em]">{children}</span>;
}

/**
 * Conteúdo da ficha, linha por linha como no papel:
 *
 *        CONGREGAÇÃO CRISTÃ NO BRASIL
 *   NOME:_______________________________
 *   LIVRO:______________________________
 *   CAPÍTULO:_____VERSOS:_____AO________
 *   APÓS:_______________________________
 *   RECITATIVO PARA O DIA:____/____/______
 *   AUXILIAR:___________________________
 *
 * `headerStart`/`headerEnd` são as fotos ao lado do cabeçalho; `rowsStart`/
 * `rowsEnd`, as colunas de foto ou enfeite ao lado das linhas (designs).
 */
export function CardBody({
  values,
  look,
  headerStart,
  headerEnd,
  rowsStart,
  rowsEnd,
  compactHeader = false,
  className,
  style,
}: {
  values: Record<SheetField, string>;
  look: CardLook;
  headerStart?: ReactNode;
  headerEnd?: ReactNode;
  /** Colunas ao lado das linhas (foto ou enfeite), abaixo do cabeçalho. */
  rowsStart?: ReactNode;
  rowsEnd?: ReactNode;
  /** Cabeçalho um pouco menor (quando divide espaço com fotos). */
  compactHeader?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const blank = { look };
  // 7 faixas iguais (cabeçalho + 6 linhas), como no papel.
  const row = "col-start-2 flex items-end self-end";
  const side = "row-start-2 row-end-8 flex min-h-0 flex-col justify-end";

  return (
    <div
      className={cn(
        "grid h-full grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-7 text-[9.5pt] uppercase",
        className,
      )}
      style={{ fontFamily: look.fontFamily, color: look.labelColor, ...style }}
    >
      <div className="col-span-3 flex items-center gap-[1.5mm] self-center">
        {headerStart}
        <p
          className={cn(
            "min-w-0 flex-1 leading-tight font-bold whitespace-nowrap",
            compactHeader ? "text-[9pt]" : "text-[10.5pt]",
            look.headerAlign === "center" && "text-center",
          )}
        >
          {look.headerText}
        </p>
        {headerEnd}
      </div>

      {rowsStart && (
        <div className={cn(side, "col-start-1 mr-[2.5mm]")}>{rowsStart}</div>
      )}
      {rowsEnd && (
        <div className={cn(side, "col-start-3 ml-[2.5mm]")}>{rowsEnd}</div>
      )}

      <div className={row}>
        <Label>Nome:</Label>
        <Blank field="name" value={values.name} className="flex-1" {...blank} />
      </div>
      <div className={row}>
        <Label>Livro:</Label>
        <Blank field="book" value={values.book} className="flex-1" {...blank} />
      </div>
      <div className={row}>
        <Label>Capítulo:</Label>
        <Blank
          field="chapter"
          value={values.chapter}
          className="w-[13mm]"
          center
          {...blank}
        />
        <Label>Versos:</Label>
        <Blank
          field="verseStart"
          value={values.verseStart}
          className="w-[12mm]"
          center
          {...blank}
        />
        <Label>&nbsp;Ao&nbsp;</Label>
        <Blank
          field="verseEnd"
          value={values.verseEnd}
          className="w-[12mm]"
          center
          {...blank}
        />
      </div>
      <div className={row}>
        <Label>Após:</Label>
        <Blank
          field="after"
          value={values.after}
          className="flex-1"
          {...blank}
        />
      </div>
      <div className={row}>
        <Label>Recitativo para o dia:</Label>
        <Blank
          field="day"
          value={values.day}
          className="w-[8mm]"
          center
          {...blank}
        />
        <Label>/</Label>
        <Blank
          field="month"
          value={values.month}
          className="w-[8mm]"
          center
          {...blank}
        />
        <Label>/</Label>
        <Blank
          field="year"
          value={values.year}
          className="w-[12mm]"
          center
          {...blank}
        />
      </div>
      <div className={row}>
        <Label>Auxiliar:</Label>
        <Blank
          field="assistant"
          value={values.assistant}
          className="flex-1"
          {...blank}
        />
      </div>
    </div>
  );
}
