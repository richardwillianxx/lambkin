import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AccessTokenPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AUTH_THROTTLE } from '../common/throttle';
import { ChangeMyPasswordDto, UpdateMyProfileDto } from './dto/me.dto';
import { MeService } from './me.service';

@Controller('me')
@UseGuards(JwtAuthGuard)
export class MeController {
  constructor(private readonly meService: MeService) {}

  @Get()
  getProfile(@CurrentUser() user: AccessTokenPayload) {
    return this.meService.getProfile(user);
  }

  @Patch()
  updateProfile(
    @CurrentUser() user: AccessTokenPayload,
    @Body() dto: UpdateMyProfileDto,
  ) {
    return this.meService.updateProfile(user, dto);
  }

  @Get('dependents')
  getDependents(@CurrentUser() user: AccessTokenPayload) {
    return this.meService.getDependents(user);
  }

  @Post('password')
  @Throttle(AUTH_THROTTLE)
  changePassword(
    @CurrentUser() user: AccessTokenPayload,
    @Body() dto: ChangeMyPasswordDto,
  ) {
    return this.meService.changePassword(user, dto);
  }
}
