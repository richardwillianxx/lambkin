import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AUTH_THROTTLE } from '../common/throttle';
import { ChangeMyPasswordDto, UpdateMyProfileDto } from './dto/me.dto';
import { MeService } from './me.service';
import { SessionsService } from './sessions.service';

@Controller('me')
@UseGuards(JwtAuthGuard)
export class MeController {
  constructor(
    private readonly meService: MeService,
    private readonly sessions: SessionsService,
  ) {}

  /** Onde estou conectado. */
  @Get('sessions')
  listSessions(@CurrentUser() user: AuthenticatedUser) {
    return this.sessions.list(user);
  }

  /** Sair de todos os outros aparelhos (rota antes de :id). */
  @Post('sessions/revoke-others')
  revokeOtherSessions(@CurrentUser() user: AuthenticatedUser) {
    return this.sessions.revokeOthers(user);
  }

  /** Sair de um aparelho. */
  @Delete('sessions/:id')
  revokeSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.sessions.revoke(user, id);
  }

  @Get()
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.meService.getProfile(user);
  }

  @Patch()
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMyProfileDto,
  ) {
    return this.meService.updateProfile(user, dto);
  }

  @Get('dependents')
  getDependents(@CurrentUser() user: AuthenticatedUser) {
    return this.meService.getDependents(user);
  }

  @Post('password')
  @Throttle(AUTH_THROTTLE)
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangeMyPasswordDto,
  ) {
    return this.meService.changePassword(user, dto);
  }
}
