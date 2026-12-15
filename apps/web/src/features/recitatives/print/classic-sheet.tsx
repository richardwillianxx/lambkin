import type { ReactNode } from "react";

import type { Recitative } from "@/lib/api/types";

import type { DecorationId } from "./decoration-labels";
import { Decoration } from "./decorations";

function Line({
  label,
  children,
  className = "flex-1",
}: {
  label: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className="flex items-end gap-1.5">
      <span className="shrink-0 font-semibold tracking-tight uppercase">
        {label}:
      </span>
      <span
        className={`${className} min-h-[1.4em] border-b border-neutral-500 px-1 leading-tight`}
      >
        {children}
      </span>
    </div>
  );
}

function verses(item: Recitative) {
  if (item.verse_start !== null) {
    return {
      from: String(item.verse_start),
      to:
        item.verse_end !== null && item.verse_end !== item.verse_start
          ? String(item.verse_end)
          : "",
    };
  }
  // Registro antigo com texto livre: tudo no primeiro campo.
  return { from: item.bible_verse, to: "" };
}

/**
 * Ficha clássica, no modelo de papel da Congregação Cristã no Brasil:
 * NOME, LIVRO, CAPÍTULO, VERSOS ... AO ..., APÓS, RECITATIVO PARA O DIA
 * e AUXILIAR.
 */
export function ClassicSheet({
  item,
  decoration,
}: {
  item: Recitative;
  decoration: DecorationId;
}) {
  const [year, month, day] = item.recitative_date.slice(0, 10).split("-");
  const { from, to } = verses(item);

  return (
    <div className="relative flex h-full flex-col justify-center gap-[5mm] bg-white px-[10mm] py-[6mm] font-sans text-[13pt] text-neutral-900">
      <p className="text-[15pt] font-bold tracking-tight uppercase">
        Congregação Cristã no Brasil
      </p>

      <div className="space-y-[3.6mm] pr-[32mm]">
        <Line label="Nome">{item.name}</Line>
        <Line label="Livro">{item.bible_book}</Line>
        <div className="flex items-end gap-3">
          <Line label="Capítulo" className="w-[18mm]">
            {item.bible_chapter}
          </Line>
          <Line label="Versos" className="w-[18mm]">
            {from}
          </Line>
          <Line label="Ao" className="w-[18mm]">
            {to}
          </Line>
        </div>
        <Line label="Após">{item.after_text}</Line>
        <div className="flex items-end gap-1.5">
          <span className="shrink-0 font-semibold tracking-tight uppercase">
            Recitativo para o dia:
          </span>
          <span className="w-[12mm] border-b border-neutral-500 text-center">
            {day}
          </span>
          /
          <span className="w-[12mm] border-b border-neutral-500 text-center">
            {month}
          </span>
          /
          <span className="w-[18mm] border-b border-neutral-500 text-center">
            {year}
          </span>
        </div>
        <Line label="Auxiliar">{item.users.person.full_name}</Line>
      </div>

      <Decoration
        id={decoration}
        className="absolute right-[6mm] bottom-[8mm] size-[30mm]"
      />
    </div>
  );
}
