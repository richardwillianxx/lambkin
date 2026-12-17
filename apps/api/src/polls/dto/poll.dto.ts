import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export enum ResultsVisibility {
  ALWAYS = 'ALWAYS',
  AFTER_VOTE = 'AFTER_VOTE',
  AFTER_CLOSE = 'AFTER_CLOSE',
}

export const POLL_MIN_OPTIONS = 2;
export const POLL_MAX_OPTIONS = 10;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreatePollDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Escreva a pergunta.' })
  @MaxLength(300)
  question!: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @Transform(({ value }: { value: unknown }): unknown =>
    Array.isArray(value)
      ? value.map((item: unknown) =>
          typeof item === 'string' ? item.trim() : item,
        )
      : value,
  )
  @IsArray()
  @ArrayMinSize(POLL_MIN_OPTIONS, { message: 'Dê pelo menos 2 opções.' })
  @ArrayMaxSize(POLL_MAX_OPTIONS, { message: 'No máximo 10 opções.' })
  @IsString({ each: true })
  @IsNotEmpty({ each: true, message: 'Opção vazia.' })
  @MaxLength(150, { each: true })
  options!: string[];

  @IsOptional()
  @IsBoolean()
  allowMultiple?: boolean;

  @IsOptional()
  @IsEnum(ResultsVisibility)
  resultsVisibility?: ResultsVisibility;

  /** Encerramento automático (opcional, até 90 dias). */
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsISO8601({ strict: true })
  closesAt?: string | null;

  /** Só Admin: enquete de outra congregação. */
  @IsOptional()
  @IsInt()
  @Min(1)
  congregationId?: number;
}

export class VotePollDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Escolha uma opção.' })
  @ArrayMaxSize(POLL_MAX_OPTIONS)
  @IsInt({ each: true })
  optionIds!: number[];
}

export class ListPollsQueryDto {
  @IsOptional()
  @IsIn(['open', 'closed'])
  status?: 'open' | 'closed';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  congregationId?: number;
}

/** Voto pelo link público (quem não tem conta). */
export class GuestVoteDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Escreva seu nome.' })
  @MaxLength(80)
  @Matches(/\p{L}.*\p{L}/u, { message: 'Escreva seu nome.' })
  name!: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Escolha uma opção.' })
  @ArrayMaxSize(POLL_MAX_OPTIONS)
  @IsInt({ each: true })
  @Min(1, { each: true })
  optionIds!: number[];
}
