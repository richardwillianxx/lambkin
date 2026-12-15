import { Type } from 'class-transformer';
import {
  IsIn,
  IsISO8601,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreatePostDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  caption!: string;

  @IsOptional()
  @IsInt()
  congregationId?: number;
}

export class UpdatePostDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  caption!: string;
}

export class ListPostsQueryDto {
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
  before?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  authorUserId?: number;
}

export class PinPostDto {
  /** Até quando o aviso fica no topo (data/hora ISO). Máximo 30 dias. */
  @IsISO8601({ strict: true })
  until!: string;
}

export class ListReactedQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  /** Cursor: menor reactionId já carregado. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  before?: number;

  @IsOptional()
  @IsIn(['HEART', 'CLAP'])
  type?: 'HEART' | 'CLAP';
}
