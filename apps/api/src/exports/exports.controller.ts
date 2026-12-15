import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  ExportPeopleQueryDto,
  ExportRankingQueryDto,
  ExportRecitativesQueryDto,
} from './dto/export.dto';
import { ExportsService, type ExportFile } from './exports.service';

const XLSX =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function send(response: Response, file: ExportFile) {
  response.setHeader('Content-Type', XLSX);
  response.setHeader(
    'Content-Disposition',
    `attachment; filename="${file.filename}"`,
  );
  response.setHeader('Cache-Control', 'no-store');
  response.send(file.buffer);
}

/** Planilhas da administração (só admin). */
@Controller('admin/exports')
@UseGuards(JwtAuthGuard)
export class ExportsController {
  constructor(private readonly exportsService: ExportsService) {}

  @Get('people.xlsx')
  async people(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ExportPeopleQueryDto,
    @Res() response: Response,
  ) {
    send(response, await this.exportsService.peopleSheet(user, query));
  }

  @Get('ranking.xlsx')
  async ranking(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ExportRankingQueryDto,
    @Res() response: Response,
  ) {
    send(response, await this.exportsService.rankingSheet(user, query));
  }

  @Get('recitatives.xlsx')
  async recitatives(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ExportRecitativesQueryDto,
    @Res() response: Response,
  ) {
    send(response, await this.exportsService.recitativesSheet(user, query));
  }
}
