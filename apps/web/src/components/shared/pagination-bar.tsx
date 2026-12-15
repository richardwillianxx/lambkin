import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

/** "25 registros · página 2 de 3" com Anterior/Próxima. */
export function PaginationBar({
  page,
  totalPages,
  total,
  noun = ["registro", "registros"],
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  noun?: [string, string];
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>
        {total} {total === 1 ? noun[0] : noun[1]} · página {page} de{" "}
        {Math.max(1, totalPages)}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" />
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Próxima
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
