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
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CreatePostDto,
  ListPostsQueryDto,
  ListReactedQueryDto,
  PinPostDto,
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
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreatePostDto) {
    return this.postsService.create(user, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPostsQueryDto,
  ) {
    return this.postsService.findAll(user, query);
  }

  /** Minhas curtidas (rota antes de :id). */
  @Get('reacted')
  findReactedByMe(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListReactedQueryDto,
  ) {
    return this.postsService.findReactedByMe(user, query);
  }

  /** Avisos fixados no topo do feed (rota antes de :id). */
  @Get('pinned')
  findPinned(@CurrentUser() user: AuthenticatedUser) {
    return this.postsService.findPinned(user);
  }

  @Post(':id/pin')
  pin(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: PinPostDto,
  ) {
    return this.postsService.pin(user, id, dto);
  }

  @Delete(':id/pin')
  unpin(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.postsService.unpin(user, id);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.postsService.findOne(user, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostDto,
  ) {
    return this.postsService.update(user, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.postsService.remove(user, id);
  }

  @Post(':id/reaction')
  react(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReactToPostDto,
  ) {
    return this.postsService.react(user, id, dto);
  }

  @Delete(':id/reaction')
  removeReaction(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.postsService.removeReaction(user, id);
  }

  @Post(':id/media')
  attachMedia(
    @CurrentUser()
    user: AuthenticatedUser,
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
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    postId: number,
    @Param('mediaId', ParseIntPipe)
    mediaId: number,
  ) {
    return this.postsService.detachMedia(user, postId, mediaId);
  }
}
