import type { CSSProperties, ReactNode } from "react";

import type { Recitative } from "@/lib/api/types";
import { cn } from "@/lib/utils";

import type { DecorationId } from "./decoration-labels";
import { Decoration } from "./decorations";
import { FONT_STACKS, type ConfigurableConfig } from "./design-config";
import { sheetValues } from "./sheet-values";

function Line({
  label,
  children,
  className = "flex-1",
  labelColor,
  lineColor,
}: {
  label: string;
  children?: ReactNode;
  className?: string;
  labelColor: string;
  lineColor: string;
}) {
  return (
    <div className="flex items-end gap-1.5">
      <span
        className="shrink-0 font-semibold tracking-tight uppercase"
        style={{ color: labelColor }}
      >
        {label}:
      </span>
      <span
        className={`${className} min-h-[1.4em] border-b px-1 leading-tight`}
        style={{ borderColor: lineColor }}
      >
        {children}
      </span>
    </div>
  );
}

const borderStyles: Record<ConfigurableConfig["border"], CSSProperties> = {
  none: {},
  solid: { borderWidth: "0.6mm", borderStyle: "solid" },
  double: { borderWidth: "1.4mm", borderStyle: "double" },
  dashed: { borderWidth: "0.6mm", borderStyle: "dashed" },
  rounded: { borderWidth: "0.6mm", borderStyle: "solid", borderRadius: "6mm" },
};

/**
 * Ficha com o mesmo conteúdo da clássica, mas com cores, fonte, borda,
 * cabeçalho e enfeite escolhidos na tela "Designs de ficha".
 * `decoration` já vem resolvido (o "variar" é decidido por quem imprime).
 */
export function ConfigurableSheet({
  item,
  config,
  decoration,
}: {
  item: Recitative;
  config: ConfigurableConfig;
  decoration: DecorationId | null;
}) {
  const values = sheetValues(item);
  const line = { labelColor: config.accentColor, lineColor: config.lineColor };
  const decorationLeft = config.decorationPosition === "left";

  return (
    <div
      className="relative h-full p-[3mm]"
      style={{ backgroundColor: config.backgroundColor }}
    >
      <div
        className={cn(
          "relative flex h-full flex-col justify-center gap-[5mm] py-[4mm] text-[13pt]",
          decorationLeft ? "pr-[8mm] pl-[40mm]" : "pr-[40mm] pl-[8mm]",
        )}
        style={{
          fontFamily: FONT_STACKS[config.fontFamily],
          color: config.textColor,
          borderColor: config.borderColor,
          ...borderStyles[config.border],
        }}
      >
        {config.headerText && (
          <p
            className={cn(
              "text-[15pt] font-bold tracking-tight uppercase",
              config.headerAlign === "center" && "text-center",
            )}
            style={{ color: config.accentColor }}
          >
            {config.headerText}
          </p>
        )}

        <div className="space-y-[3.6mm]">
          <Line label="Nome" {...line}>
            {values.name}
          </Line>
          <Line label="Livro" {...line}>
            {values.book}
          </Line>
          <div className="flex items-end gap-3">
            <Line label="Capítulo" className="w-[18mm]" {...line}>
              {values.chapter}
            </Line>
            <Line label="Versos" className="w-[18mm]" {...line}>
              {values.verseStart}
            </Line>
            <Line label="Ao" className="w-[18mm]" {...line}>
              {values.verseEnd}
            </Line>
          </div>
          <Line label="Após" {...line}>
            {values.after}
          </Line>
          <div className="flex items-end gap-1.5">
            <span
              className="shrink-0 font-semibold tracking-tight uppercase"
              style={{ color: config.accentColor }}
            >
              Recitativo para o dia:
            </span>
            {[
              [values.day, "w-[12mm]"],
              [values.month, "w-[12mm]"],
              [values.year, "w-[18mm]"],
            ].map(([value, width], index) => (
              <span key={index} className="flex items-end gap-1.5">
                {index > 0 && "/"}
                <span
                  className={cn(width, "border-b text-center")}
                  style={{ borderColor: config.lineColor }}
                >
                  {value}
                </span>
              </span>
            ))}
          </div>
          <Line label="Auxiliar" {...line}>
            {values.assistant}
          </Line>
        </div>

        {decoration && (
          <Decoration
            id={decoration}
            className={cn(
              "absolute bottom-[5mm] size-[30mm]",
              decorationLeft ? "left-[5mm]" : "right-[5mm]",
            )}
          />
        )}
      </div>
    </div>
  );
}
