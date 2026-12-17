import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CongregationQueryDto,
  CreateVideoDto,
  ListVideosQueryDto,
  LookupVideoQueryDto,
  ReorderVideosDto,
  SaveVideoCategoryDto,
  UpdateVideoDto,
} from './dto/video.dto';
import { VideoCategoriesService } from './video-categories.service';
import { VideosService } from './videos.service';

@Controller('videos')
@UseGuards(JwtAuthGuard)
export class VideosController {
  constructor(private readonly videos: VideosService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListVideosQueryDto,
  ) {
    return this.videos.list(user, query);
  }

  @Get('lookup')
  lookup(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: LookupVideoQueryDto,
  ) {
    return this.videos.lookup(user, query.url);
  }

  @Post('reorder')
  reorder(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ReorderVideosDto,
    @Query() query: CongregationQueryDto,
  ) {
    return this.videos.reorder(user, dto, query.congregationId);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.videos.findOne(user, id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateVideoDto) {
    return this.videos.create(user, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVideoDto,
  ) {
    return this.videos.update(user, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.videos.remove(user, id);
  }
}

@Controller('video-categories')
@UseGuards(JwtAuthGuard)
export class VideoCategoriesController {
  constructor(private readonly categories: VideoCategoriesService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: CongregationQueryDto,
  ) {
    return this.categories.list(user, query.congregationId);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SaveVideoCategoryDto,
  ) {
    return this.categories.create(user, dto);
  }

  @Patch(':id')
  rename(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SaveVideoCategoryDto,
  ) {
    return this.categories.rename(user, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.categories.remove(user, id);
  }
}
