import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../admin-audit/audit.service';
import { formatDateOnly } from '../auth/auth-user';
import { AuthService } from '../auth/auth.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { VerificationChannel } from '../auth/auth.types';
import { calculateAge, SELF_CONSENT_MIN_AGE } from '../common/age';
import { clampLimit, paged } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { LinkGuardianDto } from './dto/guardian.dto';
import {
  CreatePersonDto,
  ListPeopleQueryDto,
  UpdatePersonDto,
} from './dto/person.dto';
import {
  CreateUserDto,
  ListUsersQueryDto,
  MarkVerifiedDto,
  ResetUserPasswordDto,
  UpdateUserDto,
} from './dto/user.dto';

const accountSummarySelect = {
  id: true,
  username: true,
  is_system_admin: true,
  email_verified_at: true,
  whatsapp_verified_at: true,
  status: true,
  created_at: true,
} as const;

function normalizeOptional(value: string | null | undefined) {
  if (value === undefined) return undefined;
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Igual a normalizeOptional, em maiúsculas (UF). */
function upperOptional(value: string | null | undefined) {
  const normalized = normalizeOptional(value);
  return typeof normalized === 'string' ? normalized.toUpperCase() : normalized;
}

@Injectable()
export class PeopleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly audit: AuditService,
  ) {}

  // ----------------------------------------------------------------
  // Pessoas
  // ----------------------------------------------------------------

  async createPerson(admin: AuthenticatedUser, dto: CreatePersonDto) {
    await this.ensureActiveCongregation(dto.congregationId);

    const data = {
      preferredName: dto.preferredName.trim(),
      email: normalizeOptional(dto.email),
      whatsapp: normalizeOptional(dto.whatsapp),
    };

    await this.ensureUniquePersonFields(data);

    const person = await this.prisma.people.create({
      data: {
        congregation_id: dto.congregationId,
        role: dto.role,
        gender: dto.gender,
        full_name: dto.fullName.trim(),
        preferred_name: data.preferredName,
        birth_date: new Date(dto.birthDate),
        email: data.email ?? null,
        whatsapp: data.whatsapp ?? null,
        street: normalizeOptional(dto.street) ?? null,
        number: normalizeOptional(dto.number) ?? null,
        complement: normalizeOptional(dto.complement) ?? null,
        district: normalizeOptional(dto.district) ?? null,
        city: normalizeOptional(dto.city) ?? null,
        state: upperOptional(dto.state) ?? null,
        zip_code: normalizeOptional(dto.zipCode) ?? null,
        notes: normalizeOptional(dto.notes) ?? null,
      },
    });

    await this.audit.log({
      userId: admin.sub,
      action: 'PERSON_CREATE',
      entityType: 'person',
      entityId: person.id,
      metadata: { role: person.role, congregationId: person.congregation_id },
    });

    return person;
  }

  async findAll(query: ListPeopleQueryDto = {}) {
    const search = query.search?.trim();

    const where: Prisma.peopleWhereInput = {
      ...(query.congregationId
        ? { congregation_id: query.congregationId }
        : {}),
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { full_name: { contains: search } },
              { preferred_name: { contains: search } },
              { email: { contains: search } },
              { userAccount: { username: { contains: search } } },
            ],
          }
        : {}),
    };

    const limit = clampLimit(query.limit);
    const page = query.page;

    const [people, total] = await Promise.all([
      this.prisma.people.findMany({
        where,
        include: {
          congregations: { select: { id: true, name: true } },
          userAccount: { select: accountSummarySelect },
          image_authorizations_image_authorizations_person_idTopeople: {
            select: { status: true, accepted_at: true },
          },
        },
        orderBy: [{ full_name: 'asc' }, { id: 'asc' }],
        ...(page ? { skip: (page - 1) * limit, take: limit } : {}),
      }),
      page ? this.prisma.people.count({ where }) : Promise.resolve(0),
    ]);

    const items = people.map((person) => {
      const {
        userAccount,
        image_authorizations_image_authorizations_person_idTopeople: auth,
        ...rest
      } = person;

      return {
        ...rest,
        birth_date: formatDateOnly(person.birth_date),
        age: calculateAge(person.birth_date),
        account: userAccount,
        imageAuthorization: {
          status: auth?.status === 'A' ? 'AUTHORIZED' : 'NOT_AUTHORIZED',
          acceptedAt: auth?.status === 'A' ? auth.accepted_at : null,
        },
      };
    });

    return page ? paged(items, total, page, limit) : items;
  }

  async findOne(id: number) {
    const person = await this.prisma.people.findUnique({
      where: { id },
      include: {
        congregations: { select: { id: true, name: true } },
        image_authorizations_image_authorizations_person_idTopeople: {
          include: {
            people_image_authorizations_authorized_by_person_idTopeople: {
              select: { id: true, full_name: true, preferred_name: true },
            },
          },
        },
      },
    });

    if (!person) {
      throw new NotFoundException('Pessoa não encontrada.');
    }

    const account = await this.prisma.users.findUnique({
      where: { person_id: id },
      select: accountSummarySelect,
    });

    const personSummary = {
      id: true,
      full_name: true,
      preferred_name: true,
      birth_date: true,
      status: true,
    } as const;

    const guardians = await this.prisma.person_guardians.findMany({
      where: { child_person_id: id, status: 'A' },
      include: {
        people_person_guardians_guardian_person_idTopeople: {
          select: personSummary,
        },
      },
    });

    const dependents = await this.prisma.person_guardians.findMany({
      where: { guardian_person_id: id, status: 'A' },
      include: {
        people_person_guardians_child_person_idTopeople: {
          select: personSummary,
        },
      },
    });

    const {
      image_authorizations_image_authorizations_person_idTopeople: auth,
      ...rest
    } = person;

    return {
      ...rest,
      birth_date: formatDateOnly(person.birth_date),
      age: calculateAge(person.birth_date),
      account,
      guardians: guardians.map((link) => ({
        id: link.id,
        child_person_id: link.child_person_id,
        guardian_person_id: link.guardian_person_id,
        relationship: link.relationship,
        status: link.status,
        guardian: link.people_person_guardians_guardian_person_idTopeople,
      })),
      dependents: dependents.map((link) => ({
        id: link.id,
        child_person_id: link.child_person_id,
        relationship: link.relationship,
        child: link.people_person_guardians_child_person_idTopeople,
      })),
      imageAuthorization: {
        status: auth?.status === 'A' ? 'AUTHORIZED' : 'NOT_AUTHORIZED',
        acceptedAt: auth?.status === 'A' ? auth.accepted_at : null,
        termsVersion: auth?.status === 'A' ? auth.terms_version : null,
        authorizedBy:
          auth?.status === 'A'
            ? auth.people_image_authorizations_authorized_by_person_idTopeople
            : null,
        requiresGuardian:
          calculateAge(person.birth_date) < SELF_CONSENT_MIN_AGE,
      },
    };
  }

  async updatePerson(
    admin: AuthenticatedUser,
    id: number,
    dto: UpdatePersonDto,
  ) {
    await this.ensurePersonExists(id);

    // O admin não pode inativar o próprio cadastro (perderia o acesso e
    // poderia deixar o sistema sem nenhum administrador ativo).
    if (dto.status === 'I' && id === admin.personId) {
      throw new BadRequestException(
        'Você não pode inativar o seu próprio cadastro.',
      );
    }

    if (dto.congregationId !== undefined) {
      await this.ensureActiveCongregation(dto.congregationId);
    }

    const data = {
      preferredName: dto.preferredName?.trim(),
      email: normalizeOptional(dto.email),
      whatsapp: normalizeOptional(dto.whatsapp),
    };

    await this.ensureUniquePersonFields(data, id);

    const person = await this.prisma.people.update({
      where: { id },
      data: {
        congregation_id: dto.congregationId,
        role: dto.role,
        gender: dto.gender,
        full_name: dto.fullName?.trim(),
        preferred_name: data.preferredName,
        birth_date: dto.birthDate ? new Date(dto.birthDate) : undefined,
        email: data.email,
        whatsapp: data.whatsapp,
        street: normalizeOptional(dto.street),
        number: normalizeOptional(dto.number),
        complement: normalizeOptional(dto.complement),
        district: normalizeOptional(dto.district),
        city: normalizeOptional(dto.city),
        state: upperOptional(dto.state),
        zip_code: normalizeOptional(dto.zipCode),
        notes: normalizeOptional(dto.notes),
        status: dto.status,
      },
    });

    // Pessoa inativada não pode continuar logada.
    if (dto.status === 'I') {
      const account = await this.prisma.users.findUnique({
        where: { person_id: id },
      });
      if (account) {
        await this.authService.revokeSessions(account.id);
      }
    }

    await this.audit.log({
      userId: admin.sub,
      action: 'PERSON_UPDATE',
      entityType: 'person',
      entityId: id,
      metadata: { fields: Object.keys(dto) },
    });

    return person;
  }

  // ----------------------------------------------------------------
  // Contas
  // ----------------------------------------------------------------

  async findAllAccounts(query: ListUsersQueryDto = {}) {
    const search = query.search?.trim();
    const limit = clampLimit(query.limit);
    const page = query.page;

    const where: Prisma.usersWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { username: { contains: search } },
              { person: { full_name: { contains: search } } },
              { person: { preferred_name: { contains: search } } },
            ],
          }
        : {}),
    };

    const [accounts, total] = await Promise.all([
      this.prisma.users.findMany({
        where,
        ...(page ? { skip: (page - 1) * limit, take: limit } : {}),
        select: {
          ...accountSummarySelect,
          person_id: true,
          person: {
            select: {
              id: true,
              full_name: true,
              preferred_name: true,
              role: true,
              status: true,
              congregations: { select: { id: true, name: true } },
            },
          },
          user_sessions: {
            select: { updated_at: true },
            orderBy: { updated_at: 'desc' },
            take: 1,
          },
        },
        orderBy: [{ username: 'asc' }, { id: 'asc' }],
      }),
      page ? this.prisma.users.count({ where }) : Promise.resolve(0),
    ]);

    const items = accounts.map(({ user_sessions, ...account }) => ({
      ...account,
      lastSeenAt: user_sessions[0]?.updated_at ?? null,
    }));

    return page ? paged(items, total, page, limit) : items;
  }

  async createAccount(
    admin: AuthenticatedUser,
    personId: number,
    dto: CreateUserDto,
  ) {
    const person = await this.ensurePersonExists(personId);

    if (person.status !== 'A') {
      throw new BadRequestException(
        'Não é possível criar conta para uma pessoa inativa.',
      );
    }

    const existingAccount = await this.prisma.users.findUnique({
      where: { person_id: personId },
    });

    if (existingAccount) {
      throw new ConflictException('Esta pessoa já possui uma conta.');
    }

    const usernameExists = await this.prisma.users.findUnique({
      where: { username: dto.username },
    });

    if (usernameExists) {
      throw new ConflictException('Nome de usuário já está em uso.');
    }

    const age = calculateAge(person.birth_date);

    let verificationPersonId: number | null = null;

    if (age < SELF_CONSENT_MIN_AGE) {
      const guardianLinks = await this.prisma.person_guardians.findMany({
        where: { child_person_id: personId, status: 'A' },
      });

      if (guardianLinks.length === 0) {
        throw new BadRequestException(
          'Menores de 12 anos precisam possuir um responsável vinculado.',
        );
      }

      const guardianIds = guardianLinks.map((link) => link.guardian_person_id);

      const guardianAccounts = await this.prisma.users.findMany({
        where: {
          person_id: { in: guardianIds },
          status: 'A',
        },
        include: { person: true },
      });

      const guardianAccount = guardianAccounts.find(
        (account) => account.person.status === 'A',
      );

      if (!guardianAccount) {
        throw new BadRequestException(
          'Menores de 12 anos precisam possuir um responsável com conta ativa.',
        );
      }

      const guardian = guardianAccount.person;

      if (!person.email && !person.whatsapp) {
        if (!guardian.email && !guardian.whatsapp) {
          throw new BadRequestException(
            'A pessoa ou seu responsável precisa possuir e-mail ou WhatsApp para verificação.',
          );
        }

        verificationPersonId = guardian.id;
      }
    }

    if (age >= SELF_CONSENT_MIN_AGE && !person.email && !person.whatsapp) {
      throw new BadRequestException(
        'A pessoa precisa possuir e-mail ou WhatsApp para criar uma conta.',
      );
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    const account = await this.prisma.users.create({
      data: {
        person_id: personId,
        verification_person_id: verificationPersonId,
        username: dto.username,
        password_hash: passwordHash,
        is_system_admin: dto.isSystemAdmin ?? false,
        email_verified_at: null,
        whatsapp_verified_at: null,
        status: 'A',
      },
      select: {
        id: true,
        person_id: true,
        verification_person_id: true,
        username: true,
        is_system_admin: true,
        status: true,
        created_at: true,
      },
    });

    await this.audit.log({
      userId: admin.sub,
      action: 'ACCOUNT_CREATE',
      entityType: 'user',
      entityId: account.id,
      metadata: {
        personId,
        isSystemAdmin: account.is_system_admin,
      },
    });

    return account;
  }

  async updateAccount(
    admin: AuthenticatedUser,
    personId: number,
    dto: UpdateUserDto,
  ) {
    await this.ensurePersonExists(personId);

    const account = await this.getAccountOrThrow(personId);

    if (dto.username !== undefined) {
      const existing = await this.prisma.users.findUnique({
        where: { username: dto.username },
      });

      if (existing && existing.id !== account.id) {
        throw new ConflictException('Nome de usuário já está em uso.');
      }
    }

    if (account.id === admin.sub) {
      if (dto.status === 'I') {
        throw new BadRequestException(
          'Você não pode inativar a própria conta.',
        );
      }
      if (dto.isSystemAdmin === false) {
        throw new BadRequestException(
          'Você não pode remover o próprio acesso de administrador.',
        );
      }
    }

    const updated = await this.prisma.users.update({
      where: { id: account.id },
      data: {
        username: dto.username,
        is_system_admin: dto.isSystemAdmin,
        status: dto.status,
      },
      select: {
        id: true,
        person_id: true,
        username: true,
        is_system_admin: true,
        status: true,
        updated_at: true,
      },
    });

    if (dto.status === 'I') {
      await this.authService.revokeSessions(account.id);
    }

    await this.audit.log({
      userId: admin.sub,
      action: 'ACCOUNT_UPDATE',
      entityType: 'user',
      entityId: account.id,
      metadata: {
        fields: Object.keys(dto),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.isSystemAdmin !== undefined
          ? { isSystemAdmin: dto.isSystemAdmin }
          : {}),
      },
    });

    return updated;
  }

  async resetAccountPassword(
    admin: AuthenticatedUser,
    personId: number,
    dto: ResetUserPasswordDto,
  ) {
    const account = await this.getAccountOrThrow(personId);

    const passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });

    await this.prisma.users.update({
      where: { id: account.id },
      data: { password_hash: passwordHash },
    });

    await this.authService.revokeSessions(account.id);

    await this.audit.log({
      userId: admin.sub,
      action: 'ACCOUNT_PASSWORD_RESET',
      entityType: 'user',
      entityId: account.id,
    });

    return {
      message: 'Senha redefinida. As sessões da conta foram encerradas.',
    };
  }

  /**
   * Confirmação manual pelo admin (ex.: conferiu o contato pessoalmente).
   * Útil enquanto não há provedor de e-mail/WhatsApp configurado.
   */
  async markAccountVerified(
    admin: AuthenticatedUser,
    personId: number,
    dto: MarkVerifiedDto,
  ) {
    const account = await this.prisma.users.findUnique({
      where: { person_id: personId },
      include: { person: true, verificationPerson: true },
    });

    if (!account) {
      throw new NotFoundException('Conta não encontrada.');
    }

    // Só confirma um canal que existe no cadastro de contato
    // (o responsável, quando a conta é de menor de idade).
    const contact = account.verificationPerson ?? account.person;
    const hasChannel =
      dto.channel === VerificationChannel.EMAIL
        ? Boolean(contact.email)
        : Boolean(contact.whatsapp);

    if (!hasChannel) {
      throw new BadRequestException(
        dto.channel === VerificationChannel.EMAIL
          ? 'O cadastro de contato não tem e-mail.'
          : 'O cadastro de contato não tem WhatsApp.',
      );
    }

    await this.prisma.users.update({
      where: { id: account.id },
      data:
        dto.channel === VerificationChannel.EMAIL
          ? { email_verified_at: new Date() }
          : { whatsapp_verified_at: new Date() },
    });

    await this.audit.log({
      userId: admin.sub,
      action: 'ACCOUNT_VERIFY',
      entityType: 'user',
      entityId: account.id,
      metadata: { channel: dto.channel, manual: true },
    });

    return { message: 'Conta marcada como verificada.' };
  }

  // ----------------------------------------------------------------
  // Responsáveis
  // ----------------------------------------------------------------

  async linkGuardian(
    admin: AuthenticatedUser,
    childPersonId: number,
    dto: LinkGuardianDto,
  ) {
    if (childPersonId === dto.guardianPersonId) {
      throw new BadRequestException(
        'Uma pessoa não pode ser responsável por si mesma.',
      );
    }

    const child = await this.ensurePersonExists(childPersonId);
    const guardian = await this.ensurePersonExists(dto.guardianPersonId);

    if (child.status !== 'A' || guardian.status !== 'A') {
      throw new BadRequestException(
        'Pessoa e responsável precisam estar ativos.',
      );
    }

    const existing = await this.prisma.person_guardians.findFirst({
      where: {
        child_person_id: childPersonId,
        guardian_person_id: dto.guardianPersonId,
      },
    });

    if (existing) {
      throw new ConflictException(
        'Responsável já está vinculado a esta pessoa.',
      );
    }

    const link = await this.prisma.person_guardians.create({
      data: {
        child_person_id: childPersonId,
        guardian_person_id: dto.guardianPersonId,
        relationship: dto.relationship,
      },
    });

    await this.audit.log({
      userId: admin.sub,
      action: 'GUARDIAN_LINK',
      entityType: 'person',
      entityId: childPersonId,
      metadata: {
        guardianPersonId: dto.guardianPersonId,
        relationship: dto.relationship,
      },
    });

    return link;
  }

  async unlinkGuardian(
    admin: AuthenticatedUser,
    childPersonId: number,
    guardianPersonId: number,
  ) {
    await this.ensurePersonExists(childPersonId);

    const link = await this.prisma.person_guardians.findFirst({
      where: {
        child_person_id: childPersonId,
        guardian_person_id: guardianPersonId,
      },
    });

    if (!link) {
      throw new NotFoundException('Vínculo de responsável não encontrado.');
    }

    await this.prisma.person_guardians.delete({
      where: { id: link.id },
    });

    await this.audit.log({
      userId: admin.sub,
      action: 'GUARDIAN_UNLINK',
      entityType: 'person',
      entityId: childPersonId,
      metadata: { guardianPersonId },
    });

    return { message: 'Responsável desvinculado.' };
  }

  // ----------------------------------------------------------------
  // Auxiliares
  // ----------------------------------------------------------------

  private async getAccountOrThrow(personId: number) {
    const account = await this.prisma.users.findUnique({
      where: { person_id: personId },
    });

    if (!account) {
      throw new NotFoundException('Conta não encontrada.');
    }

    return account;
  }

  private async ensureActiveCongregation(congregationId: number) {
    const congregation = await this.prisma.congregations.findUnique({
      where: { id: congregationId },
    });

    if (!congregation || congregation.status !== 'A') {
      throw new BadRequestException('Congregação inválida ou inativa.');
    }
  }

  private async ensureUniquePersonFields(
    dto: {
      preferredName?: string;
      email?: string | null;
      whatsapp?: string | null;
    },
    currentPersonId?: number,
  ) {
    if (dto.preferredName) {
      const existing = await this.prisma.people.findUnique({
        where: { preferred_name: dto.preferredName },
      });

      if (existing && existing.id !== currentPersonId) {
        throw new ConflictException('Nome preferido já está em uso.');
      }
    }

    if (dto.email) {
      const existing = await this.prisma.people.findUnique({
        where: { email: dto.email },
      });

      if (existing && existing.id !== currentPersonId) {
        throw new ConflictException('E-mail já está em uso.');
      }
    }

    if (dto.whatsapp) {
      const existing = await this.prisma.people.findUnique({
        where: { whatsapp: dto.whatsapp },
      });

      if (existing && existing.id !== currentPersonId) {
        throw new ConflictException('WhatsApp já está em uso.');
      }
    }
  }

  private async ensurePersonExists(id: number) {
    const person = await this.prisma.people.findUnique({
      where: { id },
    });

    if (!person) {
      throw new NotFoundException('Pessoa não encontrada.');
    }

    return person;
  }
}
