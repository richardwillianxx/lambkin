import {
  Body,
  Controller,
  Delete,
  Get,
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
  AcceptInviteDto,
  CreateInviteDto,
  ListInviteRequestsQueryDto,
} from './dto/invite.dto';
import { InvitesService } from './invites.service';

/** Rotas públicas do link do convite (sem login, com limite por IP). */
@Controller('invites')
export class PublicInvitesController {
  constructor(private readonly invites: InvitesService) {}

  @Get(':token')
  @Throttle(AUTH_THROTTLE)
  preview(@Param('token') token: string) {
    return this.invites.preview(token);
  }

  @Post(':token/accept')
  @Throttle(AUTH_THROTTLE)
  accept(@Param('token') token: string, @Body() dto: AcceptInviteDto) {
    return this.invites.accept(token, dto);
  }
}

/** Administração dos convites e dos pedidos. */
@Controller('admin')
@UseGuards(JwtAuthGuard)
export class AdminInvitesController {
  constructor(private readonly invites: InvitesService) {}

  @Get('invites')
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.invites.list(user);
  }

  @Post('invites')
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateInviteDto) {
    return this.invites.create(user, dto);
  }

  @Delete('invites/:id')
  revoke(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.invites.revoke(user, id);
  }

  @Get('invite-requests')
  listRequests(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListInviteRequestsQueryDto,
  ) {
    return this.invites.listRequests(user, query);
  }

  @Get('invite-requests/pending-count')
  pendingCount(@CurrentUser() user: AuthenticatedUser) {
    return this.invites.pendingCount(user);
  }

  @Post('invite-requests/:id/approve')
  approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.invites.approve(user, id);
  }

  @Post('invite-requests/:id/reject')
  reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.invites.reject(user, id);
  }
}
