import { Transform, Type } from 'class-transformer';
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
  MinLength,
  ValidateIf,
} from 'class-validator';
import { IsBirthDate, WHATSAPP_PATTERN } from '../../common/validators';

export enum InviteRole {
  MINISTRY = 'MINISTRY',
  ASSISTANT = 'ASSISTANT',
  GUARDIAN = 'GUARDIAN',
  LAMB = 'LAMB',
}

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateInviteDto {
  @IsInt()
  @Min(1)
  congregationId!: number;

  @IsEnum(InviteRole)
  role!: InviteRole;

  /** Validade em dias (1 a 30). */
  @IsInt()
  @Min(1)
  @Max(30)
  validDays!: number;

  /** Quantas pessoas podem usar o mesmo link (1 a 200). */
  @IsInt()
  @Min(1)
  @Max(200)
  maxUses!: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(150)
  note?: string;
}

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,80}$/;

/** Cadastro feito pela própria pessoa no link do convite. */
export class AcceptInviteDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome completo.' })
  @MaxLength(180)
  fullName!: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Informe como prefere ser chamado.' })
  @MaxLength(80)
  preferredName!: string;

  @IsBirthDate()
  birthDate!: string;

  @IsIn(['MALE', 'FEMALE'])
  gender!: 'MALE' | 'FEMALE';

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'E-mail inválido.' })
  @MaxLength(254)
  email!: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/[^\d+]/g, '') || null : value,
  )
  @ValidateIf((_, value) => value !== null)
  @Matches(WHATSAPP_PATTERN, {
    message: 'WhatsApp deve ter de 10 a 15 dígitos (DDD + número).',
  })
  whatsapp?: string | null;

  @Transform(trim)
  @Matches(USERNAME_PATTERN, {
    message:
      'Usuário deve ter de 3 a 80 caracteres: letras, números, ponto, hífen ou sublinhado.',
  })
  username!: string;

  @IsString()
  @MinLength(6, { message: 'A senha precisa ter pelo menos 6 caracteres.' })
  @MaxLength(128)
  password!: string;
}

export class ListInviteRequestsQueryDto {
  @IsOptional()
  @IsIn(['PENDING', 'APPROVED', 'REJECTED'])
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
}
