import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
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
  MinLength,
} from 'class-validator';

/**
 * Contato que o admin conferiu pessoalmente na confirmação manual.
 * (Diferente do canal de códigos automáticos, que é só e-mail.)
 */
export enum ContactChannel {
  EMAIL = 'EMAIL',
  WHATSAPP = 'WHATSAPP',
}

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,80}$/;
const USERNAME_MESSAGE =
  'username deve ter de 3 a 80 caracteres: letras, números, ponto, hífen ou sublinhado.';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @Matches(USERNAME_PATTERN, { message: USERNAME_MESSAGE })
  username!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsBoolean()
  isSystemAdmin?: boolean;
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @Matches(USERNAME_PATTERN, { message: USERNAME_MESSAGE })
  username?: string;

  @IsOptional()
  @IsBoolean()
  isSystemAdmin?: boolean;

  /** I = inativa a conta e encerra as sessões; A = reativa. */
  @IsOptional()
  @IsIn(['A', 'I'])
  status?: 'A' | 'I';
}

export class ResetUserPasswordDto {
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  newPassword!: string;
}

export class MarkVerifiedDto {
  @IsEnum(ContactChannel)
  channel!: ContactChannel;
}

export class ListUsersQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(['A', 'I'])
  status?: 'A' | 'I';

  /** Com `page`, a resposta vem paginada. */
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
