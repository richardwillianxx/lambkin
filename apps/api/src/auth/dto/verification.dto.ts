import {
  IsEnum,
  IsOptional,
  IsNotEmpty,
  IsString,
  MaxLength,
  Matches,
} from 'class-validator';
import { VerificationChannel } from '../auth.types';

export class VerifyAccountDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  username!: string;

  /** Opcional: o único canal é e-mail. Mantido por compatibilidade. */
  @IsOptional()
  @IsEnum(VerificationChannel)
  channel?: VerificationChannel;

  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}

export class ResendVerificationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  username!: string;

  /** Opcional: o único canal é e-mail. Mantido por compatibilidade. */
  @IsOptional()
  @IsEnum(VerificationChannel)
  channel?: VerificationChannel;
}
