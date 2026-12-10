import { z } from "zod";

export function emptyToNull(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function digitsOnly(value: string | null | undefined) {
  return value ? value.replace(/\D/g, "") : value;
}

const optionalText = (max: number) => z.string().trim().max(max).optional();

/** Contato + endereço (perfil próprio e cadastro de pessoa). */
export const contactSchema = z.object({
  email: z
    .string()
    .trim()
    .max(254)
    .refine(
      (value) => !value || z.email().safeParse(value).success,
      "E-mail inválido.",
    )
    .optional(),
  whatsapp: z
    .string()
    .trim()
    .refine(
      (value) => !value || /^\+?\d{10,15}$/.test(value.replace(/[\s()-]/g, "")),
      "Use DDD + número, só dígitos.",
    )
    .optional(),
  street: optionalText(150),
  number: optionalText(20),
  complement: optionalText(100),
  district: optionalText(100),
  city: optionalText(100),
  state: z
    .string()
    .trim()
    .refine(
      (value) => !value || /^[a-zA-Z]{2}$/.test(value),
      "Use a sigla com 2 letras.",
    )
    .optional(),
  zipCode: z
    .string()
    .trim()
    .refine(
      (value) => !value || /^\d{8}$/.test(value.replace(/\D/g, "")),
      "CEP com 8 dígitos.",
    )
    .optional(),
});
