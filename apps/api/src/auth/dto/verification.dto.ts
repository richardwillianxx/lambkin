import {
  IsEnum,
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

  @IsEnum(VerificationChannel)
  channel!: VerificationChannel;

  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}

export class ResendVerificationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  username!: string;

  @IsEnum(VerificationChannel)
  channel!: VerificationChannel;
}
