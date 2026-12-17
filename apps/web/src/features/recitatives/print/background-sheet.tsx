import type { Recitative } from "@/lib/api/types";

import {
  FONT_STACKS,
  SHEET_FIELDS,
  type BackgroundConfig,
  type SheetField,
} from "./design-config";
import { sheetValues } from "./sheet-values";

/**
 * Ficha com imagem de fundo pronta (ex.: feita no Canva) e os campos
 * escritos por cima, cada um na posição salva no design.
 * Sem imagem (ainda carregando ou não enviada), mostra fundo branco.
 */
export function BackgroundSheet({
  item,
  config,
  imageUrl,
  renderField,
}: {
  item: Recitative;
  config: BackgroundConfig;
  imageUrl: string | null;
  /** Editor: permite trocar o texto do campo (ex.: deixá-lo arrastável). */
  renderField?: (field: SheetField, text: string) => React.ReactNode;
}) {
  const values = sheetValues(item);

  return (
    <div
      className="relative h-full overflow-hidden bg-white"
      style={{
        fontFamily: FONT_STACKS[config.fontFamily],
        color: config.textColor,
      }}
    >
      {imageUrl && (
        <img
          src={imageUrl}
          alt=""
          className="absolute inset-0 size-full object-fill"
          // Imagem corrompida: some (fica o fundo branco), sem ícone quebrado.
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      )}
      {SHEET_FIELDS.map((field) => {
        const place = config.fields[field];
        if (!place.visible && !renderField) return null;
        return (
          <div
            key={field}
            className="absolute leading-[1.15] whitespace-nowrap"
            style={{
              left: `${place.x}%`,
              top: `${place.y}%`,
              width: `${place.width}%`,
              fontSize: `${place.fontSize}pt`,
              textAlign: place.align,
              transform: "translateY(-100%)",
              opacity: place.visible ? 1 : 0.35,
            }}
          >
            {renderField ? (
              renderField(field, values[field])
            ) : (
              <span className="block overflow-hidden">{values[field]}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
