import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { assertAllowed, Permissions } from '../common/permissions';
import { PrismaService } from '../prisma/prisma.service';
import { detectImageMime, MAX_BACKGROUND_BYTES } from './background-image';
import {
  DesignConfigError,
  mergeDesignConfig,
  normalizeDesignConfig,
} from './design-config';
import {
  CreateSheetDesignDto,
  UpdateSheetDesignDto,
} from './dto/sheet-design.dto';

/** Tudo menos a imagem (que vai numa rota própria). */
const designSelect = {
  id: true,
  congregation_id: true,
  created_by_user_id: true,
  name: true,
  kind: true,
  config: true,
  background_mime: true,
  updated_at: true,
  congregations: { select: { name: true } },
} satisfies Prisma.sheet_designsSelect;

type DesignRecord = Prisma.sheet_designsGetPayload<{
  select: typeof designSelect;
}>;

const MANAGE_MESSAGE =
  'Só o Auxiliar da congregação ou o Admin cuidam dos designs de ficha.';

/**
 * Designs da ficha de recitativo cadastrados pela tela.
 * Cada congregação vê os seus e os "de todas as congregações" (do Admin).
 * A ficha "Clássica" continua no código do web e sempre aparece.
 */
@Injectable()
export class SheetDesignsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(user: AuthenticatedUser) {
    const designs = await this.prisma.sheet_designs.findMany({
      where: user.isSystemAdmin
        ? {}
        : {
            OR: [
              { congregation_id: null },
              { congregation_id: user.congregationId },
            ],
          },
      select: designSelect,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });

    return designs.map((design) => this.present(design, user));
  }

  async findOne(user: AuthenticatedUser, id: number) {
    const design = await this.getVisible(user, id);
    return this.present(design, user);
  }

  async create(user: AuthenticatedUser, dto: CreateSheetDesignDto) {
    const congregationId = dto.allCongregations
      ? null
      : user.isSystemAdmin && dto.congregationId
        ? dto.congregationId
        : user.congregationId;

    assertAllowed(
      Permissions.canManageSheetDesigns(user, congregationId),
      dto.allCongregations
        ? 'Só o Admin cria design para todas as congregações.'
        : MANAGE_MESSAGE,
    );

    const config = this.validConfig(() =>
      normalizeDesignConfig(dto.kind, dto.config),
    );

    const design = await this.prisma.sheet_designs.create({
      data: {
        congregation_id: congregationId,
        created_by_user_id: user.sub,
        name: dto.name,
        kind: dto.kind,
        config,
      },
      select: { id: true },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'SHEET_DESIGN_CREATE',
      entityType: 'sheet_design',
      entityId: design.id,
      metadata: { kind: dto.kind, congregationId },
    });

    return this.findOne(user, design.id);
  }

  async update(user: AuthenticatedUser, id: number, dto: UpdateSheetDesignDto) {
    const design = await this.getManageable(user, id);

    const config =
      dto.config === undefined
        ? undefined
        : this.validConfig(() =>
            mergeDesignConfig(design.kind, design.config, dto.config),
          );

    await this.prisma.sheet_designs.update({
      where: { id },
      data: { name: dto.name, config },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'SHEET_DESIGN_UPDATE',
      entityType: 'sheet_design',
      entityId: id,
      metadata: { fields: Object.keys(dto) },
    });

    return this.findOne(user, id);
  }

  async remove(user: AuthenticatedUser, id: number) {
    const design = await this.getManageable(user, id);

    await this.prisma.sheet_designs.delete({ where: { id } });

    await this.audit.log({
      userId: user.sub,
      action: 'SHEET_DESIGN_DELETE',
      entityType: 'sheet_design',
      entityId: id,
      metadata: { name: design.name },
    });

    return { ok: true };
  }

  /** Troca a imagem de fundo (só designs do tipo BACKGROUND). */
  async setBackground(
    user: AuthenticatedUser,
    id: number,
    file: { buffer: Buffer; size: number } | undefined,
  ) {
    const design = await this.getManageable(user, id);

    if (design.kind !== 'BACKGROUND') {
      throw new BadRequestException(
        'Só o design com imagem de fundo recebe imagem.',
      );
    }
    if (!file || file.size === 0) {
      throw new BadRequestException('Envie a imagem no campo "image".');
    }
    if (file.size > MAX_BACKGROUND_BYTES) {
      throw new BadRequestException('A imagem pode ter até 2 MB.');
    }

    const mime = detectImageMime(file.buffer);
    if (!mime) {
      throw new BadRequestException('Use uma imagem PNG, JPG ou WebP.');
    }

    await this.prisma.sheet_designs.update({
      where: { id },
      data: {
        background_image: new Uint8Array(file.buffer),
        background_mime: mime,
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'SHEET_DESIGN_BACKGROUND',
      entityType: 'sheet_design',
      entityId: id,
      metadata: { mime, bytes: file.size },
    });

    return this.findOne(user, id);
  }

  async getBackground(user: AuthenticatedUser, id: number) {
    await this.getVisible(user, id);

    const design = await this.prisma.sheet_designs.findUnique({
      where: { id },
      select: { background_image: true, background_mime: true },
    });

    if (!design?.background_image || !design.background_mime) {
      throw new NotFoundException('Este design ainda não tem imagem.');
    }

    return {
      mime: design.background_mime,
      data: Buffer.from(design.background_image),
    };
  }

  private validConfig<T>(build: () => T): Prisma.InputJsonValue {
    try {
      return build() as Prisma.InputJsonValue;
    } catch (error) {
      if (error instanceof DesignConfigError) {
        throw new BadRequestException(error.problems);
      }
      throw error;
    }
  }

  private async getVisible(user: AuthenticatedUser, id: number) {
    const design = await this.prisma.sheet_designs.findUnique({
      where: { id },
      select: designSelect,
    });

    if (
      !design ||
      (design.congregation_id !== null &&
        !Permissions.canViewCongregation(user, design.congregation_id))
    ) {
      throw new NotFoundException('Design não encontrado.');
    }

    return design;
  }

  private async getManageable(user: AuthenticatedUser, id: number) {
    const design = await this.getVisible(user, id);
    assertAllowed(
      Permissions.canManageSheetDesigns(user, design.congregation_id),
      MANAGE_MESSAGE,
    );
    return design;
  }

  private present(design: DesignRecord, user: AuthenticatedUser) {
    return {
      id: design.id,
      name: design.name,
      kind: design.kind,
      config: design.config,
      congregationId: design.congregation_id,
      congregationName: design.congregations?.name ?? null,
      allCongregations: design.congregation_id === null,
      hasBackground: Boolean(design.background_mime),
      updatedAt: design.updated_at,
      canManage: Permissions.canManageSheetDesigns(
        user,
        design.congregation_id,
      ),
    };
  }
}
