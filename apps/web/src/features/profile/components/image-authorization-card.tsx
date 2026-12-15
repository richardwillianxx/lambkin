import { Camera, ShieldCheck, ShieldOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  IMAGE_TERMS_VERSION,
  useAuthorizeImage,
  useMyDependents,
  useRevokeImage,
} from "@/features/profile/api";
import type { ImageAuthorizationStatus, MyProfile } from "@/lib/api/types";
import { formatDate, relationshipLabels } from "@/lib/format";

const TERMS_TEXT =
  "Autorizo o uso da imagem (fotos e vídeos) em publicações internas do Lambkin, visíveis apenas para membros da comunidade. Posso revogar esta autorização a qualquer momento.";

type Target = {
  personId: number;
  name: string;
  status: ImageAuthorizationStatus;
};

export function ImageAuthorizationCard({ profile }: { profile: MyProfile }) {
  const dependents = useMyDependents();
  const authorize = useAuthorizeImage();
  const revoke = useRevokeImage();
  const [pending, setPending] = useState<Target | null>(null);

  const rows: (Target & {
    detail: string;
    acceptedAt: string | null;
    canChange: boolean;
  })[] = [
    {
      personId: profile.person.id,
      name: "Você",
      status: profile.imageAuthorization.status,
      acceptedAt: profile.imageAuthorization.acceptedAt,
      detail: profile.person.preferredName,
      canChange: profile.imageAuthorization.canAuthorizeSelf,
    },
    ...(dependents.data ?? []).map((dependent) => ({
      personId: dependent.personId,
      name: dependent.preferredName,
      status: dependent.imageAuthorization.status,
      acceptedAt: dependent.imageAuthorization.acceptedAt,
      detail: `${relationshipLabels[dependent.relationship]} · ${dependent.age} anos`,
      canChange: dependent.canGuardianAuthorize,
    })),
  ];

  return (
    <Card className="border-border/80 shadow-[var(--shadow-card)]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Camera className="size-4 text-primary" />
          Uso de imagem
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          A partir de 12 anos, cada pessoa autoriza o uso da própria imagem.
          Para menores de 12, a autorização é do responsável.
        </p>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {rows.map((row) => (
            <li
              key={row.personId}
              className="flex flex-wrap items-center gap-3 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{row.name}</p>
                <p className="text-xs text-muted-foreground">
                  {row.detail}
                  {row.acceptedAt && ` · desde ${formatDate(row.acceptedAt)}`}
                </p>
              </div>
              <StatusBadge
                tone={row.status === "AUTHORIZED" ? "success" : "neutral"}
              >
                {row.status === "AUTHORIZED" ? "Autorizado" : "Não autorizado"}
              </StatusBadge>
              {row.canChange ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPending(row)}
                >
                  {row.status === "AUTHORIZED" ? (
                    <>
                      <ShieldOff className="size-4" />
                      Revogar
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="size-4" />
                      Autorizar
                    </>
                  )}
                </Button>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {row.personId === profile.person.id
                    ? "Feito pelo responsável"
                    : "A própria pessoa decide"}
                </span>
              )}
            </li>
          ))}
        </ul>
      </CardContent>

      {pending && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setPending(null)}
          title={
            pending.status === "AUTHORIZED"
              ? "Revogar autorização?"
              : "Autorizar uso de imagem?"
          }
          description={
            pending.status === "AUTHORIZED"
              ? "Novas publicações não devem usar a imagem desta pessoa."
              : `${TERMS_TEXT} (Termo ${IMAGE_TERMS_VERSION})`
          }
          confirmLabel={
            pending.status === "AUTHORIZED" ? "Revogar" : "Autorizo"
          }
          destructive={pending.status === "AUTHORIZED"}
          onConfirm={() => {
            const mutation =
              pending.status === "AUTHORIZED" ? revoke : authorize;
            mutation.mutate(pending.personId, {
              onSuccess: () => toast.success("Autorização atualizada."),
            });
          }}
        />
      )}
    </Card>
  );
}
