import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export enum ReportTargetType {
  POST = 'POST',
  COMMENT = 'COMMENT',
}

export enum ReportReason {
  OFFENSIVE = 'OFFENSIVE',
  INAPPROPRIATE = 'INAPPROPRIATE',
  SPAM = 'SPAM',
  PRIVACY = 'PRIVACY',
  OTHER = 'OTHER',
}

export class CreateReportDto {
  @IsEnum(ReportTargetType)
  targetType!: ReportTargetType;

  @IsInt()
  @Min(1)
  targetId!: number;

  @IsEnum(ReportReason)
  reason!: ReportReason;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsString()
  @MaxLength(500)
  details?: string;
}

export class ListReportsQueryDto {
  @IsOptional()
  @IsIn(['PENDING', 'HIDDEN', 'KEPT'])
  status?: 'PENDING' | 'HIDDEN' | 'KEPT';
}

export class ResolveReportDto {
  @IsEnum(ReportTargetType)
  targetType!: ReportTargetType;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  targetId!: number;

  /** HIDE: oculta o conteúdo. KEEP: mantém e arquiva as denúncias. */
  @IsIn(['HIDE', 'KEEP'])
  action!: 'HIDE' | 'KEEP';
}
