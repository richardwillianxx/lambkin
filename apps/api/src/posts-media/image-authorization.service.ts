import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { calculateAge, SELF_CONSENT_MIN_AGE } from '../common/age';
import { PrismaService } from '../prisma/prisma.service';
import { AuthorizeImageDto } from './dto/image-authorization.dto';

@Injectable()
export class ImageAuthorizationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async authorize(
    user: AuthenticatedUser,
    personId: number,
    dto: AuthorizeImageDto,
  ) {
    const person = await this.ensurePersonExists(user, personId);

    await this.ensureCanAuthorize(user, personId, person.birth_date);

    const existing = await this.prisma.image_authorizations.findUnique({
      where: {
        person_id: personId,
      },
    });

    const data = {
      authorized_by_person_id: user.personId,
      terms_version: dto.termsVersion,
      accepted_at: new Date(),
      status: 'A',
    };

    const authorization = existing
      ? await this.prisma.image_authorizations.update({
          where: { id: existing.id },
          data,
        })
      : await this.prisma.image_authorizations.create({
          data: { ...data, person_id: personId },
        });

    await this.audit.log({
      userId: user.sub,
      action: 'IMAGE_AUTHORIZATION_GRANT',
      entityType: 'person',
      entityId: personId,
      metadata: {
        termsVersion: dto.termsVersion,
        byGuardian: user.personId !== personId,
      },
    });

    return authorization;
  }

  async findOne(user: AuthenticatedUser, personId: number) {
    const person = await this.ensurePersonExists(user, personId);

    await this.ensureCanView(user, personId, person.birth_date);

    const authorization = await this.prisma.image_authorizations.findUnique({
      where: {
        person_id: personId,
      },
    });

    if (!authorization) {
      throw new NotFoundException('Autorização de imagem não encontrada.');
    }

    return authorization;
  }

  async revoke(user: AuthenticatedUser, personId: number) {
    const person = await this.ensurePersonExists(user, personId);

    await this.ensureCanAuthorize(user, personId, person.birth_date);

    const authorization = await this.prisma.image_authorizations.findUnique({
      where: {
        person_id: personId,
      },
    });

    if (!authorization || authorization.status !== 'A') {
      throw new NotFoundException(
        'Autorização de imagem ativa não encontrada.',
      );
    }

    await this.prisma.image_authorizations.update({
      where: {
        id: authorization.id,
      },
      data: {
        status: 'I',
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'IMAGE_AUTHORIZATION_REVOKE',
      entityType: 'person',
      entityId: personId,
    });

    return {
      message: 'Autorização de imagem revogada.',
    };
  }

  /**
   * Para quem não é admin, pessoa inexistente responde 403 (igual a "sem
   * permissão"), para não revelar quais IDs de pessoa existem.
   */
  private async ensurePersonExists(user: AuthenticatedUser, personId: number) {
    const person = await this.prisma.people.findUnique({
      where: {
        id: personId,
      },
    });

    if (!person || person.status !== 'A') {
      if (!user.isSystemAdmin) {
        throw new ForbiddenException(
          'Usuário sem permissão para esta autorização de imagem.',
        );
      }
      throw new NotFoundException('Pessoa não encontrada.');
    }

    return person;
  }

  private async ensureCanAuthorize(
    user: AuthenticatedUser,
    personId: number,
    birthDate: Date,
  ) {
    const age = calculateAge(birthDate);

    if (age >= SELF_CONSENT_MIN_AGE) {
      if (user.personId !== personId) {
        throw new ForbiddenException(
          'Somente a própria pessoa pode autorizar o uso de sua imagem.',
        );
      }

      return;
    }

    const guardian = await this.prisma.person_guardians.findFirst({
      where: {
        child_person_id: personId,
        guardian_person_id: user.personId,
        status: 'A',
      },
    });

    if (!guardian) {
      throw new ForbiddenException(
        'Somente um responsável vinculado pode autorizar o uso da imagem do menor.',
      );
    }
  }

  private async ensureCanView(
    user: AuthenticatedUser,
    personId: number,
    birthDate: Date,
  ) {
    if (user.isSystemAdmin) {
      return;
    }

    if (user.personId === personId) {
      return;
    }

    const age = calculateAge(birthDate);

    if (age < SELF_CONSENT_MIN_AGE) {
      const guardian = await this.prisma.person_guardians.findFirst({
        where: {
          child_person_id: personId,
          guardian_person_id: user.personId,
          status: 'A',
        },
      });

      if (guardian) {
        return;
      }
    }

    throw new ForbiddenException(
      'Usuário sem permissão para consultar esta autorização.',
    );
  }
}
