import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMyProfile, useUpdateMyProfile } from "@/features/profile/api";
import { contactSchema, digitsOnly, emptyToNull } from "@/lib/validation";

const schema = contactSchema;
type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;

export function EditProfilePage() {
  const navigate = useNavigate();
  const profile = useMyProfile();
  const update = useUpdateMyProfile();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    const person = profile.data?.person;
    if (!person) return;
    reset({
      email: person.email ?? "",
      whatsapp: person.whatsapp ?? "",
      street: person.street ?? "",
      number: person.number ?? "",
      complement: person.complement ?? "",
      district: person.district ?? "",
      city: person.city ?? "",
      state: person.state ?? "",
      zipCode: person.zipCode ?? "",
    });
  }, [profile.data, reset]);

  if (profile.isPending)
    return (
      <PageContainer size="narrow">
        <DetailSkeleton />
      </PageContainer>
    );
  if (profile.isError)
    return (
      <PageContainer size="narrow">
        <QueryError error={profile.error} />
      </PageContainer>
    );

  const onSubmit = handleSubmit((values) =>
    update.mutate(
      {
        email: emptyToNull(values.email),
        whatsapp: emptyToNull(digitsOnly(values.whatsapp)),
        street: emptyToNull(values.street),
        number: emptyToNull(values.number),
        complement: emptyToNull(values.complement),
        district: emptyToNull(values.district),
        city: emptyToNull(values.city),
        state: emptyToNull(values.state?.toUpperCase()),
        zipCode: emptyToNull(digitsOnly(values.zipCode)),
      },
      {
        onSuccess: () => {
          toast.success("Perfil atualizado.");
          navigate("/profile");
        },
      },
    ),
  );

  return (
    <PageContainer size="narrow">
      <PageHeader
        backTo="/profile"
        title="Editar contatos"
        description="Mantenha pelo menos um e-mail ou WhatsApp para conseguir recuperar sua senha."
      />

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <FormSection title="Contato">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="E-mail"
              htmlFor="email"
              error={errors.email?.message}
            >
              <Input
                id="email"
                type="email"
                autoComplete="email"
                {...register("email")}
              />
            </FormField>
            <FormField
              label="WhatsApp"
              htmlFor="whatsapp"
              hint="DDD + número"
              error={errors.whatsapp?.message}
            >
              <Input
                id="whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="11999999999"
                {...register("whatsapp")}
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection title="Endereço" description="Opcional.">
          <div className="grid gap-5 sm:grid-cols-6">
            <FormField
              label="CEP"
              htmlFor="zipCode"
              className="sm:col-span-2"
              error={errors.zipCode?.message}
            >
              <Input
                id="zipCode"
                inputMode="numeric"
                autoComplete="postal-code"
                {...register("zipCode")}
              />
            </FormField>
            <FormField label="Rua" htmlFor="street" className="sm:col-span-4">
              <Input
                id="street"
                autoComplete="address-line1"
                {...register("street")}
              />
            </FormField>
            <FormField
              label="Número"
              htmlFor="number"
              className="sm:col-span-2"
            >
              <Input id="number" {...register("number")} />
            </FormField>
            <FormField
              label="Complemento"
              htmlFor="complement"
              className="sm:col-span-4"
            >
              <Input id="complement" {...register("complement")} />
            </FormField>
            <FormField
              label="Bairro"
              htmlFor="district"
              className="sm:col-span-3"
            >
              <Input id="district" {...register("district")} />
            </FormField>
            <FormField label="Cidade" htmlFor="city" className="sm:col-span-2">
              <Input
                id="city"
                autoComplete="address-level2"
                {...register("city")}
              />
            </FormField>
            <FormField label="UF" htmlFor="state" error={errors.state?.message}>
              <Input
                id="state"
                maxLength={2}
                className="uppercase"
                {...register("state")}
              />
            </FormField>
          </div>
        </FormSection>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/profile")}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={!isDirty || update.isPending}>
            {update.isPending && (
              <LoaderCircle className="size-4 animate-spin" />
            )}
            Salvar
          </Button>
        </div>
      </form>
    </PageContainer>
  );
}
