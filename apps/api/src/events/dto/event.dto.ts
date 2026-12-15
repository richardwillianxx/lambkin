import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export enum EventCategory {
  WORSHIP = 'WORSHIP',
  REHEARSAL = 'REHEARSAL',
  MEETING = 'MEETING',
  YOUTH = 'YOUTH',
  CHILDREN = 'CHILDREN',
  OTHER = 'OTHER',
}

export enum EventRecurrence {
  NONE = 'NONE',
  WEEKLY = 'WEEKLY',
  BIWEEKLY = 'BIWEEKLY',
  MONTHLY = 'MONTHLY',
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Texto opcional: vazio vira null. */
const trimOrNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class CreateEventDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Dê um nome ao evento.' })
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(150)
  location?: string | null;

  @IsEnum(EventCategory)
  category!: EventCategory;

  /** Início (ISO com fuso). */
  @IsISO8601({ strict: true })
  startsAt!: string;

  /** Duração em minutos (5 min a 24 h). Nulo = sem horário de término. */
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(5)
  @Max(1440)
  durationMinutes?: number | null;

  @IsEnum(EventRecurrence)
  recurrence!: EventRecurrence;

  /** Último dia em que se repete (AAAA-MM-DD). Nulo = sem fim. */
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Matches(DATE_ONLY, { message: 'recurrenceUntil deve ser AAAA-MM-DD.' })
  recurrenceUntil?: string | null;

  /** Só Admin: agenda de outra congregação. */
  @IsOptional()
  @IsInt()
  @Min(1)
  congregationId?: number;
}

export class UpdateEventDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Dê um nome ao evento.' })
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(150)
  location?: string | null;

  @IsOptional()
  @IsEnum(EventCategory)
  category?: EventCategory;

  @IsOptional()
  @IsISO8601({ strict: true })
  startsAt?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(5)
  @Max(1440)
  durationMinutes?: number | null;

  @IsOptional()
  @IsEnum(EventRecurrence)
  recurrence?: EventRecurrence;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Matches(DATE_ONLY, { message: 'recurrenceUntil deve ser AAAA-MM-DD.' })
  recurrenceUntil?: string | null;
}

export class ListEventsQueryDto {
  /** Primeiro dia (AAAA-MM-DD). Padrão: hoje. */
  @IsOptional()
  @Matches(DATE_ONLY, { message: 'from deve ser AAAA-MM-DD.' })
  from?: string;

  /** Último dia (inclusive). Padrão: from + 30 dias. Máximo 100 dias. */
  @IsOptional()
  @Matches(DATE_ONLY, { message: 'to deve ser AAAA-MM-DD.' })
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  congregationId?: number;
}
