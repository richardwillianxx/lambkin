import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { NativeSelect } from "@/components/shared/native-select";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCongregations } from "@/features/congregations/api";
import { usePerson, useSavePerson } from "@/features/people/api";
import { genderLabels, roleLabels } from "@/lib/format";
import { contactSchema, digitsOnly, emptyToNull } from "@/lib/validation";

const schema = contactSchema.extend({
  fullName: z.string().trim().min(3, "Informe o nome completo.").max(180),
  preferredName: z
    .string()
    .trim()
    .min(2, "Informe como a pessoa é chamada.")
    .max(80),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data de nascimento."),
  gender: z.enum(["MALE", "FEMALE"], { message: "Selecione o gênero." }),
  role: z.enum(["MINISTRY", "ASSISTANT", "GUARDIAN", "LAMB"]),
  congregationId: z.coerce.number().int().min(1, "Selecione a congregação."),
  notes: z.string().trim().max(2000).optional(),
});

type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;

function PersonForm({ personId }: { personId?: number }) {
  const navigate = useNavigate();
  const person = usePerson(personId ?? Number.NaN);
  const congregations = useCongregations();
  const save = useSavePerson();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      role: "LAMB",
      gender: undefined,
      congregationId: "" as unknown as number,
    },
  });

  useEffect(() => {
    const data = person.data;
    if (!data) return;
    reset({
      fullName: data.full_name,
      preferredName: data.preferred_name,
      birthDate: data.birth_date,
      gender: data.gender,
      role: data.role,
      congregationId: data.congregation_id,
      email: data.email ?? "",
      whatsapp: data.whatsapp ?? "",
      street: data.street ?? "",
      number: data.number ?? "",
      complement: data.complement ?? "",
      district: data.district ?? "",
      city: data.city ?? "",
      state: data.state ?? "",
      zipCode: data.zip_code ?? "",
      notes: data.notes ?? "",
    });
  }, [person.data, reset]);

  if (personId && person.isPending) return <DetailSkeleton />;
  if (personId && person.isError) return <QueryError error={person.error} />;

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      {
        id: personId,
        fullName: values.fullName,
        preferredName: values.preferredName,
        birthDate: values.birthDate,
        gender: values.gender,
        role: values.role,
        congregationId: values.congregationId,
        email: emptyToNull(values.email),
        whatsapp: emptyToNull(digitsOnly(values.whatsapp)),
        street: emptyToNull(values.street),
        number: emptyToNull(values.number),
        complement: emptyToNull(values.complement),
        district: emptyToNull(values.district),
        city: emptyToNull(values.city),
        state: emptyToNull(values.state?.toUpperCase()),
        zipCode: emptyToNull(digitsOnly(values.zipCode)),
        notes: emptyToNull(values.notes),
      },
      {
        onSuccess: (saved) => {
          toast.success(
            personId ? "Cadastro atualizado." : "Pessoa cadastrada.",
          );
          navigate(`/admin/people/${saved.id}`, { replace: true });
        },
      },
    ),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormSection title="Identificação">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Nome completo"
            htmlFor="fullName"
            required
            error={errors.fullName?.message}
            className="sm:col-span-2"
          >
            <Input id="fullName" {...register("fullName")} />
          </FormField>
          <FormField
            label="Como prefere ser chamado"
            htmlFor="preferredName"
            required
            hint="Precisa ser único. Aparece no feed e no ranking."
            error={errors.preferredName?.message}
          >
            <Input id="preferredName" {...register("preferredName")} />
          </FormField>
          <FormField
            label="Data de nascimento"
            htmlFor="birthDate"
            required
            error={errors.birthDate?.message}
          >
            <Input id="birthDate" type="date" {...register("birthDate")} />
          </FormField>
          <FormField
            label="Gênero"
            htmlFor="gender"
            required
            error={errors.gender?.message}
          >
            <NativeSelect id="gender" {...register("gender")} defaultValue="">
              <option value="" disabled>
                Selecione
              </option>
              {Object.entries(genderLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Função" htmlFor="role" required>
            <NativeSelect id="role" {...register("role")}>
              {Object.entries(roleLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Congregação"
            htmlFor="congregationId"
            required
            error={errors.congregationId?.message}
            className="sm:col-span-2"
          >
            <NativeSelect id="congregationId" {...register("congregationId")}>
              <option value="">Selecione</option>
              {congregations.data
                ?.filter((item) => item.status === "A")
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
            </NativeSelect>
          </FormField>
        </div>
      </FormSection>

      <FormSection
        title="Contato"
        description="Para criar conta, a pessoa (ou o responsável, se menor de 12) precisa de e-mail ou WhatsApp."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="E-mail"
            htmlFor="email"
            error={errors.email?.message}
          >
            <Input id="email" type="email" {...register("email")} />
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
            <Input id="zipCode" inputMode="numeric" {...register("zipCode")} />
          </FormField>
          <FormField label="Rua" htmlFor="street" className="sm:col-span-4">
            <Input id="street" {...register("street")} />
          </FormField>
          <FormField label="Número" htmlFor="number" className="sm:col-span-2">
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
            <Input id="city" {...register("city")} />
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

      <FormSection title="Observações">
        <Textarea aria-label="Observações" rows={3} {...register("notes")} />
      </FormSection>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => navigate(-1)}>
          Cancelar
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <LoaderCircle className="size-4 animate-spin" />}
          Salvar
        </Button>
      </div>
    </form>
  );
}

export function NewPersonPage() {
  return (
    <PageContainer>
      <PageHeader
        backTo="/admin/people"
        backLabel="Pessoas"
        title="Nova pessoa"
        description="Depois de salvar, você pode criar a conta de acesso e vincular responsáveis."
      />
      <PersonForm />
    </PageContainer>
  );
}

export function EditPersonPage() {
  const personId = Number(useParams().personId);
  return (
    <PageContainer>
      <PageHeader backTo={`/admin/people/${personId}`} title="Editar pessoa" />
      <PersonForm personId={personId} />
    </PageContainer>
  );
}
