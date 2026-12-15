import { NotFoundPage } from "@/app/pages/not-found-page";
import { toast } from "sonner";
import { ArrowLeft, Edit3, XCircle } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { mockRecitatives } from "@/mocks/visual-flows";

export function RecitativeDetailsPage() {
  const { recitativeId } = useParams();
  const item = mockRecitatives.find(
    (entry) => String(entry.id) === recitativeId,
  );
  if (!item) return <NotFoundPage />;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-6 lg:py-10">
      <Button asChild variant="ghost" className="-ml-3 mb-5 gap-2">
        <Link to="/recitatives">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <div className="flex justify-between gap-5">
        <div>
          <Badge variant="secondary">{item.status}</Badge>

          <h1 className="mt-3 text-3xl font-semibold">{item.person}</h1>

          <p className="mt-2 text-muted-foreground">{item.passage}</p>
        </div>

        <Button asChild variant="outline" className="gap-2">
          <Link to={`/recitatives/${recitativeId}/edit`}>
            <Edit3 className="size-4" />
            Editar
          </Link>
        </Button>
      </div>

      <Card className="mt-8">
        <CardContent className="grid gap-5 p-6 sm:grid-cols-2">
          <Info label="Data" value={item.date} />
          <Info label="Conjunto" value={item.group} />
          <Info label="Congregação" value={item.congregation} />
          <Info label="Auxiliar" value={item.assistant} />
          <Info label="Gênero" value={item.gender} />
          <Info label="Após" value={item.after ?? "Não informado"} />
        </CardContent>
      </Card>

      <div className="mt-5">
        <ConfirmDialog
          title="Cancelar recitativo?"
          onConfirm={() =>
            toast.success("Cancelamento do recitativo simulado.")
          }
          description="Este recitativo deixará de aparecer entre os próximos agendamentos."
          confirmLabel="Cancelar recitativo"
          destructive
          trigger={
            <Button variant="outline" className="gap-2 text-destructive">
              <XCircle className="size-4" />
              Cancelar recitativo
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
