import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CancelQuizAttemptDto, SubmitQuizAttemptDto } from './dto/attempt.dto';
import {
  CreateQuizDto,
  UpdateQuizDto,
  UpdateQuizStateDto,
} from './dto/quiz.dto';
import { UpdateQuizStructureDto } from './dto/quiz-structure.dto';
import { QuizAttemptsService } from './quiz-attempts.service';
import { QuizStructureService } from './quiz-structure.service';
import { QuizzesService } from './quizzes.service';

@Controller('ranking')
@UseGuards(JwtAuthGuard)
export class RankingController {
  constructor(private readonly quizAttemptsService: QuizAttemptsService) {}

  @Get()
  getGeneralRanking(
    @CurrentUser()
    user: AuthenticatedUser,
    @Query('congregationId')
    congregationId?: string,
    @Query('limit')
    limit?: string,
  ) {
    const parsedLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);

    return this.quizAttemptsService.getGeneralRanking(
      user,
      parseOptionalCongregationId(congregationId),
      parsedLimit,
    );
  }
}

@Controller('quizzes')
@UseGuards(JwtAuthGuard)
export class QuizzesController {
  constructor(
    private readonly quizzesService: QuizzesService,
    private readonly quizStructureService: QuizStructureService,
    private readonly quizAttemptsService: QuizAttemptsService,
  ) {}

  @Post()
  create(
    @CurrentUser()
    user: AuthenticatedUser,
    @Body()
    dto: CreateQuizDto,
  ) {
    return this.quizzesService.create(user, dto);
  }

  @Get()
  findAll(
    @CurrentUser()
    user: AuthenticatedUser,
  ) {
    return this.quizzesService.findAll(user);
  }

  @Get(':id/my-attempts')
  getMyAttempts(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    quizId: number,
  ) {
    return this.quizAttemptsService.getMyAttempts(user, quizId);
  }

  @Get(':id/attempts/:attemptId')
  getAttemptDetail(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    quizId: number,
    @Param('attemptId', ParseIntPipe)
    attemptId: number,
  ) {
    return this.quizAttemptsService.getAttemptDetail(user, quizId, attemptId);
  }

  @Get(':id/ranking')
  getRanking(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    quizId: number,
    @Query('congregationId')
    congregationId?: string,
  ) {
    const parsedCongregationId =
      this.parseOptionalCongregationId(congregationId);

    return this.quizAttemptsService.getRanking(
      user,
      quizId,
      parsedCongregationId,
    );
  }

  @Get(':id')
  findOne(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    quizId: number,
  ) {
    return this.quizzesService.findOne(user, quizId);
  }

  @Patch(':id')
  update(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    quizId: number,
    @Body()
    dto: UpdateQuizDto,
  ) {
    return this.quizzesService.update(user, quizId, dto);
  }

  @Put(':id/structure')
  updateStructure(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    quizId: number,
    @Body()
    dto: UpdateQuizStructureDto,
  ) {
    return this.quizStructureService.updateStructure(user, quizId, dto);
  }

  @Patch(':id/state')
  updateState(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    quizId: number,
    @Body()
    dto: UpdateQuizStateDto,
  ) {
    return this.quizStructureService.updateState(user, quizId, dto);
  }

  /** Saiu da tela, trocou de aba ou desistiu: a tentativa conta como usada. */
  @Post(':id/attempts/cancel')
  cancelAttempt(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    quizId: number,
    @Body()
    dto: CancelQuizAttemptDto,
  ) {
    return this.quizAttemptsService.cancelAttempt(user, quizId, dto);
  }

  @Post(':id/attempts')
  submitAttempt(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    quizId: number,
    @Body()
    dto: SubmitQuizAttemptDto,
  ) {
    return this.quizAttemptsService.submitAttempt(user, quizId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser()
    user: AuthenticatedUser,
    @Param('id', ParseIntPipe)
    quizId: number,
  ) {
    return this.quizzesService.remove(user, quizId);
  }

  private parseOptionalCongregationId(value?: string) {
    return parseOptionalCongregationId(value);
  }
}

export function parseOptionalCongregationId(value?: string) {
  if (value === undefined || value === '') {
    return undefined;
  }

  const parsedValue = Number(value);

  if (!Number.isInteger(parsedValue) || parsedValue < 1) {
    throw new BadRequestException(
      'congregationId deve ser um número inteiro positivo.',
    );
  }

  return parsedValue;
}
