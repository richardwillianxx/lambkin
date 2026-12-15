import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../admin-audit/audit.service';
import type { AccessTokenPayload } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCongregationDto,
  UpdateCongregationDto,
} from './dto/congregation.dto';

const congregationSelect = {
  id: true,
  name: true,
  street: true,
  number: true,
  complement: true,
  district: true,
  city: true,
  state: true,
  zip_code: true,
  status: true,
  created_at: true,
  updated_at: true,
} as const;

@Injectable()
export class CongregationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Admin vê todas; demais usuários veem só as ativas. */
  findAll(user: AccessTokenPayload) {
    return this.prisma.congregations.findMany({
      where: user.isSystemAdmin ? {} : { status: 'A' },
      select: {
        ...congregationSelect,
        _count: {
          select: { people: { where: { status: 'A' } } },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(user: AccessTokenPayload, id: number) {
    const congregation = await this.prisma.congregations.findUnique({
      where: { id },
      select: congregationSelect,
    });

    if (!congregation || (!user.isSystemAdmin && congregation.status !== 'A')) {
      throw new NotFoundException('Congregação não encontrada.');
    }

    return congregation;
  }

  async create(user: AccessTokenPayload, dto: CreateCongregationDto) {
    const congregation = await this.prisma.congregations.create({
      data: {
        name: dto.name.trim(),
        street: dto.street ?? null,
        number: dto.number ?? null,
        complement: dto.complement ?? null,
        district: dto.district ?? null,
        city: dto.city ?? null,
        state: dto.state?.toUpperCase() ?? null,
        zip_code: dto.zipCode ?? null,
        status: 'A',
      },
      select: congregationSelect,
    });

    await this.audit.log({
      userId: user.sub,
      action: 'CONGREGATION_CREATE',
      entityType: 'congregation',
      entityId: congregation.id,
      metadata: { name: congregation.name },
    });

    return congregation;
  }

  async update(
    user: AccessTokenPayload,
    id: number,
    dto: UpdateCongregationDto,
  ) {
    const existing = await this.prisma.congregations.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Congregação não encontrada.');
    }

    const congregation = await this.prisma.congregations.update({
      where: { id },
      data: {
        name: dto.name?.trim(),
        street: dto.street,
        number: dto.number,
        complement: dto.complement,
        district: dto.district,
        city: dto.city,
        state: dto.state?.toUpperCase(),
        zip_code: dto.zipCode,
        status: dto.status,
      },
      select: congregationSelect,
    });

    await this.audit.log({
      userId: user.sub,
      action: 'CONGREGATION_UPDATE',
      entityType: 'congregation',
      entityId: id,
      metadata: { fields: Object.keys(dto) },
    });

    return congregation;
  }
}
