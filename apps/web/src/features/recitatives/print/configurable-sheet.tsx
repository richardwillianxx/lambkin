import type { CSSProperties, ReactNode } from "react";

import type { Recitative } from "@/lib/api/types";
import { cn } from "@/lib/utils";

import { CardBody } from "./card-body";
import type { DecorationId } from "./decoration-labels";
import { Decoration } from "./decorations";
import {
  FONT_STACKS,
  type ConfigurableConfig,
  type PhotoShape,
} from "./design-config";
import { sheetValues } from "./sheet-values";

const borderStyles: Record<ConfigurableConfig["border"], CSSProperties> = {
  none: {},
  solid: { borderWidth: "0.4mm", borderStyle: "solid" },
  double: { borderWidth: "1mm", borderStyle: "double" },
  dashed: { borderWidth: "0.4mm", borderStyle: "dashed" },
  rounded: { borderWidth: "0.4mm", borderStyle: "solid", borderRadius: "3mm" },
};

const shapeClass: Record<PhotoShape, string> = {
  square: "",
  rounded: "rounded-[1.5mm]",
  circle: "rounded-full",
};

function Photo({
  url,
  shape,
  className,
}: {
  url: string | null;
  shape: PhotoShape;
  className: string;
}) {
  return url ? (
    <img
      src={url}
      alt=""
      className={cn("object-cover", shapeClass[shape], className)}
      onError={(event) => {
        event.currentTarget.style.visibility = "hidden";
      }}
    />
  ) : (
    // Sem foto ainda: um lugar marcado, para ver onde ela vai.
    <span
      className={cn(
        "block border-[0.3mm] border-dashed border-neutral-300 bg-neutral-50",
        shapeClass[shape],
        className,
      )}
    />
  );
}

/**
 * Ficha personalizada: a mesma ficha de papel (mesmas linhas e tamanho),
 * com cores, letra, borda, enfeite e uma foto no lugar escolhido.
 * `decoration` já vem resolvido (o "variar" é decidido por quem imprime).
 */
export function ConfigurableSheet({
  item,
  config,
  decoration,
  photoUrl,
}: {
  item: Recitative;
  config: ConfigurableConfig;
  decoration: DecorationId | null;
  photoUrl: string | null;
}) {
  const photo = config.photoPosition;
  const photoProps = { url: photoUrl, shape: config.photoShape };
  const headerPhoto = (
    <Photo {...photoProps} className="size-[7.5mm] shrink-0" />
  );

  // Colunas laterais: foto (esquerda/direita) e/ou enfeite.
  const side = (where: "left" | "right") => {
    const parts: ReactNode[] = [];
    if (photo === where) {
      parts.push(
        <Photo key="photo" {...photoProps} className="min-h-0 w-full flex-1" />,
      );
    }
    if (decoration && config.decorationPosition === where) {
      parts.push(
        <Decoration
          key="decoration"
          id={decoration}
          className="size-[12mm] shrink-0 self-center"
        />,
      );
    }
    if (!parts.length) return null;
    return (
      <div
        className={cn(
          "flex h-full flex-col justify-end gap-[1.5mm]",
          photo === where ? "w-[22mm]" : "w-[12mm]",
        )}
      >
        {parts}
      </div>
    );
  };

  return (
    <div
      className="relative h-full overflow-hidden p-[1.6mm]"
      style={{ backgroundColor: config.backgroundColor }}
    >
      {photo === "watermark" && (
        <Photo
          {...photoProps}
          className="pointer-events-none absolute top-1/2 left-1/2 h-[44mm] w-[60mm] -translate-x-1/2 -translate-y-1/2 opacity-[0.16]"
        />
      )}
      <div
        className="relative h-full px-[3.4mm] py-[2.4mm]"
        style={{
          borderColor: config.borderColor,
          ...borderStyles[config.border],
        }}
      >
        <CardBody
          values={sheetValues(item)}
          look={{
            fontFamily: FONT_STACKS[config.fontFamily],
            textColor: config.textColor,
            labelColor: config.accentColor,
            lineColor: config.lineColor,
            headerText: config.headerText,
            headerAlign: config.headerAlign,
          }}
          headerStart={
            photo === "header-left" || photo === "header-both"
              ? headerPhoto
              : undefined
          }
          headerEnd={
            photo === "header-right" || photo === "header-both"
              ? headerPhoto
              : undefined
          }
          compactHeader={photo.startsWith("header-")}
          rowsStart={side("left")}
          rowsEnd={side("right")}
        />
      </div>
    </div>
  );
}
