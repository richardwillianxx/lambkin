import { ImageUp, Move } from "lucide-react";
import { useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { NativeSelect } from "@/components/shared/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BackgroundSheet } from "@/features/recitatives/print/background-sheet";
import {
  fieldLabels,
  fontLabels,
  SHEET_FIELDS,
  type BackgroundConfig,
  type FieldPlacement,
  type FontFamily,
  type SheetField,
} from "@/features/recitatives/print/design-config";
import { SAMPLE_RECITATIVE } from "@/features/recitatives/print/sample-recitative";
import { ColorField } from "@/features/sheet-designs/components/color-field";
import { SheetPreview } from "@/features/sheet-designs/components/sheet-preview";
import { prepareImageUpload } from "@/lib/images/prepare-image";
import { cn } from "@/lib/utils";

const clamp = (value: number, min: number, max: number) =>
  Math.round(Math.min(max, Math.max(min, value)) * 10) / 10;

type Drag = {
  field: SheetField;
  startX: number;
  startY: number;
  origin: FieldPlacement;
  rect: DOMRect;
};

/**
 * Opção B: imagem de fundo pronta (ex.: Canva) + posição de cada campo.
 * Arraste os campos na prévia ou ajuste pelos números.
 */
export function BackgroundEditor({
  value,
  onChange,
  imageUrl,
  onImageChange,
}: {
  value: BackgroundConfig;
  onChange: (next: BackgroundConfig) => void;
  imageUrl: string | null;
  onImageChange: (image: Blob) => void;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [selected, setSelected] = useState<SheetField>("name");
  const [preparing, setPreparing] = useState(false);

  const place = value.fields[selected];

  function setField(field: SheetField, patch: Partial<FieldPlacement>) {
    onChange({
      ...value,
      fields: {
        ...value.fields,
        [field]: { ...value.fields[field], ...patch },
      },
    });
  }

  function startDrag(event: PointerEvent<HTMLSpanElement>, field: SheetField) {
    const rect = sheetRef.current?.getBoundingClientRect();
    if (!rect) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelected(field);
    drag.current = {
      field,
      startX: event.clientX,
      startY: event.clientY,
      origin: value.fields[field],
      rect,
    };
  }

  function moveDrag(event: PointerEvent<HTMLSpanElement>) {
    const current = drag.current;
    if (!current) return;
    const dx = ((event.clientX - current.startX) / current.rect.width) * 100;
    const dy = ((event.clientY - current.startY) / current.rect.height) * 100;
    setField(current.field, {
      x: clamp(current.origin.x + dx, 0, 100),
      y: clamp(current.origin.y + dy, 0, 100),
    });
  }

  function endDrag() {
    drag.current = null;
  }

  /** Setas movem o campo (Shift = passo maior). */
  function nudge(event: KeyboardEvent<HTMLSpanElement>, field: SheetField) {
    const step = event.shiftKey ? 2 : 0.5;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setSelected(field);
    const origin = value.fields[field];
    setField(field, {
      x: clamp(origin.x + move[0], 0, 100),
      y: clamp(origin.y + move[1], 0, 100),
    });
  }

  async function pickImage(file: File | undefined) {
    if (!file) return;
    setPreparing(true);
    try {
      onImageChange(await prepareImageUpload(file));
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setPreparing(false);
    }
  }

  return (
    <div className="space-y-5">
      <FormSection
        title="Imagem de fundo"
        description="Faça a ficha no Canva (ou outro programa) no formato 10,5 × 5,94 cm (o tamanho da ficha de papel), sem os textos preenchidos, e envie como PNG ou JPG."
      >
        <label className="inline-flex">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(event) => {
              void pickImage(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <Button asChild variant="outline" disabled={preparing}>
            <span className="cursor-pointer">
              <ImageUp className="size-4" />
              {imageUrl ? "Trocar imagem" : "Escolher imagem"}
            </span>
          </Button>
        </label>
      </FormSection>

      <div className="bg-background lg:sticky lg:top-0 lg:z-10 lg:-mx-2 lg:px-2 lg:pt-4 lg:pb-3">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
          <Move className="size-4" />
          Arraste cada campo até a linha certa da sua imagem.
        </p>
        <SheetPreview>
          <div ref={sheetRef} className="size-full touch-none select-none">
            <BackgroundSheet
              item={SAMPLE_RECITATIVE}
              config={value}
              imageUrl={imageUrl}
              renderField={(field, text) => (
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Mover ${fieldLabels[field]}`}
                  onPointerDown={(event) => startDrag(event, field)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onKeyDown={(event) => nudge(event, field)}
                  onFocus={() => setSelected(field)}
                  className={cn(
                    "block cursor-move overflow-hidden rounded-[1mm] outline-dashed outline-[0.4mm] focus:outline-solid",
                    selected === field
                      ? "bg-sky-400/15 outline-sky-500"
                      : "outline-neutral-400/80",
                  )}
                >
                  {text || fieldLabels[field]}
                </span>
              )}
            />
          </div>
        </SheetPreview>
      </div>

      <FormSection title="Campo selecionado">
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Campo" htmlFor="field" className="sm:col-span-3">
            <NativeSelect
              id="field"
              value={selected}
              onChange={(event) =>
                setSelected(event.target.value as SheetField)
              }
            >
              {SHEET_FIELDS.map((field) => (
                <option key={field} value={field}>
                  {fieldLabels[field]}
                  {value.fields[field].visible ? "" : " (escondido)"}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <NumberField
            id="field-x"
            label="Da esquerda (%)"
            value={place.x}
            min={0}
            max={100}
            onChange={(x) => setField(selected, { x })}
          />
          <NumberField
            id="field-y"
            label="Do topo (%)"
            value={place.y}
            min={0}
            max={100}
            onChange={(y) => setField(selected, { y })}
          />
          <NumberField
            id="field-width"
            label="Largura (%)"
            value={place.width}
            min={1}
            max={100}
            onChange={(width) => setField(selected, { width })}
          />
          <NumberField
            id="field-size"
            label="Tamanho da letra"
            value={place.fontSize}
            min={6}
            max={36}
            onChange={(fontSize) => setField(selected, { fontSize })}
          />
          <FormField label="Alinhamento" htmlFor="field-align">
            <NativeSelect
              id="field-align"
              value={place.align}
              onChange={(event) =>
                setField(selected, {
                  align: event.target.value as FieldPlacement["align"],
                })
              }
            >
              <option value="left">À esquerda</option>
              <option value="center">No centro</option>
            </NativeSelect>
          </FormField>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input
              type="checkbox"
              checked={place.visible}
              onChange={(event) =>
                setField(selected, { visible: event.target.checked })
              }
              className="size-4 accent-[var(--primary)]"
            />
            Mostrar na ficha
          </label>
        </div>
      </FormSection>

      <FormSection title="Letra">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Fonte" htmlFor="bg-font">
            <NativeSelect
              id="bg-font"
              value={value.fontFamily}
              onChange={(event) =>
                onChange({
                  ...value,
                  fontFamily: event.target.value as FontFamily,
                })
              }
            >
              {Object.entries(fontLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <div className="self-end pb-1">
            <ColorField
              id="bg-color"
              label="Cor do texto"
              value={value.textColor}
              onChange={(textColor) => onChange({ ...value, textColor })}
            />
          </div>
        </div>
      </FormSection>
    </div>
  );
}

function NumberField({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <FormField label={label} htmlFor={id}>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        step={0.5}
        min={min}
        max={max}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(clamp(next, min, max));
        }}
      />
    </FormField>
  );
}
