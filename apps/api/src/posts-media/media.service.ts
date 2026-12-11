import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import {
  ConfirmMediaUploadDto,
  CreateMediaUploadUrlDto,
} from './dto/media.dto';
import {
  ACCESS_URL_TTL_SECONDS,
  MediaStorageService,
  UPLOAD_URL_TTL_SECONDS,
} from './media-storage.service';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  private readonly allowedTypes = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
  ]);

  private readonly imageLimit = 10 * 1024 * 1024;

  private readonly videoLimit = 100 * 1024 * 1024;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: MediaStorageService,
    private readonly audit: AuditService,
  ) {}

  async createUploadUrl(user: AuthenticatedUser, dto: CreateMediaUploadUrlDto) {
    this.validateMedia(dto.mimeType, dto.sizeBytes);

    const storageKey = this.storage.generateStorageKey(user.sub, dto.mimeType);

    const uploadUrl = await this.storage.createUploadUrl(
      storageKey,
      dto.mimeType,
      dto.sizeBytes,
    );

    return {
      storageKey,
      uploadUrl,
      expiresIn: UPLOAD_URL_TTL_SECONDS,
      requiredHeaders: {
        'Content-Type': dto.mimeType,
      },
    };
  }

  async confirmUpload(user: AuthenticatedUser, dto: ConfirmMediaUploadDto) {
    this.validateMedia(dto.mimeType, dto.sizeBytes);

    this.ensureStorageKeyBelongsToUser(user.sub, dto.storageKey);

    const existing = await this.prisma.media.findUnique({
      where: {
        storage_key: dto.storageKey,
      },
    });

    if (existing) {
      if (existing.uploaded_by_user_id !== user.sub) {
        throw new ForbiddenException('Mídia pertence a outro usuário.');
      }

      return existing;
    }

    let objectMetadata: Awaited<
      ReturnType<MediaStorageService['getObjectMetadata']>
    >;

    try {
      objectMetadata = await this.storage.getObjectMetadata(dto.storageKey);
    } catch {
      throw new BadRequestException('Arquivo não encontrado no armazenamento.');
    }

    if (objectMetadata.ContentLength !== dto.sizeBytes) {
      await this.discardObject(dto.storageKey);
      throw new BadRequestException(
        'Tamanho do arquivo enviado não corresponde ao informado.',
      );
    }

    const storedMimeType = objectMetadata.ContentType?.split(';')[0]
      .trim()
      .toLowerCase();

    if (storedMimeType !== dto.mimeType.toLowerCase()) {
      await this.discardObject(dto.storageKey);
      throw new BadRequestException(
        'Tipo do arquivo enviado não corresponde ao informado.',
      );
    }

    const media = await this.prisma.media.create({
      data: {
        uploaded_by_user_id: user.sub,
        storage_key: dto.storageKey,
        original_filename: dto.originalFilename,
        mime_type: dto.mimeType,
        size_bytes: dto.sizeBytes,
        status: 'A',
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'MEDIA_UPLOAD',
      entityType: 'media',
      entityId: media.id,
      metadata: { mimeType: media.mime_type, sizeBytes: media.size_bytes },
    });

    return media;
  }

  async getAccessUrl(user: AuthenticatedUser, mediaId: number) {
    const media = await this.prisma.media.findFirst({
      where: {
        id: mediaId,
        status: 'A',
      },
      include: {
        post_media: {
          where: {
            status: 'A',
            posts: {
              status: 'A',
            },
          },
          select: {
            id: true,
          },
        },
      },
    });

    if (!media) {
      throw new NotFoundException('Mídia não encontrada.');
    }

    const isUploader = media.uploaded_by_user_id === user.sub;

    const isPublished = media.post_media.length > 0;

    if (!user.isSystemAdmin && !isUploader && !isPublished) {
      throw new ForbiddenException(
        'Usuário sem permissão para acessar esta mídia.',
      );
    }

    const url = await this.storage.createAccessUrl(media.storage_key);

    return {
      url,
      expiresIn: ACCESS_URL_TTL_SECONDS,
    };
  }

  async remove(user: AuthenticatedUser, mediaId: number) {
    const media = await this.prisma.media.findFirst({
      where: {
        id: mediaId,
        status: 'A',
      },
    });

    if (!media) {
      throw new NotFoundException('Mídia não encontrada.');
    }

    if (media.uploaded_by_user_id !== user.sub && !user.isSystemAdmin) {
      throw new ForbiddenException(
        'Usuário sem permissão para remover esta mídia.',
      );
    }

    // Banco primeiro: se a remoção no S3 falhar, a mídia já não aparece em
    // lugar nenhum e o objeto órfão pode ser limpo depois.
    await this.prisma.$transaction([
      this.prisma.post_media.updateMany({
        where: {
          media_id: mediaId,
          status: 'A',
        },
        data: {
          status: 'I',
        },
      }),

      this.prisma.media.update({
        where: {
          id: mediaId,
        },
        data: {
          status: 'I',
        },
      }),
    ]);

    try {
      await this.storage.deleteObject(media.storage_key);
    } catch (error) {
      this.logger.error(
        `Falha ao remover objeto ${media.storage_key} do S3: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    await this.audit.log({
      userId: user.sub,
      action: 'MEDIA_DELETE',
      entityType: 'media',
      entityId: mediaId,
    });

    return {
      message: 'Mídia removida.',
    };
  }

  private validateMedia(mimeType: string, sizeBytes: number) {
    const normalizedMimeType = mimeType.toLowerCase();

    if (!this.allowedTypes.has(normalizedMimeType)) {
      throw new BadRequestException('Tipo de mídia não permitido.');
    }

    const isImage = normalizedMimeType.startsWith('image/');

    const maxSize = isImage ? this.imageLimit : this.videoLimit;

    if (sizeBytes > maxSize) {
      throw new BadRequestException(
        isImage
          ? 'Imagem excede o limite de 10 MB.'
          : 'Vídeo excede o limite de 100 MB.',
      );
    }
  }

  /** Remove do S3 um arquivo recusado na confirmação (não fica órfão). */
  private async discardObject(storageKey: string) {
    try {
      await this.storage.deleteObject(storageKey);
    } catch (error) {
      this.logger.warn(
        `Falha ao remover arquivo recusado ${storageKey}: ${String(error)}`,
      );
    }
  }

  private ensureStorageKeyBelongsToUser(userId: number, storageKey: string) {
    const expectedPrefix = `media/${userId}/`;

    if (!storageKey.startsWith(expectedPrefix)) {
      throw new ForbiddenException('Storage key inválida para este usuário.');
    }
  }
}
