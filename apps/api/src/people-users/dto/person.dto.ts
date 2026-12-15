import { Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsIn,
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
import {
  IsBirthDate,
  STATE_PATTERN,
  WHATSAPP_PATTERN,
  ZIP_CODE_PATTERN,
} from '../../common/validators';

export enum PersonRole {
  MINISTRY = 'MINISTRY',
  ASSISTANT = 'ASSISTANT',
  GUARDIAN = 'GUARDIAN',
  LAMB = 'LAMB',
}

export enum PersonGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
}

export class CreatePersonDto {
  @IsInt()
  @Min(1)
  congregationId!: number;

  @IsEnum(PersonRole)
  role!: PersonRole;

  @IsEnum(PersonGender)
  gender!: PersonGender;

  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  fullName!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  preferredName!: string;

  @IsBirthDate()
  birthDate!: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsEmail()
  @MaxLength(254)
  email?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Matches(WHATSAPP_PATTERN, {
    message: 'whatsapp deve conter de 10 a 15 dígitos (DDD + número).',
  })
  whatsapp?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(150)
  street?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(20)
  number?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(100)
  complement?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(100)
  district?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(100)
  city?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Matches(STATE_PATTERN, { message: 'state deve ser a sigla com 2 letras.' })
  state?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Matches(ZIP_CODE_PATTERN, { message: 'zipCode deve ter 8 dígitos.' })
  zipCode?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(5000)
  notes?: string | null;
}

export class ListPeopleQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  congregationId?: number;

  @IsOptional()
  @IsEnum(PersonRole)
  role?: PersonRole;

  @IsOptional()
  @IsIn(['A', 'I'])
  status?: 'A' | 'I';

  /**
   * Com `page`, a resposta vem paginada ({ items, total, totalPages... }).
   * Sem `page`, devolve a lista inteira (usado em buscas e seletores).
   */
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
}

export class UpdatePersonDto {
  @IsOptional()
  @IsIn(['A', 'I'])
  status?: 'A' | 'I';

  @IsOptional()
  @IsInt()
  @Min(1)
  congregationId?: number;

  @IsOptional()
  @IsEnum(PersonRole)
  role?: PersonRole;

  @IsOptional()
  @IsEnum(PersonGender)
  gender?: PersonGender;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  fullName?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  preferredName?: string;

  @IsOptional()
  @IsBirthDate()
  birthDate?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsEmail()
  @MaxLength(254)
  email?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Matches(WHATSAPP_PATTERN, {
    message: 'whatsapp deve conter de 10 a 15 dígitos (DDD + número).',
  })
  whatsapp?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(150)
  street?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(20)
  number?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(100)
  complement?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(100)
  district?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(100)
  city?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Matches(STATE_PATTERN, { message: 'state deve ser a sigla com 2 letras.' })
  state?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @Matches(ZIP_CODE_PATTERN, { message: 'zipCode deve ter 8 dígitos.' })
  zipCode?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(5000)
  notes?: string | null;
}
