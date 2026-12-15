import type { Prisma } from '../../generated/prisma/client';

export const authUserInclude = {
  person: {
    include: {
      congregations: {
        select: { id: true, name: true },
      },
    },
  },
} satisfies Prisma.usersInclude;

export type AuthUserRecord = Prisma.usersGetPayload<{
  include: typeof authUserInclude;
}>;

export function formatDateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}

/** Formato do usuário logado retornado por login, refresh e /auth/me. */
export function buildAuthUserResponse(user: AuthUserRecord) {
  return {
    id: user.id,
    personId: user.person_id,
    username: user.username,
    isSystemAdmin: user.is_system_admin,
    preferredName: user.person.preferred_name,
    fullName: user.person.full_name,
    role: user.person.role,
    gender: user.person.gender,
    birthDate: formatDateOnly(user.person.birth_date),
    congregation: user.person.congregations,
  };
}

export type AuthUserResponse = ReturnType<typeof buildAuthUserResponse>;
