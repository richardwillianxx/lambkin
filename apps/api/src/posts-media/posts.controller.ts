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
import { CurrentUser } from '../auth/current-user.decorator';
import type { AccessTokenPayload } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CreatePostDto,
  ListPostsQueryDto,
  UpdatePostDto,
} from './dto/post.dto';
import { ReactToPostDto } from './dto/reaction.dto';
import { PostsService } from './posts.service';
import { AttachMediaDto } from './dto/media.dto';

@Controller('posts')
@UseGuards(JwtAuthGuard)
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  create(@CurrentUser() user: AccessTokenPayload, @Body() dto: CreatePostDto) {
    return this.postsService.create(user, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: AccessTokenPayload,
    @Query() query: ListPostsQueryDto,
  ) {
    return this.postsService.findAll(user, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.postsService.findOne(user, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostDto,
  ) {
    return this.postsService.update(user, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.postsService.remove(user, id);
  }

  @Post(':id/reaction')
  react(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReactToPostDto,
  ) {
    return this.postsService.react(user, id, dto);
  }

  @Delete(':id/reaction')
  removeReaction(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.postsService.removeReaction(user, id);
  }

  @Post(':id/media')
  attachMedia(
    @CurrentUser()
    user: AccessTokenPayload,
    @Param('id', ParseIntPipe)
    postId: number,
    @Body()
    dto: AttachMediaDto,
  ) {
    return this.postsService.attachMedia(user, postId, dto);
  }

  @Delete(':id/media/:mediaId')
  detachMedia(
    @CurrentUser()
    user: AccessTokenPayload,
    @Param('id', ParseIntPipe)
    postId: number,
    @Param('mediaId', ParseIntPipe)
    mediaId: number,
  ) {
    return this.postsService.detachMedia(user, postId, mediaId);
  }
}
