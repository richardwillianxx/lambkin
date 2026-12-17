import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuditService } from '../admin-audit/audit.service';
import { formatDateOnly } from '../auth/auth-user';
import { AuthService } from '../auth/auth.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { calculateAge, SELF_CONSENT_MIN_AGE } from '../common/age';
import { PrismaService } from '../prisma/prisma.service';
import { ChangeMyPasswordDto, UpdateMyProfileDto } from './dto/me.dto';

@Injectable()
export class MeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly audit: AuditService,
  ) {}

  async getProfile(user: AuthenticatedUser) {
    const account = await this.prisma.users.findUnique({
      where: { id: user.sub },
      include: {
        person: {
          include: {
            congregations: { select: { id: true, name: true } },
            image_authorizations_image_authorizations_person_idTopeople: true,
          },
        },
      },
    });

    if (!account) {
      throw new NotFoundException('Conta não encontrada.');
    }

    const person = account.person;
    const age = calculateAge(person.birth_date);
    const stats = await this.profileStats(account.id);
    const authorization =
      person.image_authorizations_image_authorizations_person_idTopeople;

    return {
      account: {
        id: account.id,
        username: account.username,
        isSystemAdmin: account.is_system_admin,
        emailVerifiedAt: account.email_verified_at,
        whatsappVerifiedAt: account.whatsapp_verified_at,
        createdAt: account.created_at,
      },
      person: {
        id: person.id,
        fullName: person.full_name,
        preferredName: person.preferred_name,
        role: person.role,
        gender: person.gender,
        birthDate: formatDateOnly(person.birth_date),
        age,
        email: person.email,
        whatsapp: person.whatsapp,
        street: person.street,
        number: person.number,
        complement: person.complement,
        district: person.district,
        city: person.city,
        state: person.state,
        zipCode: person.zip_code,
        congregation: person.congregations,
      },
      stats,
      imageAuthorization: {
        canAuthorizeSelf: age >= SELF_CONSENT_MIN_AGE,
        status: authorization?.status === 'A' ? 'AUTHORIZED' : 'NOT_AUTHORIZED',
        acceptedAt:
          authorization?.status === 'A' ? authorization.accepted_at : null,
        termsVersion:
          authorization?.status === 'A' ? authorization.terms_version : null,
      },
    };
  }

  /** Números do topo do perfil (como no Instagram). */
  private async profileStats(userId: number) {
    const [posts, reactionsReceived, reactionsGiven] = await Promise.all([
      this.prisma.posts.count({
        where: { author_user_id: userId, status: 'A' },
      }),
      this.prisma.post_reactions.count({
        where: {
          status: 'A',
          posts: { author_user_id: userId, status: 'A' },
        },
      }),
      this.prisma.post_reactions.count({
        where: { user_id: userId, status: 'A', posts: { status: 'A' } },
      }),
    ]);
    return { posts, reactionsReceived, reactionsGiven };
  }

  /** Pessoas das quais o usuário é responsável, com o status da autorização de imagem. */
  async getDependents(user: AuthenticatedUser) {
    const links = await this.prisma.person_guardians.findMany({
      where: { guardian_person_id: user.personId, status: 'A' },
      include: {
        people_person_guardians_child_person_idTopeople: {
          include: {
            image_authorizations_image_authorizations_person_idTopeople: true,
          },
        },
      },
    });

    return links
      .map((link) => link.people_person_guardians_child_person_idTopeople)
      .filter((child) => child.status === 'A')
      .map((child) => {
        const age = calculateAge(child.birth_date);
        const authorization =
          child.image_authorizations_image_authorizations_person_idTopeople;

        return {
          personId: child.id,
          fullName: child.full_name,
          preferredName: child.preferred_name,
          birthDate: formatDateOnly(child.birth_date),
          age,
          relationship: links.find((link) => link.child_person_id === child.id)!
            .relationship,
          canGuardianAuthorize: age < SELF_CONSENT_MIN_AGE,
          imageAuthorization: {
            status:
              authorization?.status === 'A' ? 'AUTHORIZED' : 'NOT_AUTHORIZED',
            acceptedAt:
              authorization?.status === 'A' ? authorization.accepted_at : null,
          },
        };
      });
  }

  async updateProfile(user: AuthenticatedUser, dto: UpdateMyProfileDto) {
    const email =
      dto.email === undefined ? undefined : dto.email?.trim() || null;
    const whatsapp =
      dto.whatsapp === undefined ? undefined : dto.whatsapp?.trim() || null;

    if (email) {
      const existing = await this.prisma.people.findUnique({
        where: { email },
      });
      if (existing && existing.id !== user.personId) {
        throw new ConflictException('E-mail já está em uso.');
      }
    }

    if (whatsapp) {
      const existing = await this.prisma.people.findUnique({
        where: { whatsapp },
      });
      if (existing && existing.id !== user.personId) {
        throw new ConflictException('WhatsApp já está em uso.');
      }
    }

    const account = await this.prisma.users.findUnique({
      where: { id: user.sub },
      include: { person: true },
    });

    if (!account) {
      throw new NotFoundException('Conta não encontrada.');
    }

    // Não permitir remover o último canal de contato de uma conta que usa os
    // próprios contatos para verificação e recuperação de senha.
    if (!account.verification_person_id) {
      const nextEmail = email === undefined ? account.person.email : email;
      const nextWhatsapp =
        whatsapp === undefined ? account.person.whatsapp : whatsapp;
      if (!nextEmail && !nextWhatsapp) {
        throw new BadRequestException(
          'Mantenha pelo menos um e-mail ou WhatsApp para recuperar sua senha.',
        );
      }
    }

    await this.prisma.people.update({
      where: { id: user.personId },
      data: {
        email,
        whatsapp,
        street: dto.street,
        number: dto.number,
        complement: dto.complement,
        district: dto.district,
        city: dto.city,
        state:
          dto.state === undefined
            ? undefined
            : (dto.state?.toUpperCase() ?? null),
        zip_code: dto.zipCode,
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'PROFILE_UPDATE',
      entityType: 'person',
      entityId: user.personId,
      metadata: { fields: Object.keys(dto) },
    });

    return this.getProfile(user);
  }

  async changePassword(user: AuthenticatedUser, dto: ChangeMyPasswordDto) {
    const account = await this.prisma.users.findUnique({
      where: { id: user.sub },
    });

    if (!account) {
      throw new NotFoundException('Conta não encontrada.');
    }

    const valid = await argon2.verify(
      account.password_hash,
      dto.currentPassword,
    );

    if (!valid) {
      throw new BadRequestException('Senha atual incorreta.');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'A nova senha precisa ser diferente da atual.',
      );
    }

    const passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });

    await this.prisma.users.update({
      where: { id: user.sub },
      data: { password_hash: passwordHash },
    });

    // Mantém a sessão atual e encerra as outras.
    await this.authService.revokeSessions(user.sub, user.sessionId);

    await this.audit.log({
      userId: user.sub,
      action: 'PASSWORD_CHANGE',
      entityType: 'user',
      entityId: user.sub,
    });

    return { message: 'Senha alterada. As outras sessões foram encerradas.' };
  }
}
