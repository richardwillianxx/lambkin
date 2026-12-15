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
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateRecitativeDto, UpdateRecitativeDto } from './dto/recitative.dto';
import { RecitativesService } from './recitatives.service';

@Controller('recitatives')
@UseGuards(JwtAuthGuard)
export class RecitativesController {
  constructor(private readonly recitativesService: RecitativesService) {}

  @Post()
  create(
    @CurrentUser()
    user: AuthenticatedUser,
    @Body()
    dto: CreateRecitativeDto,
  ) {
    return this.recitativesService.create(user, dto);
  }

  @Get()
  findAll(
    @CurrentUser()
    user: AuthenticatedUser,
  ) {
    return this.recitativesService.findAll(user);
  }

  @Get(':id')
  findOne(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    recitativeId: number,
  ) {
    return this.recitativesService.findOne(user, recitativeId);
  }

  @Patch(':id')
  update(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    recitativeId: number,
    @Body()
    dto: UpdateRecitativeDto,
  ) {
    return this.recitativesService.update(user, recitativeId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    recitativeId: number,
  ) {
    return this.recitativesService.remove(user, recitativeId);
  }
}
