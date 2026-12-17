import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { CancelQuizAttemptDto, SubmitQuizAttemptDto } from './dto/attempt.dto';
import { QuizzesService } from './quizzes.service';

@Injectable()
export class QuizAttemptsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly quizzesService: QuizzesService,
    private readonly audit: AuditService,
  ) {}

  async submitAttempt(
    user: AuthenticatedUser,
    quizId: number,
    dto: SubmitQuizAttemptDto,
  ) {
    const quiz = await this.prisma.quizzes.findFirst({
      where: {
        id: quizId,
        status: 'A',
      },
      include: {
        quiz_questions: {
          where: {
            status: 'A',
          },
          orderBy: {
            position: 'asc',
          },
          include: {
            quiz_options: {
              where: {
                status: 'A',
              },
              orderBy: {
                position: 'asc',
              },
            },
          },
        },
      },
    });

    if (!quiz) {
      throw new NotFoundException('Quiz não encontrado.');
    }

    if (quiz.quiz_state !== 'ACTIVE') {
      throw new BadRequestException(
        'Este quiz não está disponível para novas tentativas.',
      );
    }

    const account = await this.prisma.users.findUnique({
      where: {
        id: user.sub,
      },
      select: {
        id: true,
        status: true,
        person: {
          select: {
            id: true,
            status: true,
            congregation_id: true,
          },
        },
      },
    });

    if (!account || account.status !== 'A' || account.person.status !== 'A') {
      throw new ForbiddenException('Usuário inválido ou inativo.');
    }

    const congregationId = account.person.congregation_id;

    if (!congregationId) {
      throw new BadRequestException(
        'A pessoa precisa pertencer a uma congregação para responder o quiz.',
      );
    }

    const congregation = await this.prisma.congregations.findUnique({
      where: {
        id: congregationId,
      },
    });

    if (!congregation || congregation.status !== 'A') {
      throw new BadRequestException(
        'A congregação da pessoa está inválida ou inativa.',
      );
    }

    const questions = quiz.quiz_questions;

    if (questions.length === 0) {
      throw new BadRequestException('O quiz não possui perguntas.');
    }

    if (dto.answers.length !== questions.length) {
      throw new BadRequestException(
        'Todas as perguntas do quiz devem ser respondidas.',
      );
    }

    const submittedQuestionIds = new Set(
      dto.answers.map((answer) => answer.questionId),
    );

    if (submittedQuestionIds.size !== dto.answers.length) {
      throw new BadRequestException(
        'Uma pergunta não pode ser respondida mais de uma vez na mesma tentativa.',
      );
    }

    const questionMap = new Map(
      questions.map((question) => [question.id, question]),
    );

    const preparedAnswers = dto.answers.map((answer) => {
      const question = questionMap.get(answer.questionId);

      if (!question) {
        throw new BadRequestException(
          'Uma das perguntas enviadas não pertence a este quiz.',
        );
      }

      const selectedOption = question.quiz_options.find(
        (option) => option.id === answer.selectedOptionId,
      );

      if (!selectedOption) {
        throw new BadRequestException(
          'Uma das alternativas selecionadas não pertence à pergunta informada.',
        );
      }

      const isCorrect = selectedOption.is_correct;

      return {
        questionId: question.id,
        selectedOptionId: selectedOption.id,
        isCorrect,
        pointsAwarded: isCorrect ? question.points : 0,
      };
    });

    const score = preparedAnswers.reduce(
      (total, answer) => total + answer.pointsAwarded,
      0,
    );

    const correctAnswers = preparedAnswers.filter(
      (answer) => answer.isCorrect,
    ).length;

    const result = await this.prisma.$transaction(async (tx) => {
      // Trava a linha do usuário: submissões simultâneas do mesmo usuário
      // ficam em fila e a contagem de tentativas não é burlada.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.sub} FOR UPDATE`;

      const attemptsUsed = await this.countUsed(tx, quizId, user.sub);

      if (attemptsUsed >= quiz.max_attempts) {
        throw new BadRequestException(
          'O limite de tentativas deste quiz foi atingido.',
        );
      }

      const attempt = await tx.quiz_attempts.create({
        data: {
          quiz_id: quizId,
          user_id: user.sub,
          congregation_id: congregationId,
          score,
          correct_answers: correctAnswers,
          total_questions: questions.length,
          status: 'A',
        },
      });

      await tx.quiz_answers.createMany({
        data: preparedAnswers.map((answer) => ({
          attempt_id: attempt.id,
          question_id: answer.questionId,
          selected_option_id: answer.selectedOptionId,
          is_correct: answer.isCorrect,
          points_awarded: answer.pointsAwarded,
          status: 'A',
        })),
      });

      return {
        id: attempt.id,
        quizId,
        attemptNumber: attemptsUsed + 1,
        score,
        correctAnswers,
        totalQuestions: questions.length,
        totalPoints: questions.reduce((total, q) => total + q.points, 0),
        attemptsRemaining: quiz.max_attempts - (attemptsUsed + 1),
        createdAt: attempt.created_at,
      };
    });

    await this.audit.log({
      userId: user.sub,
      action: 'QUIZ_ATTEMPT_SUBMIT',
      entityType: 'quiz',
      entityId: quizId,
      metadata: { attemptId: result.id, score: result.score },
    });

    return result;
  }

  /**
   * Revisão de uma tentativa. A alternativa correta só é revelada quando o
   * usuário não pode mais tentar (sem tentativas restantes ou quiz encerrado),
   * para não entregar o gabarito antes da próxima tentativa.
   */
  async getAttemptDetail(
    user: AuthenticatedUser,
    quizId: number,
    attemptId: number,
  ) {
    const attempt = await this.prisma.quiz_attempts.findFirst({
      where: { id: attemptId, quiz_id: quizId, status: 'A' },
      include: {
        quizzes: true,
        quiz_answers: {
          where: { status: 'A' },
          include: {
            quiz_questions: {
              include: {
                quiz_options: { orderBy: { position: 'asc' } },
              },
            },
          },
        },
      },
    });

    if (!attempt) {
      throw new NotFoundException('Tentativa não encontrada.');
    }

    const isOwner = attempt.user_id === user.sub;
    const isManager =
      user.isSystemAdmin || attempt.quizzes.created_by_user_id === user.sub;

    if (!isOwner && !isManager) {
      throw new ForbiddenException(
        'Usuário sem permissão para consultar esta tentativa.',
      );
    }

    const attemptsUsed = await this.countUsed(
      this.prisma,
      quizId,
      attempt.user_id,
    );

    const revealCorrect =
      isManager ||
      attempt.quizzes.quiz_state === 'CLOSED' ||
      attemptsUsed >= attempt.quizzes.max_attempts;

    const answers = attempt.quiz_answers
      .sort((a, b) => a.quiz_questions.position - b.quiz_questions.position)
      .map((answer) => {
        const question = answer.quiz_questions;
        const correct = question.quiz_options.find(
          (option) => option.is_correct,
        );

        return {
          questionId: question.id,
          questionText: question.question_text,
          position: question.position,
          points: question.points,
          pointsAwarded: answer.points_awarded,
          isCorrect: answer.is_correct,
          selectedOptionId: answer.selected_option_id,
          correctOptionId: revealCorrect ? (correct?.id ?? null) : null,
          options: question.quiz_options.map((option) => ({
            id: option.id,
            optionText: option.option_text,
            position: option.position,
          })),
        };
      });

    return {
      id: attempt.id,
      quizId,
      quizTitle: attempt.quizzes.title,
      quizState: attempt.quizzes.quiz_state,
      score: attempt.score,
      correctAnswers: attempt.correct_answers,
      totalQuestions: attempt.total_questions,
      totalPoints: answers.reduce((total, answer) => total + answer.points, 0),
      createdAt: attempt.created_at,
      attemptsUsed,
      maxAttempts: attempt.quizzes.max_attempts,
      correctAnswersRevealed: revealCorrect,
      answers,
    };
  }

  /**
   * Ranking geral: soma da melhor tentativa de cada usuário em cada quiz
   * publicado (ativo ou encerrado). Desempate: acertos, número de quizzes,
   * data da primeira melhor tentativa e id do usuário.
   */
  async getGeneralRanking(
    user: AuthenticatedUser,
    congregationId?: number,
    limit = 50,
  ) {
    const congregationFilter =
      congregationId !== undefined
        ? Prisma.sql`AND qa.congregation_id = ${congregationId}`
        : Prisma.empty;

    const rows = await this.prisma.$queryRaw<
      {
        user_id: number;
        total_score: bigint | number;
        total_correct: bigint | number;
        quizzes_count: bigint | number;
        first_at: Date;
      }[]
    >`
      WITH best AS (
        SELECT
          qa.user_id,
          qa.score,
          qa.correct_answers,
          qa.created_at,
          ROW_NUMBER() OVER (
            PARTITION BY qa.user_id, qa.quiz_id
            ORDER BY qa.score DESC, qa.correct_answers DESC, qa.created_at ASC, qa.id ASC
          ) AS rn
        FROM quiz_attempts qa
        INNER JOIN quizzes q ON q.id = qa.quiz_id
        WHERE qa.status = 'A'
          AND q.status = 'A'
          AND q.quiz_state IN ('ACTIVE', 'CLOSED')
          ${congregationFilter}
      )
      SELECT
        user_id,
        SUM(score) AS total_score,
        SUM(correct_answers) AS total_correct,
        COUNT(*) AS quizzes_count,
        MIN(created_at) AS first_at
      FROM best
      WHERE rn = 1
      GROUP BY user_id
      ORDER BY total_score DESC, total_correct DESC, quizzes_count DESC, first_at ASC, user_id ASC
    `;

    const ranked = rows.map((row, index) => ({
      position: index + 1,
      userId: Number(row.user_id),
      totalScore: Number(row.total_score),
      totalCorrectAnswers: Number(row.total_correct),
      quizzesCount: Number(row.quizzes_count),
    }));

    const top = ranked.slice(0, limit);
    const me = ranked.find((entry) => entry.userId === user.sub) ?? null;

    const userIds = [
      ...new Set([
        ...top.map((entry) => entry.userId),
        ...(me ? [me.userId] : []),
      ]),
    ];

    const users = await this.prisma.users.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        username: true,
        person: {
          select: {
            id: true,
            full_name: true,
            preferred_name: true,
            congregations: { select: { id: true, name: true } },
          },
        },
      },
    });

    const withUser = <T extends { userId: number }>(entry: T) => ({
      ...entry,
      user: users.find((item) => item.id === entry.userId) ?? null,
    });

    return {
      congregationId: congregationId ?? null,
      totalParticipants: ranked.length,
      items: top.map(withUser),
      me: me ? withUser(me) : null,
    };
  }

  /**
   * Cancela o quiz em andamento (saiu da tela, trocou de aba ou desistiu).
   * A tentativa conta como usada, mas não entra no ranking.
   */
  async cancelAttempt(
    user: AuthenticatedUser,
    quizId: number,
    dto: CancelQuizAttemptDto,
  ) {
    const quiz = await this.quizzesService.getQuizOrThrow(quizId);

    if (quiz.quiz_state !== 'ACTIVE') {
      throw new BadRequestException('Este quiz não está aberto.');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.sub} FOR UPDATE`;

      const used = await this.countUsed(tx, quizId, user.sub);
      if (used >= quiz.max_attempts) {
        // Já não tinha tentativa: nada a cancelar.
        return { attemptsRemaining: 0, recorded: false };
      }

      await tx.quiz_cancellations.create({
        data: { quiz_id: quizId, user_id: user.sub, reason: dto.reason },
      });

      return {
        attemptsRemaining: quiz.max_attempts - (used + 1),
        recorded: true,
      };
    });

    if (result.recorded) {
      await this.audit.log({
        userId: user.sub,
        action: 'QUIZ_ATTEMPT_CANCEL',
        entityType: 'quiz',
        entityId: quizId,
        metadata: { reason: dto.reason },
      });
    }

    return result;
  }

  /** Tentativas usadas = respondidas + canceladas. */
  private async countUsed(
    db: Pick<Prisma.TransactionClient, 'quiz_attempts' | 'quiz_cancellations'>,
    quizId: number,
    userId: number,
  ) {
    const [attempts, cancellations] = await Promise.all([
      db.quiz_attempts.count({
        where: { quiz_id: quizId, user_id: userId, status: 'A' },
      }),
      db.quiz_cancellations.count({
        where: { quiz_id: quizId, user_id: userId },
      }),
    ]);
    return attempts + cancellations;
  }

  async getMyAttempts(user: AuthenticatedUser, quizId: number) {
    const quiz = await this.quizzesService.getQuizOrThrow(quizId);

    if (quiz.quiz_state === 'DRAFT') {
      this.quizzesService.ensureCanManageQuiz(user, quiz.created_by_user_id);
    }

    return this.prisma.quiz_attempts.findMany({
      where: {
        quiz_id: quizId,
        user_id: user.sub,
        status: 'A',
      },
      select: {
        id: true,
        score: true,
        correct_answers: true,
        total_questions: true,
        congregation_id: true,
        created_at: true,
      },
      orderBy: {
        created_at: 'desc',
      },
    });
  }

  async getRanking(
    user: AuthenticatedUser,
    quizId: number,
    congregationId?: number,
  ) {
    const quiz = await this.quizzesService.getQuizOrThrow(quizId);

    if (quiz.quiz_state === 'DRAFT') {
      this.quizzesService.ensureCanManageQuiz(user, quiz.created_by_user_id);
    }

    const attempts = await this.prisma.quiz_attempts.findMany({
      where: {
        quiz_id: quizId,
        status: 'A',
        ...(congregationId !== undefined
          ? {
              congregation_id: congregationId,
            }
          : {}),
      },
      select: {
        id: true,
        user_id: true,
        congregation_id: true,
        score: true,
        correct_answers: true,
        total_questions: true,
        created_at: true,
        users: {
          select: {
            id: true,
            username: true,
            person: {
              select: {
                id: true,
                full_name: true,
                preferred_name: true,
              },
            },
          },
        },
      },
      orderBy: [
        {
          score: 'desc',
        },
        {
          correct_answers: 'desc',
        },
        {
          created_at: 'asc',
        },
        {
          id: 'asc',
        },
      ],
    });

    const bestByUser = new Map<number, (typeof attempts)[number]>();

    for (const attempt of attempts) {
      if (!bestByUser.has(attempt.user_id)) {
        bestByUser.set(attempt.user_id, attempt);
      }
    }

    return Array.from(bestByUser.values()).map((attempt, index) => ({
      position: index + 1,
      attemptId: attempt.id,
      user: attempt.users,
      congregationId: attempt.congregation_id,
      score: attempt.score,
      correctAnswers: attempt.correct_answers,
      totalQuestions: attempt.total_questions,
      createdAt: attempt.created_at,
    }));
  }
}
