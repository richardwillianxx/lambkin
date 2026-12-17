import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { assertAllowed, Permissions } from '../common/permissions';
import { PrismaService } from '../prisma/prisma.service';
import { CreateQuizDto, UpdateQuizDto } from './dto/quiz.dto';

const quizListSelect = {
  id: true,
  title: true,
  description: true,
  quiz_state: true,
  max_attempts: true,
  created_by_user_id: true,
  created_at: true,
  updated_at: true,
  users: {
    select: {
      id: true,
      username: true,
      person: {
        select: {
          id: true,
          full_name: true,
          preferred_name: true,
          role: true,
        },
      },
    },
  },
} as const;

@Injectable()
export class QuizzesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Acrescenta à listagem: número de perguntas, pontuação máxima e o
   * desempenho do usuário (tentativas e melhor resultado).
   */
  private async withStats<T extends { id: number; created_by_user_id: number }>(
    user: AuthenticatedUser,
    quizzes: T[],
  ) {
    const quizIds = quizzes.map((quiz) => quiz.id);

    if (quizIds.length === 0) {
      return [];
    }

    const [questionStats, attemptStats, cancelStats] = await Promise.all([
      this.prisma.quiz_questions.groupBy({
        by: ['quiz_id'],
        where: { quiz_id: { in: quizIds }, status: 'A' },
        _count: { _all: true },
        _sum: { points: true },
      }),
      this.prisma.quiz_attempts.groupBy({
        by: ['quiz_id'],
        where: { quiz_id: { in: quizIds }, user_id: user.sub, status: 'A' },
        _count: { _all: true },
        _max: { score: true, correct_answers: true },
      }),
      this.prisma.quiz_cancellations.groupBy({
        by: ['quiz_id'],
        where: { quiz_id: { in: quizIds }, user_id: user.sub },
        _count: { _all: true },
      }),
    ]);

    return quizzes.map((quiz) => {
      const questions = questionStats.find((item) => item.quiz_id === quiz.id);
      const attempts = attemptStats.find((item) => item.quiz_id === quiz.id);
      const cancelled = cancelStats.find((item) => item.quiz_id === quiz.id);

      return {
        ...quiz,
        questionCount: questions?._count._all ?? 0,
        totalPoints: questions?._sum.points ?? 0,
        // Tentativas usadas = respondidas + canceladas (saiu do quiz).
        myAttemptsCount:
          (attempts?._count._all ?? 0) + (cancelled?._count._all ?? 0),
        myCancelledCount: cancelled?._count._all ?? 0,
        myBestScore: attempts?._max.score ?? null,
        myBestCorrectAnswers: attempts?._max.correct_answers ?? null,
        canManage: Permissions.canManageQuiz(user, quiz.created_by_user_id),
      };
    });
  }

  async create(user: AuthenticatedUser, dto: CreateQuizDto) {
    this.ensureCanCreateQuiz(user);

    const quiz = await this.prisma.quizzes.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        quiz_state: 'DRAFT',
        max_attempts: dto.maxAttempts,
        created_by_user_id: user.sub,
        status: 'A',
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'QUIZ_CREATE',
      entityType: 'quiz',
      entityId: quiz.id,
    });

    return quiz;
  }

  async findAll(user: AuthenticatedUser) {
    if (user.isSystemAdmin) {
      const quizzes = await this.prisma.quizzes.findMany({
        where: {
          status: 'A',
        },
        select: quizListSelect,
        orderBy: {
          created_at: 'desc',
        },
      });

      return this.withStats(user, quizzes);
    }

    const quizzes = await this.prisma.quizzes.findMany({
      where: {
        status: 'A',
        OR: [
          {
            quiz_state: 'ACTIVE',
          },
          {
            quiz_state: 'CLOSED',
          },
          {
            created_by_user_id: user.sub,
          },
        ],
      },
      select: quizListSelect,
      orderBy: {
        created_at: 'desc',
      },
    });

    return this.withStats(user, quizzes);
  }

  async findOne(user: AuthenticatedUser, quizId: number) {
    const quiz = await this.getQuizOrThrow(quizId);

    if (quiz.quiz_state === 'DRAFT') {
      this.ensureCanManageQuiz(user, quiz.created_by_user_id);

      const draft = await this.prisma.quizzes.findUnique({
        where: {
          id: quizId,
        },
        select: {
          id: true,
          title: true,
          description: true,
          quiz_state: true,
          max_attempts: true,
          created_by_user_id: true,
          created_at: true,
          updated_at: true,
          quiz_questions: {
            where: {
              status: 'A',
            },
            orderBy: {
              position: 'asc',
            },
            select: {
              id: true,
              question_text: true,
              points: true,
              position: true,
              quiz_options: {
                where: {
                  status: 'A',
                },
                orderBy: {
                  position: 'asc',
                },
                select: {
                  id: true,
                  option_text: true,
                  is_correct: true,
                  position: true,
                },
              },
            },
          },
        },
      });

      const [withStats] = await this.withStats(user, [draft!]);
      return withStats;
    }

    const published = await this.prisma.quizzes.findUnique({
      where: {
        id: quizId,
      },
      select: {
        id: true,
        title: true,
        description: true,
        quiz_state: true,
        max_attempts: true,
        created_by_user_id: true,
        created_at: true,
        updated_at: true,
        quiz_questions: {
          where: {
            status: 'A',
          },
          orderBy: {
            position: 'asc',
          },
          select: {
            id: true,
            question_text: true,
            points: true,
            position: true,
            quiz_options: {
              where: {
                status: 'A',
              },
              orderBy: {
                position: 'asc',
              },
              select: {
                id: true,
                option_text: true,
                position: true,
              },
            },
          },
        },
      },
    });

    const [withStats] = await this.withStats(user, [published!]);
    return withStats;
  }

  async update(user: AuthenticatedUser, quizId: number, dto: UpdateQuizDto) {
    const quiz = await this.getQuizOrThrow(quizId);

    this.ensureCanManageQuiz(user, quiz.created_by_user_id);

    this.ensureQuizIsDraft(quiz.quiz_state);

    const updated = await this.prisma.quizzes.update({
      where: {
        id: quizId,
      },
      data: {
        title: dto.title,
        description: dto.description,
        max_attempts: dto.maxAttempts,
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'QUIZ_UPDATE',
      entityType: 'quiz',
      entityId: quizId,
      metadata: { fields: Object.keys(dto) },
    });

    return updated;
  }

  async remove(user: AuthenticatedUser, quizId: number) {
    const quiz = await this.getQuizOrThrow(quizId);

    this.ensureCanManageQuiz(user, quiz.created_by_user_id);

    this.ensureQuizIsDraft(quiz.quiz_state);

    await this.prisma.quizzes.update({
      where: {
        id: quizId,
      },
      data: {
        status: 'I',
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'QUIZ_DELETE',
      entityType: 'quiz',
      entityId: quizId,
    });

    return {
      message: 'Quiz removido.',
    };
  }

  async getQuizOrThrow(quizId: number) {
    const quiz = await this.prisma.quizzes.findFirst({
      where: {
        id: quizId,
        status: 'A',
      },
    });

    if (!quiz) {
      throw new NotFoundException('Quiz não encontrado.');
    }

    return quiz;
  }

  ensureCanCreateQuiz(user: AuthenticatedUser) {
    assertAllowed(
      Permissions.canCreateQuiz(user),
      'Usuário sem permissão para criar quizzes.',
    );
  }

  /** Criador (que ainda tenha papel de criar quizzes) ou Admin. */
  ensureCanManageQuiz(user: AuthenticatedUser, createdByUserId: number) {
    assertAllowed(
      Permissions.canManageQuiz(user, createdByUserId),
      'Usuário sem permissão para alterar este quiz.',
    );
  }

  ensureQuizIsDraft(quizState: string) {
    if (quizState !== 'DRAFT') {
      throw new BadRequestException(
        'O quiz só pode ser alterado enquanto estiver em rascunho.',
      );
    }
  }
}
