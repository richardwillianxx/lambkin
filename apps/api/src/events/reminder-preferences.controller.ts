import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateReminderPreferencesDto } from './dto/reminder-preferences.dto';
import { ReminderPreferencesService } from './reminder-preferences.service';

/** Meus lembretes da agenda: quando avisar e de quais tipos de evento. */
@Controller('me/event-reminders')
@UseGuards(JwtAuthGuard)
export class ReminderPreferencesController {
  constructor(private readonly preferences: ReminderPreferencesService) {}

  @Get()
  get(@CurrentUser() user: AuthenticatedUser) {
    return this.preferences.get(user.sub);
  }

  @Put()
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateReminderPreferencesDto,
  ) {
    return this.preferences.update(user.sub, dto);
  }
}
