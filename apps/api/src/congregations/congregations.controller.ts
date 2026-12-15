import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AccessTokenPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ensureSystemAdmin } from '../common/system-admin';
import { CongregationsService } from './congregations.service';
import {
  CreateCongregationDto,
  UpdateCongregationDto,
} from './dto/congregation.dto';

@Controller('congregations')
@UseGuards(JwtAuthGuard)
export class CongregationsController {
  constructor(private readonly congregationsService: CongregationsService) {}

  @Get()
  findAll(@CurrentUser() user: AccessTokenPayload) {
    return this.congregationsService.findAll(user);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.congregationsService.findOne(user, id);
  }

  @Post()
  create(
    @CurrentUser() user: AccessTokenPayload,
    @Body() dto: CreateCongregationDto,
  ) {
    ensureSystemAdmin(user);
    return this.congregationsService.create(user, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCongregationDto,
  ) {
    ensureSystemAdmin(user);
    return this.congregationsService.update(user, id, dto);
  }
}
