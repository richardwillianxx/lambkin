import { ArrowLeft, Printer } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { NativeSelect } from "@/components/shared/native-select";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRecitatives } from "@/features/recitatives/api";
import {
  CARD_HEIGHT_MM,
  CARD_WIDTH_MM,
  CARDS_PER_PAGE,
} from "@/features/recitatives/print/card-size";
import { DesignSheet } from "@/features/recitatives/print/design-sheet";
import {
  useDesignBackgroundUrl,
  useSheetDesigns,
} from "@/features/sheet-designs/api";
import { pluralize, todayDateOnly } from "@/lib/format";
import { cn } from "@/lib/utils";

/** "paper": 10 por A4 (2 × 5), igual ao papel. "large": 2 por A4, ampliadas. */
type Layout = "paper" | "large";

/** Valor do seletor de modelo para a ficha Clássica (sempre existe). */
const CLASSIC = "ccb-classic";
const PREFS_KEY = "lambkin.recitative-print";

function loadPrefs() {
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as {
      design?: string;
      layout?: string;
    };
    return {
      design: prefs.design,
      layout: (prefs.layout === "large" ? "large" : "paper") as Layout,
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
 * "10 por folha" é o papel original: A4 em 2 colunas × 5 linhas, cada
 * ficha com 105 × 59,4 mm, com linhas finas para recortar.
 */
export function RecitativePrintPage() {
  const [params] = useSearchParams();
  const recitatives = useRecitatives();
  const designs = useSheetDesigns();
  const [prefs] = useState(loadPrefs);
  const [designId, setDesignId] = useState(prefs.design ?? CLASSIC);
  const [layout, setLayout] = useState<Layout>(prefs.layout ?? "paper");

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

  function update(next: { design?: string; layout?: Layout }) {
    if (next.design) setDesignId(next.design);
    if (next.layout) setLayout(next.layout);
    savePrefs({ design: designId, layout, ...next });
  }

  // Páginas: 10 fichas por A4 (2 × 5) ou 2 ampliadas (o dobro do tamanho).
  const scale = layout === "paper" ? 1 : 2;
  const perPage = layout === "paper" ? CARDS_PER_PAGE : 2;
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

          <label className="space-y-1 text-xs font-medium">
            Folha
            <NativeSelect
              value={layout}
              onChange={(event) =>
                update({ layout: event.target.value as Layout })
              }
              className="h-9"
            >
              <option value="paper">10 por folha (igual ao papel)</option>
              <option value="large">2 por folha (ampliadas)</option>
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
                "print-sheet-page mx-auto mb-6 flex h-[297mm] w-[210mm] flex-wrap content-start overflow-hidden bg-white shadow-[var(--shadow-card)] print:mb-0",
                pageIndex < pages.length - 1 && "print:break-after-page",
              )}
            >
              {page.map((item, index) => {
                const position = pageIndex * perPage + index;
                return (
                  <div
                    key={item.id}
                    data-card
                    className="relative overflow-hidden outline-[0.2mm] -outline-offset-[0.1mm] outline-neutral-300 outline-dashed"
                    style={{
                      width: `${CARD_WIDTH_MM * scale}mm`,
                      height: `${CARD_HEIGHT_MM * scale}mm`,
                    }}
                  >
                    <div
                      className="origin-top-left"
                      style={{
                        width: `${CARD_WIDTH_MM}mm`,
                        height: `${CARD_HEIGHT_MM}mm`,
                        transform: scale === 1 ? undefined : `scale(${scale})`,
                      }}
                    >
                      <DesignSheet
                        item={item}
                        design={design}
                        index={position}
                        imageUrl={imageUrl}
                      />
                    </div>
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
