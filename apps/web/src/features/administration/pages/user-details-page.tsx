import { mockUsers } from "@/mocks/admin";
import { NotFoundPage } from "@/app/pages/not-found-page";
import { toast } from "sonner";
import { ArrowLeft, Edit3, KeyRound, Power } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { mockUserDetail } from "@/mocks/visual-flows";

export function UserDetailsPage() {
  const { userId } = useParams();
  const preview = mockUsers.find((item) => String(item.id) === userId);
  if (!preview) return <NotFoundPage />;
  const user = { ...mockUserDetail, ...preview, person: preview.name };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-6 lg:py-10">
      <Button asChild variant="ghost" className="-ml-3 mb-5 gap-2">
        <Link to="/admin/users">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <div className="flex justify-between gap-5">
        <div>
          <Badge className="bg-primary-soft text-primary">{user.status}</Badge>

          <h1 className="mt-3 text-3xl font-semibold">{user.person}</h1>

          <p className="mt-1 text-muted-foreground">@{user.username}</p>
        </div>

        <Button asChild variant="outline" className="gap-2">
          <Link to={`/admin/users/${userId}/edit`}>
            <Edit3 className="size-4" />
            Editar
          </Link>
        </Button>
      </div>

      <Card className="mt-8">
        <CardContent className="grid gap-5 p-6 sm:grid-cols-2">
          <Info label="Função" value={user.role} />
          <Info label="Status" value={user.status} />
          <Info label="Congregação" value={user.congregation} />
          <Info label="Último acesso" value={user.lastAccess} />
        </CardContent>
      </Card>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button
          onClick={() =>
            toast.success("Redefinição de acesso solicitada (simulação).")
          }
          variant="outline"
          className="gap-2"
        >
          <KeyRound className="size-4" />
          Redefinir acesso
        </Button>

        <ConfirmDialog
          title="Inativar usuário?"
          onConfirm={() => toast.success("Inativação da conta simulada.")}
          description="Esta conta não poderá acessar o Lambkin até ser reativada."
          confirmLabel="Inativar"
          destructive
          trigger={
            <Button variant="outline" className="gap-2 text-destructive">
              <Power className="size-4" />
              Inativar conta
            </Button>
          }
        />
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}
