import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, LoaderCircle, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/shared/empty-state";
import { FormField } from "@/components/shared/form-field";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  useCongregations,
  useSaveCongregation,
} from "@/features/congregations/api";
import type { Congregation } from "@/lib/api/types";
import { digitsOnly, emptyToNull } from "@/lib/validation";

const schema = z.object({
  name: z.string().trim().min(3, "Informe o nome.").max(150),
  street: z.string().trim().max(150).optional(),
  number: z.string().trim().max(20).optional(),
  district: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
  state: z
    .string()
    .trim()
    .refine((v) => !v || /^[a-zA-Z]{2}$/.test(v), "Sigla com 2 letras.")
    .optional(),
  zipCode: z
    .string()
    .trim()
    .refine(
      (v) => !v || /^\d{8}$/.test(v.replace(/\D/g, "")),
      "CEP com 8 dígitos.",
    )
    .optional(),
});

export function CongregationsPage() {
  const congregations = useCongregations();
  const [editing, setEditing] = useState<Congregation | "new" | null>(null);
  const save = useSaveCongregation();

  return (
    <PageContainer size="wide">
      <PageHeader
        backTo="/admin"
        backLabel="Administração"
        title="Congregações"
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus className="size-4" />
            Nova congregação
          </Button>
        }
      />

      {congregations.isPending ? (
        <ListSkeleton />
      ) : congregations.isError ? (
        <QueryError
          error={congregations.error}
          onRetry={() => congregations.refetch()}
        />
      ) : congregations.data.length === 0 ? (
        <EmptyState
          title="Nenhuma congregação"
          description="Cadastre a primeira congregação."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {congregations.data.map((item) => (
            <Card
              key={item.id}
              className="border-border/80 py-0 shadow-[var(--shadow-card)]"
            >
              <CardContent className="flex items-start gap-4 p-5">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <Building2 className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {[item.city, item.state].filter(Boolean).join(" - ") ||
                      "Endereço não informado"}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <StatusBadge
                      tone={item.status === "A" ? "success" : "danger"}
                    >
                      {item.status === "A" ? "Ativa" : "Inativa"}
                    </StatusBadge>
                    {item._count && (
                      <StatusBadge>{item._count.people} pessoa(s)</StatusBadge>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Editar ${item.name}`}
                    onClick={() => setEditing(item)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                </div>
              </CardContent>
              <div className="border-t px-5 py-2">
                <button
                  type="button"
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                  onClick={() =>
                    save.mutate(
                      { id: item.id, status: item.status === "A" ? "I" : "A" },
                      {
                        onSuccess: () =>
                          toast.success(
                            item.status === "A"
                              ? "Congregação inativada."
                              : "Congregação reativada.",
                          ),
                      },
                    )
                  }
                >
                  {item.status === "A" ? "Inativar" : "Reativar"}
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {editing && (
        <CongregationDialog
          congregation={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </PageContainer>
  );
}

function CongregationDialog({
  congregation,
  onClose,
}: {
  congregation: Congregation | null;
  onClose: () => void;
}) {
  const save = useSaveCongregation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: congregation?.name ?? "",
      street: congregation?.street ?? "",
      number: congregation?.number ?? "",
      district: congregation?.district ?? "",
      city: congregation?.city ?? "",
      state: congregation?.state ?? "",
      zipCode: congregation?.zip_code ?? "",
    },
  });

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      {
        id: congregation?.id,
        name: values.name,
        street: emptyToNull(values.street),
        number: emptyToNull(values.number),
        district: emptyToNull(values.district),
        city: emptyToNull(values.city),
        state: emptyToNull(values.state?.toUpperCase()),
        zipCode: emptyToNull(digitsOnly(values.zipCode)),
      },
      {
        onSuccess: () => {
          toast.success(
            congregation ? "Congregação atualizada." : "Congregação criada.",
          );
          onClose();
        },
      },
    ),
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {congregation ? "Editar congregação" : "Nova congregação"}
          </DialogTitle>
          <DialogDescription>O endereço é opcional.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={onSubmit}
          noValidate
          className="grid gap-4 sm:grid-cols-6"
        >
          <FormField
            label="Nome"
            htmlFor="c-name"
            required
            error={errors.name?.message}
            className="sm:col-span-6"
          >
            <Input id="c-name" {...register("name")} />
          </FormField>
          <FormField label="Rua" htmlFor="c-street" className="sm:col-span-4">
            <Input id="c-street" {...register("street")} />
          </FormField>
          <FormField
            label="Número"
            htmlFor="c-number"
            className="sm:col-span-2"
          >
            <Input id="c-number" {...register("number")} />
          </FormField>
          <FormField
            label="Bairro"
            htmlFor="c-district"
            className="sm:col-span-3"
          >
            <Input id="c-district" {...register("district")} />
          </FormField>
          <FormField
            label="CEP"
            htmlFor="c-zip"
            className="sm:col-span-3"
            error={errors.zipCode?.message}
          >
            <Input id="c-zip" inputMode="numeric" {...register("zipCode")} />
          </FormField>
          <FormField label="Cidade" htmlFor="c-city" className="sm:col-span-4">
            <Input id="c-city" {...register("city")} />
          </FormField>
          <FormField
            label="UF"
            htmlFor="c-state"
            className="sm:col-span-2"
            error={errors.state?.message}
          >
            <Input
              id="c-state"
              maxLength={2}
              className="uppercase"
              {...register("state")}
            />
          </FormField>
          <DialogFooter className="sm:col-span-6">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && (
                <LoaderCircle className="size-4 animate-spin" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
