import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CreateReportDto,
  ListReportsQueryDto,
  ResolveReportDto,
} from './dto/report.dto';
import { ModerationService } from './moderation.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class ModerationController {
  constructor(private readonly moderation: ModerationService) {}

  /** Qualquer usuário: denunciar publicação ou comentário. */
  @Post('reports')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  report(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateReportDto) {
    return this.moderation.report(user, dto);
  }

  /** Admin: fila agrupada por conteúdo. */
  @Get('admin/reports')
  queue(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListReportsQueryDto,
  ) {
    return this.moderation.queue(user, query);
  }

  /** Admin: quantos conteúdos aguardam decisão (selo no menu). */
  @Get('admin/reports/pending-count')
  pendingCount(@CurrentUser() user: AuthenticatedUser) {
    return this.moderation.pendingCount(user);
  }

  /** Admin: ocultar ou manter. */
  @Post('admin/reports/resolve')
  resolve(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ResolveReportDto,
  ) {
    return this.moderation.resolve(user, dto);
  }
}
