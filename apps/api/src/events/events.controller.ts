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
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { MAX_IMAGE_BYTES } from '../common/image-upload';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ensureSystemAdmin } from '../common/system-admin';
import {
  CreateEventDto,
  ListEventsQueryDto,
  UpdateEventDto,
} from './dto/event.dto';
import { EventRemindersService } from './event-reminders.service';
import { EventsService } from './events.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class EventsController {
  constructor(
    private readonly events: EventsService,
    private readonly reminders: EventRemindersService,
  ) {}

  @Get('events')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListEventsQueryDto,
  ) {
    return this.events.list(user, query);
  }

  @Get('events/:id')
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.events.findOne(user, id);
  }

  @Post('events')
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateEventDto) {
    return this.events.create(user, dto);
  }

  @Patch('events/:id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEventDto,
  ) {
    return this.events.update(user, id, dto);
  }

  /** Foto do evento: multipart/form-data, campo "image" (até 2 MB). */
  @Put('events/:id/cover')
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: MAX_IMAGE_BYTES + 1, files: 1, fields: 0 },
    }),
  )
  setCover(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: { buffer: Buffer; size: number } | undefined,
  ) {
    return this.events.setCover(user, id, file);
  }

  @Delete('events/:id/cover')
  removeCover(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.events.removeCover(user, id);
  }

  @Get('events/:id/cover')
  @Header('Cache-Control', 'private, max-age=300')
  async cover(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Res() response: Response,
  ) {
    const image = await this.events.getCover(user, id);
    response.setHeader('Content-Type', image.mime);
    response.setHeader('Content-Length', String(image.data.length));
    response.end(image.data);
  }

  @Delete('events/:id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.events.remove(user, id);
  }

  /** Admin: força a conferência dos lembretes (idempotente). */
  @Post('admin/events/send-reminders')
  sendReminders(@CurrentUser() user: AuthenticatedUser) {
    ensureSystemAdmin(user);
    return this.reminders.sendDueReminders();
  }
}
