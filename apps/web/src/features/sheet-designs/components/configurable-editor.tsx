import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { NativeSelect } from "@/components/shared/native-select";
import { Input } from "@/components/ui/input";
import { ConfigurableSheet } from "@/features/recitatives/print/configurable-sheet";
import { pickDecoration } from "@/features/recitatives/print/pick-decoration";
import {
  borderLabels,
  decorationChoiceLabels,
  fontLabels,
  type BorderStyle,
  type ConfigurableConfig,
  type DecorationChoice,
  type FontFamily,
} from "@/features/recitatives/print/design-config";
import { SAMPLE_RECITATIVE } from "@/features/recitatives/print/sample-recitative";
import { ColorField } from "@/features/sheet-designs/components/color-field";
import { SheetPreview } from "@/features/sheet-designs/components/sheet-preview";

/** Opção A: escolhe cores, fonte, borda, cabeçalho e enfeite. */
export function ConfigurableEditor({
  value,
  onChange,
}: {
  value: ConfigurableConfig;
  onChange: (next: ConfigurableConfig) => void;
}) {
  const set = <K extends keyof ConfigurableConfig>(
    key: K,
    next: ConfigurableConfig[K],
  ) => onChange({ ...value, [key]: next });

  return (
    <div className="space-y-5">
      <div className="bg-background lg:sticky lg:top-0 lg:z-10 lg:-mx-2 lg:px-2 lg:pt-4 lg:pb-3">
        <p className="mb-2 text-sm font-medium text-muted-foreground">
          Prévia (com um recitativo de exemplo)
        </p>
        <SheetPreview>
          <ConfigurableSheet
            item={SAMPLE_RECITATIVE}
            config={value}
            decoration={pickDecoration(value.decoration, 0)}
          />
        </SheetPreview>
      </div>

      <FormSection title="Cabeçalho e letra">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Texto do cabeçalho"
            htmlFor="header-text"
            hint="Deixe vazio para não ter cabeçalho."
            className="sm:col-span-2"
          >
            <Input
              id="header-text"
              maxLength={80}
              value={value.headerText}
              onChange={(event) => set("headerText", event.target.value)}
            />
          </FormField>
          <FormField label="Posição do cabeçalho" htmlFor="header-align">
            <NativeSelect
              id="header-align"
              value={value.headerAlign}
              onChange={(event) =>
                set(
                  "headerAlign",
                  event.target.value as ConfigurableConfig["headerAlign"],
                )
              }
            >
              <option value="left">À esquerda</option>
              <option value="center">No centro</option>
            </NativeSelect>
          </FormField>
          <FormField label="Letra" htmlFor="font-family">
            <NativeSelect
              id="font-family"
              value={value.fontFamily}
              onChange={(event) =>
                set("fontFamily", event.target.value as FontFamily)
              }
            >
              {Object.entries(fontLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Cores">
        <div className="grid gap-4 sm:grid-cols-2">
          <ColorField
            id="color-text"
            label="Texto preenchido"
            value={value.textColor}
            onChange={(color) => set("textColor", color)}
          />
          <ColorField
            id="color-accent"
            label="Cabeçalho e rótulos"
            value={value.accentColor}
            onChange={(color) => set("accentColor", color)}
          />
          <ColorField
            id="color-line"
            label="Linhas"
            value={value.lineColor}
            onChange={(color) => set("lineColor", color)}
          />
          <ColorField
            id="color-background"
            label="Fundo"
            value={value.backgroundColor}
            onChange={(color) => set("backgroundColor", color)}
          />
        </div>
      </FormSection>

      <FormSection title="Borda e enfeite">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Borda" htmlFor="border">
            <NativeSelect
              id="border"
              value={value.border}
              onChange={(event) =>
                set("border", event.target.value as BorderStyle)
              }
            >
              {Object.entries(borderLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          {value.border !== "none" && (
            <div className="self-end pb-1">
              <ColorField
                id="color-border"
                label="Cor da borda"
                value={value.borderColor}
                onChange={(color) => set("borderColor", color)}
              />
            </div>
          )}
          <FormField label="Enfeite" htmlFor="decoration">
            <NativeSelect
              id="decoration"
              value={value.decoration}
              onChange={(event) =>
                set("decoration", event.target.value as DecorationChoice)
              }
            >
              {Object.entries(decorationChoiceLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          {value.decoration !== "none" && (
            <FormField label="Lado do enfeite" htmlFor="decoration-side">
              <NativeSelect
                id="decoration-side"
                value={value.decorationPosition}
                onChange={(event) =>
                  set(
                    "decorationPosition",
                    event.target
                      .value as ConfigurableConfig["decorationPosition"],
                  )
                }
              >
                <option value="right">Direita</option>
                <option value="left">Esquerda</option>
              </NativeSelect>
            </FormField>
          )}
        </div>
      </FormSection>
    </div>
  );
}
