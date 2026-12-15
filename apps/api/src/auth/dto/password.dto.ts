import {
  IsEnum,
  IsOptional,
  IsNotEmpty,
  MaxLength,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { VerificationChannel } from '../auth.types';

export class ForgotPasswordDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  username!: string;

  /** Opcional: o único canal é e-mail. Mantido por compatibilidade. */
  @IsOptional()
  @IsEnum(VerificationChannel)
  channel?: VerificationChannel;
}

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  username!: string;

  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(128)
  newPassword!: string;
}
