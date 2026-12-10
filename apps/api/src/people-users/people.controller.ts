import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AccessTokenPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ensureSystemAdmin } from '../common/system-admin';
import { LinkGuardianDto } from './dto/guardian.dto';
import {
  CreatePersonDto,
  ListPeopleQueryDto,
  UpdatePersonDto,
} from './dto/person.dto';
import {
  CreateUserDto,
  ListUsersQueryDto,
  MarkVerifiedDto,
  ResetUserPasswordDto,
  UpdateUserDto,
} from './dto/user.dto';
import { PeopleService } from './people.service';

/**
 * Cadastro de pessoas, contas e responsáveis. Tudo restrito ao System Admin:
 * dados pessoais (contato, endereço, nascimento) não ficam expostos a todos.
 * O próprio usuário consulta e edita seus dados em /me.
 */
@Controller('people')
@UseGuards(JwtAuthGuard)
export class PeopleController {
  constructor(private readonly peopleService: PeopleService) {}

  @Post()
  create(
    @CurrentUser() user: AccessTokenPayload,
    @Body() dto: CreatePersonDto,
  ) {
    ensureSystemAdmin(user);
    return this.peopleService.createPerson(user, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: AccessTokenPayload,
    @Query() query: ListPeopleQueryDto,
  ) {
    ensureSystemAdmin(user);
    return this.peopleService.findAll(query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    ensureSystemAdmin(user);
    return this.peopleService.findOne(id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePersonDto,
  ) {
    ensureSystemAdmin(user);
    return this.peopleService.updatePerson(user, id, dto);
  }

  @Post(':id/account')
  createAccount(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateUserDto,
  ) {
    ensureSystemAdmin(user);
    return this.peopleService.createAccount(user, id, dto);
  }

  @Patch(':id/account')
  updateAccount(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ) {
    ensureSystemAdmin(user);
    return this.peopleService.updateAccount(user, id, dto);
  }

  @Post(':id/account/password')
  resetAccountPassword(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ResetUserPasswordDto,
  ) {
    ensureSystemAdmin(user);
    return this.peopleService.resetAccountPassword(user, id, dto);
  }

  @Post(':id/account/verify')
  markAccountVerified(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: MarkVerifiedDto,
  ) {
    ensureSystemAdmin(user);
    return this.peopleService.markAccountVerified(user, id, dto);
  }

  @Post(':id/guardians')
  linkGuardian(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: LinkGuardianDto,
  ) {
    ensureSystemAdmin(user);
    return this.peopleService.linkGuardian(user, id, dto);
  }

  @Delete(':id/guardians/:guardianId')
  unlinkGuardian(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Param('guardianId', ParseIntPipe) guardianId: number,
  ) {
    ensureSystemAdmin(user);
    return this.peopleService.unlinkGuardian(user, id, guardianId);
  }
}

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly peopleService: PeopleService) {}

  @Get()
  findAll(
    @CurrentUser() user: AccessTokenPayload,
    @Query() query: ListUsersQueryDto,
  ) {
    ensureSystemAdmin(user);
    return this.peopleService.findAllAccounts(query);
  }
}
