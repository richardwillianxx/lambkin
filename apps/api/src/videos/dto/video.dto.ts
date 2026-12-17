import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export enum VideoAudience {
  CHILDREN = 'CHILDREN',
  YOUTH = 'YOUTH',
  ALL = 'ALL',
}

/** Abas da tela: crianças (Crianças + Todos) e recomendados (Jovens + Todos). */
export const VIDEO_TABS = ['children', 'recommended', 'all'] as const;
export type VideoTab = (typeof VIDEO_TABS)[number];

export const VIDEO_MAX_CATEGORIES = 10;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimOrNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

export class LookupVideoQueryDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Cole o link do vídeo.' })
  @MaxLength(500)
  url!: string;
}

export class CreateVideoDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Cole o link do vídeo.' })
  @MaxLength(500)
  url!: string;

  /** Opcional: sem título, o sistema busca no YouTube. */
  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(200)
  title?: string | null;

  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @IsEnum(VideoAudience, { message: 'Escolha o público do vídeo.' })
  audience!: VideoAudience;

  @IsArray()
  @ArrayMinSize(1, { message: 'Escolha pelo menos uma categoria.' })
  @ArrayMaxSize(VIDEO_MAX_CATEGORIES)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  categoryIds!: number[];

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  /** Só o Admin escolhe; os demais cadastram na própria congregação. */
  @IsOptional()
  @IsInt()
  @Min(1)
  congregationId?: number;
}

export class UpdateVideoDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'O título não pode ficar vazio.' })
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @Transform(trimOrNull)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @IsOptional()
  @IsEnum(VideoAudience)
  audience?: VideoAudience;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Escolha pelo menos uma categoria.' })
  @ArrayMaxSize(VIDEO_MAX_CATEGORIES)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  categoryIds?: number[];

  @IsOptional()
  @IsBoolean()
  featured?: boolean;
}

export class ListVideosQueryDto {
  @IsOptional()
  @IsIn(VIDEO_TABS)
  tab?: VideoTab;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  congregationId?: number;
}

export class ReorderVideosDto {
  /** IDs na nova ordem (todos da mesma congregação). */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  ids!: number[];
}

export class CongregationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  congregationId?: number;
}

export class SaveVideoCategoryDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Dê um nome à categoria.' })
  @MaxLength(60)
  name!: string;

  /** Só na criação, e só o Admin escolhe. */
  @IsOptional()
  @IsInt()
  @Min(1)
  congregationId?: number;
}
