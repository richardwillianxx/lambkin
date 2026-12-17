import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateSheetDesignDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Dê um nome ao design.' })
  @MaxLength(60)
  name!: string;

  @IsIn(['CONFIGURABLE', 'BACKGROUND'])
  kind!: 'CONFIGURABLE' | 'BACKGROUND';

  /** Validada em design-config.ts (o formato depende do kind). */
  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;

  /** Só o Admin: vale para todas as congregações. */
  @IsOptional()
  @IsBoolean()
  allCongregations?: boolean;

  /** Só o Admin escolhe a congregação. */
  @IsOptional()
  @IsInt()
  @Min(1)
  congregationId?: number;
}

export class UpdateSheetDesignDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'O nome não pode ficar vazio.' })
  @MaxLength(60)
  name?: string;

  /** Pode mandar só o que mudou. */
  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;
}
