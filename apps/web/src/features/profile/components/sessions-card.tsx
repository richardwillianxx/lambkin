import { LogOut, Monitor, Smartphone, Tablet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useMySessions,
  useRevokeOtherSessions,
  useRevokeSession,
  type ActiveSession,
} from "@/features/profile/api";
import { formatRelative, pluralize } from "@/lib/format";

function DeviceIcon({ device }: { device: string }) {
  if (/iPhone|Celular/.test(device)) return <Smartphone className="size-5" />;
  if (/iPad|Tablet/.test(device)) return <Tablet className="size-5" />;
  return <Monitor className="size-5" />;
}

/** "Onde você está conectado": sair de um aparelho ou de todos os outros. */
export function SessionsCard() {
  const sessions = useMySessions();
  const revoke = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();
  const [confirmOthers, setConfirmOthers] = useState(false);
  const [target, setTarget] = useState<ActiveSession | null>(null);

  const others = sessions.data?.filter((session) => !session.current) ?? [];

  return (
    <Card className="border-border/80 shadow-[var(--shadow-card)]">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="text-base">Onde você está conectado</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Não reconhece algum aparelho? Saia dele e troque a sua senha.
          </p>
        </div>
        {others.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmOthers(true)}
          >
            <LogOut className="size-4" />
            Sair dos outros
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {sessions.isPending ? (
          <Skeleton className="h-16 rounded-xl" />
        ) : (
          <ul className="divide-y">
            {sessions.data?.map((session) => (
              <li
                key={session.id}
                className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <DeviceIcon device={session.device} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {session.device} · {session.browser}
                    {session.current && (
                      <StatusBadge tone="primary">Este aparelho</StatusBadge>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {session.current
                      ? "Agora"
                      : `Usado ${formatRelative(session.lastUsedAt).toLowerCase()}`}
                    {session.ipAddress ? ` · IP ${session.ipAddress}` : ""}
                  </p>
                </div>
                {!session.current && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setTarget(session)}
                  >
                    Sair
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <ConfirmDialog
        open={confirmOthers}
        onOpenChange={setConfirmOthers}
        title="Sair dos outros aparelhos?"
        description={`Você continua conectado só aqui. ${pluralize(others.length, "aparelho", "aparelhos")} vão pedir login de novo.`}
        confirmLabel="Sair dos outros"
        onConfirm={() =>
          revokeOthers.mutate(undefined, {
            onSuccess: (result) =>
              toast.success(
                `${pluralize(result.revoked, "aparelho desconectado", "aparelhos desconectados")}.`,
              ),
          })
        }
      />
      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && setTarget(null)}
        title="Sair deste aparelho?"
        description={
          target
            ? `${target.device} · ${target.browser} vai pedir login de novo.`
            : ""
        }
        confirmLabel="Sair"
        onConfirm={() =>
          target &&
          revoke.mutate(target.id, {
            onSuccess: () => toast.success("Aparelho desconectado."),
          })
        }
      />
    </Card>
  );
}
