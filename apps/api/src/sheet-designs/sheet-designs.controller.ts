import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MAX_BACKGROUND_BYTES } from './background-image';
import {
  CreateSheetDesignDto,
  UpdateSheetDesignDto,
} from './dto/sheet-design.dto';
import { SheetDesignsService } from './sheet-designs.service';

type UploadedImage = { buffer: Buffer; size: number };

@Controller('sheet-designs')
@UseGuards(JwtAuthGuard)
export class SheetDesignsController {
  constructor(private readonly designs: SheetDesignsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.designs.list(user);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.designs.findOne(user, id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSheetDesignDto,
  ) {
    return this.designs.create(user, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSheetDesignDto,
  ) {
    return this.designs.update(user, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.designs.remove(user, id);
  }

  /** multipart/form-data com o arquivo no campo "image" (até 2 MB). */
  @Put(':id/background')
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: MAX_BACKGROUND_BYTES + 1, files: 1, fields: 0 },
    }),
  )
  setBackground(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: UploadedImage | undefined,
  ) {
    return this.designs.setBackground(user, id, file);
  }

  @Get(':id/background')
  @Header('Cache-Control', 'private, max-age=300')
  async background(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Res() response: Response,
  ) {
    const image = await this.designs.getBackground(user, id);
    response.setHeader('Content-Type', image.mime);
    response.setHeader('Content-Length', String(image.data.length));
    response.end(image.data);
  }
}
