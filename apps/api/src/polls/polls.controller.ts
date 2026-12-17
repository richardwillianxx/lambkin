import {
  Body,
  Controller,
  Delete,
  Get,
  Ip,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AUTH_THROTTLE } from '../common/throttle';
import {
  CreatePollDto,
  GuestVoteDto,
  ListPollsQueryDto,
  VotePollDto,
} from './dto/poll.dto';
import { PollsService } from './polls.service';

@Controller('polls')
@UseGuards(JwtAuthGuard)
export class PollsController {
  constructor(private readonly polls: PollsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPollsQueryDto,
  ) {
    return this.polls.list(user, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.polls.findOne(user, id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreatePollDto) {
    return this.polls.create(user, dto);
  }

  @Post(':id/vote')
  vote(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: VotePollDto,
  ) {
    return this.polls.vote(user, id, dto);
  }

  @Delete(':id/vote')
  withdraw(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.polls.withdraw(user, id);
  }

  /** Liga o link público (quem não tem conta vota com o nome). */
  @Post(':id/public-link')
  enablePublicLink(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.polls.enablePublicLink(user, id);
  }

  @Delete(':id/public-link')
  disablePublicLink(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.polls.disablePublicLink(user, id);
  }

  @Post(':id/close')
  close(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.polls.close(user, id);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.polls.remove(user, id);
  }
}

/** Link público da enquete (sem login, com limite por IP). */
@Controller('public/polls')
export class PublicPollsController {
  constructor(private readonly polls: PollsService) {}

  @Get(':token')
  @Throttle(AUTH_THROTTLE)
  view(@Param('token') token: string) {
    return this.polls.publicView(token);
  }

  @Post(':token/vote')
  @Throttle(AUTH_THROTTLE)
  vote(
    @Param('token') token: string,
    @Body() dto: GuestVoteDto,
    @Ip() ip: string,
  ) {
    return this.polls.publicVote(token, dto, ip);
  }
}
