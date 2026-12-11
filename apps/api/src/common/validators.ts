import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';

/**
 * Data de nascimento no formato AAAA-MM-DD, real (sem 31/02),
 * a partir de 1900 e nunca no futuro.
 */
export function IsBirthDate(options?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isBirthDate',
      target: object.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string') return false;
          const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
          if (!match) return false;

          const [year, month, day] = match.slice(1).map(Number);
          const date = new Date(Date.UTC(year, month - 1, day));

          return (
            date.getUTCFullYear() === year &&
            date.getUTCMonth() === month - 1 &&
            date.getUTCDate() === day &&
            year >= 1900 &&
            date.getTime() <= Date.now()
          );
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} deve ser uma data válida (AAAA-MM-DD), entre 1900 e hoje.`;
        },
      },
    });
  };
}

/** WhatsApp: DDD + número, só dígitos (opcionalmente com + no início). */
export const WHATSAPP_PATTERN = /^\+?\d{10,15}$/;

/** CEP: 8 dígitos. */
export const ZIP_CODE_PATTERN = /^\d{8}$/;

/** UF: 2 letras. */
export const STATE_PATTERN = /^[A-Za-z]{2}$/;
