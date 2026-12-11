import { FileSpreadsheet, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { apiDownload, getErrorMessage } from "@/lib/api/client";

/** Botão "Exportar planilha" (só aparece para quem pode exportar). */
export function ExportButton({
  path,
  query,
  label = "Exportar planilha",
}: {
  path: string;
  query?: Record<string, string | number | undefined>;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      await apiDownload(path, { query }, "planilha.xlsx");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="outline" onClick={run} disabled={busy}>
      {busy ? (
        <LoaderCircle className="size-4 animate-spin" />
      ) : (
        <FileSpreadsheet className="size-4" />
      )}
      {label}
    </Button>
  );
}
