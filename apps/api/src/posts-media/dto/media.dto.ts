import {
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** Máximo de fotos/vídeos por publicação. */
export const MAX_MEDIA_PER_POST = 10;

export class CreateMediaUploadUrlDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  originalFilename!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  mimeType!: string;

  @IsInt()
  @Min(1)
  @Max(104857600)
  sizeBytes!: number;
}

export class ConfirmMediaUploadDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  storageKey!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  originalFilename!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  mimeType!: string;

  @IsInt()
  @Min(1)
  @Max(104857600)
  sizeBytes!: number;
}

export class AttachMediaDto {
  @IsInt()
  @Min(1)
  mediaId!: number;

  /**
   * Posição de 1 a MAX_MEDIA_PER_POST. Como cada posição ativa é única
   * por publicação, isto também limita a quantidade de mídias por post.
   */
  @IsInt()
  @Min(1)
  @Max(MAX_MEDIA_PER_POST)
  position!: number;
}
