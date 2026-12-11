import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ensureSystemAdmin } from '../common/system-admin';
import { BirthdaysService } from './birthdays.service';
import { ListBirthdaysQueryDto } from './dto/list-birthdays.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class BirthdaysController {
  constructor(private readonly birthdays: BirthdaysService) {}

  /** Aniversariantes do mês na sua congregação (só dia e mês). */
  @Get('birthdays')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListBirthdaysQueryDto,
  ) {
    return this.birthdays.list(user, query);
  }

  /** Admin: força a conferência dos avisos de hoje (idempotente). */
  @Post('admin/birthdays/notify-today')
  notifyToday(@CurrentUser() user: AuthenticatedUser) {
    ensureSystemAdmin(user);
    return this.birthdays.notifyToday();
  }
}
