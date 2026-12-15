import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const VERSE_TEXT = /^[0-9][0-9\-–, ]*$/;

export enum RecitativeGroupNumber {
  FIRST = 'FIRST',
  SECOND = 'SECOND',
  THIRD = 'THIRD',
  FOURTH = 'FOURTH',
}

export enum RecitativeGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
}

export class CreateRecitativeDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsEnum(RecitativeGroupNumber)
  groupNumber!: RecitativeGroupNumber;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  bibleBook!: string;

  @IsInt()
  @Min(1)
  @Max(200)
  bibleChapter!: number;

  /** Formato antigo ("16" ou "16-17"). Use verseStart/verseEnd. */
  @ValidateIf((dto: CreateRecitativeDto) => dto.verseStart === undefined)
  @IsString()
  @IsNotEmpty({ message: 'Informe o verso.' })
  @MaxLength(30)
  @Matches(VERSE_TEXT, { message: 'Use números, como 16 ou 1-4.' })
  bibleVerse?: string;

  /** Do verso... */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  verseStart?: number;

  /** ...ao verso (opcional: igual ao inicial). */
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  @Max(200)
  verseEnd?: number | null;

  @IsEnum(RecitativeGender)
  gender!: RecitativeGender;

  @IsOptional()
  @IsInt()
  @Min(1)
  congregationId?: number;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'recitativeDate deve estar no formato YYYY-MM-DD.',
  })
  recitativeDate!: string;

  /** "Após": depois de quem/o quê a criança recita. */
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(500)
  afterText?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  recitersCount?: number | null;
}

export class UpdateRecitativeDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsEnum(RecitativeGroupNumber)
  groupNumber?: RecitativeGroupNumber;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  bibleBook?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  bibleChapter?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  @Matches(VERSE_TEXT, { message: 'Use números, como 16 ou 1-4.' })
  bibleVerse?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  verseStart?: number;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  @Max(200)
  verseEnd?: number | null;

  @IsOptional()
  @IsEnum(RecitativeGender)
  gender?: RecitativeGender;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'recitativeDate deve estar no formato YYYY-MM-DD.',
  })
  recitativeDate?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(500)
  afterText?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  recitersCount?: number | null;
}
