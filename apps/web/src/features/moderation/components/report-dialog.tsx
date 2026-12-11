import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  reportReasonLabels,
  useReportContent,
} from "@/features/moderation/api";
import type { ReportReason, ReportTargetType } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const reasons = Object.keys(reportReasonLabels) as ReportReason[];

/** Denunciar publicação ou comentário. Só o admin vê quem denunciou. */
export function ReportDialog({
  targetType,
  targetId,
  open,
  onOpenChange,
}: {
  targetType: ReportTargetType;
  targetId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const report = useReportContent();

  function close(next: boolean) {
    if (!next) {
      setReason(null);
      setDetails("");
    }
    onOpenChange(next);
  }

  function submit() {
    if (!reason) return;
    report.mutate(
      {
        targetType,
        targetId,
        reason,
        details: details.trim() || undefined,
      },
      {
        onSuccess: (response) => {
          toast.success(response.message);
          close(false);
        },
      },
    );
  }

  const what = targetType === "POST" ? "publicação" : "comentário";

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Denunciar {what}</DialogTitle>
          <DialogDescription>
            A administração vai analisar. Quem publicou não fica sabendo quem
            denunciou.
          </DialogDescription>
        </DialogHeader>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">Motivo</legend>
          {reasons.map((value) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors",
                reason === value
                  ? "border-primary/40 bg-primary-soft"
                  : "hover:bg-muted",
              )}
            >
              <input
                type="radio"
                name="report-reason"
                value={value}
                checked={reason === value}
                onChange={() => setReason(value)}
                className="accent-[var(--primary)]"
              />
              {reportReasonLabels[value]}
            </label>
          ))}
        </fieldset>

        <div className="space-y-1.5">
          <label htmlFor="report-details" className="text-sm font-medium">
            Quer explicar?{" "}
            <span className="text-muted-foreground">(opcional)</span>
          </label>
          <Textarea
            id="report-details"
            value={details}
            maxLength={500}
            onChange={(event) => setDetails(event.target.value)}
            rows={3}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={!reason || report.isPending}>
            {report.isPending && (
              <LoaderCircle className="size-4 animate-spin" />
            )}
            Enviar denúncia
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
