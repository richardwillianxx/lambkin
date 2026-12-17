import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import {
  CARD_HEIGHT_MM,
  CARD_WIDTH_MM,
  mmToPx,
} from "@/features/recitatives/print/card-size";
import { cn } from "@/lib/utils";

/** Ficha de 105 × 59,4 mm (1/10 de A4) em pixels CSS. */
const SHEET_WIDTH_PX = mmToPx(CARD_WIDTH_MM);
const SHEET_HEIGHT_PX = mmToPx(CARD_HEIGHT_MM);

/**
 * Mostra a ficha no tamanho real (em mm), reduzida para caber na largura
 * disponível. Assim a prévia é igual à impressão.
 */
export function SheetPreview({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(entry.contentRect.width / SHEET_WIDTH_PX);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("w-full", className)}
      style={{ height: SHEET_HEIGHT_PX * scale }}
    >
      <div
        className="origin-top-left overflow-hidden rounded-sm bg-white text-neutral-900 shadow-[var(--shadow-card)] ring-1 ring-black/5"
        style={{
          width: `${CARD_WIDTH_MM}mm`,
          height: `${CARD_HEIGHT_MM}mm`,
          transform: `scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
