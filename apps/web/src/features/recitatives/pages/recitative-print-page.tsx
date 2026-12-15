import { ArrowLeft, Printer } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { NativeSelect } from "@/components/shared/native-select";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRecitatives } from "@/features/recitatives/api";
import {
  decorationLabels,
  type DecorationId,
} from "@/features/recitatives/print/decoration-labels";
import { DesignSheet } from "@/features/recitatives/print/design-sheet";
import {
  useDesignBackgroundUrl,
  useSheetDesigns,
} from "@/features/sheet-designs/api";
import { pluralize, todayDateOnly } from "@/lib/format";
import { cn } from "@/lib/utils";

type DecorationChoice = DecorationId | "rotate";
type Layout = "three" | "one";

/** Valor do seletor de modelo para a ficha Clássica (sempre existe). */
const CLASSIC = "ccb-classic";
const PREFS_KEY = "lambkin.recitative-print";

function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as {
      design?: string;
      decoration?: DecorationChoice;
      layout?: Layout;
    };
  } catch {
    return {};
  }
}

function savePrefs(prefs: object) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Preferência é só conveniência.
  }
}

/**
 * Impressão das fichas de recitativo.
 * ?ids=1,2,3 imprime essas; sem ids, escolhe uma data.
 * "3 por folha" segue o papel original (A4 com linhas de corte).
 */
export function RecitativePrintPage() {
  const [params] = useSearchParams();
  const recitatives = useRecitatives();
  const designs = useSheetDesigns();
  const [prefs] = useState(loadPrefs);
  const [designId, setDesignId] = useState(prefs.design ?? CLASSIC);
  const [decoration, setDecoration] = useState<DecorationChoice>(
    prefs.decoration ?? "rotate",
  );
  const [layout, setLayout] = useState<Layout>(prefs.layout ?? "three");

  const ids = (params.get("ids") ?? "")
    .split(",")
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0);

  const today = todayDateOnly();
  const upcomingDates = [
    ...new Set(
      (recitatives.data ?? [])
        .map((item) => item.recitative_date.slice(0, 10))
        .filter((date) => date >= today),
    ),
  ].sort();
  const [date, setDate] = useState<string>("");
  const selectedDate = date || upcomingDates[0] || today;

  const items = (recitatives.data ?? [])
    .filter((item) =>
      ids.length
        ? ids.includes(item.id)
        : item.recitative_date.slice(0, 10) === selectedDate,
    )
    .sort(
      (a, b) => a.group_number.localeCompare(b.group_number) || a.id - b.id,
    );

  // Design salvo que foi excluído (ou de outra congregação): volta à Clássica.
  const design =
    designs.data?.find((item) => `design:${item.id}` === designId) ?? null;
  const selectValue = design ? designId : CLASSIC;
  const imageUrl = useDesignBackgroundUrl(design);

  function update(next: {
    design?: string;
    decoration?: DecorationChoice;
    layout?: Layout;
  }) {
    if (next.design) setDesignId(next.design);
    if (next.decoration) setDecoration(next.decoration);
    if (next.layout) setLayout(next.layout);
    savePrefs({ design: designId, decoration, layout, ...next });
  }

  // Páginas: 3 fichas por A4 ou 1 por página.
  const perPage = layout === "three" ? 3 : 1;
  const pages: (typeof items)[] = [];
  for (let index = 0; index < items.length; index += perPage) {
    pages.push(items.slice(index, index + perPage));
  }

  return (
    <div className="min-h-screen bg-muted/40 print:min-h-0 print:bg-white">
      <style>{`
        @page { size: A4 portrait; margin: 0; }
        @media print {
          html, body { background: #fff !important; }
          .print-sheet-page { box-shadow: none !important; margin: 0 !important; }
        }
      `}</style>

      <div className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-end gap-3 px-4 py-3">
          <Button asChild variant="ghost" size="sm">
            <Link
              to={ids.length === 1 ? `/recitatives/${ids[0]}` : "/recitatives"}
            >
              <ArrowLeft className="size-4" />
              Voltar
            </Link>
          </Button>

          {!ids.length && (
            <label className="space-y-1 text-xs font-medium">
              Data
              <Input
                type="date"
                value={selectedDate}
                onChange={(event) => setDate(event.target.value)}
                className="h-9"
              />
            </label>
          )}

          <label className="space-y-1 text-xs font-medium">
            Modelo
            <NativeSelect
              value={selectValue}
              onChange={(event) => update({ design: event.target.value })}
              className="h-9"
            >
              <option value={CLASSIC}>Clássica</option>
              {designs.data?.map((item) => (
                <option key={item.id} value={`design:${item.id}`}>
                  {item.name}
                </option>
              ))}
            </NativeSelect>
          </label>

          {!design && (
            <label className="space-y-1 text-xs font-medium">
              Enfeite
              <NativeSelect
                value={decoration}
                onChange={(event) =>
                  update({ decoration: event.target.value as DecorationChoice })
                }
                className="h-9"
              >
                <option value="rotate">Variar (um em cada ficha)</option>
                {Object.entries(decorationLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            </label>
          )}

          <label className="space-y-1 text-xs font-medium">
            Folha
            <NativeSelect
              value={layout}
              onChange={(event) =>
                update({ layout: event.target.value as Layout })
              }
              className="h-9"
            >
              <option value="three">3 fichas por folha (para recortar)</option>
              <option value="one">1 ficha por folha</option>
            </NativeSelect>
          </label>

          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              {pluralize(items.length, "ficha", "fichas")}
            </span>
            <Button
              onClick={() => window.print()}
              disabled={items.length === 0}
            >
              <Printer className="size-4" />
              Imprimir
            </Button>
          </div>
        </div>
        <p className="mx-auto max-w-5xl px-4 pb-2 text-xs text-muted-foreground">
          Dica: na janela de impressão, escolha "Salvar como PDF" para guardar
          ou mandar no grupo.
        </p>
      </div>

      {recitatives.isPending ? (
        <div className="mx-auto max-w-3xl p-6">
          <DetailSkeleton />
        </div>
      ) : recitatives.isError ? (
        <div className="mx-auto max-w-3xl p-6">
          <QueryError
            error={recitatives.error}
            onRetry={() => recitatives.refetch()}
          />
        </div>
      ) : items.length === 0 ? (
        <p className="mx-auto max-w-3xl p-10 text-center text-muted-foreground">
          Nenhum recitativo {ids.length ? "encontrado" : "nesta data"}.
        </p>
      ) : (
        <div className="py-6 print:py-0 print:[&>*]:shadow-none">
          {pages.map((page, pageIndex) => (
            <div
              key={pageIndex}
              className={cn(
                "print-sheet-page mx-auto mb-6 flex h-[297mm] w-[210mm] flex-col overflow-hidden bg-white shadow-[var(--shadow-card)] print:mb-0",
                pageIndex < pages.length - 1 && "print:break-after-page",
              )}
            >
              {page.map((item, index) => {
                const position = pageIndex * perPage + index;
                return (
                  <div
                    key={item.id}
                    className={cn(
                      layout === "three" ? "h-1/3" : "h-[99mm]",
                      layout === "three" &&
                        index < 2 &&
                        "border-b-2 border-dashed border-neutral-300",
                    )}
                  >
                    <DesignSheet
                      item={item}
                      design={design}
                      index={position}
                      classicDecoration={decoration}
                      imageUrl={imageUrl}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
