import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { assertAllowed, Permissions } from '../common/permissions';
import { NotificationType } from '../notifications/in-app-notification.types';
import { InAppNotificationsService } from '../notifications/in-app-notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePollDto,
  GuestVoteDto,
  ListPollsQueryDto,
  ResultsVisibility,
  VotePollDto,
} from './dto/poll.dto';

const MAX_CLOSE_DAYS = 90;

/** Chave do nome: sem acentos, espaços extras e maiúsculas ("José " = "jose"). */
export function guestKey(name: string) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .slice(0, 80);
}
const LIST_LIMIT = 50;

const pollInclude = {
  poll_options: { orderBy: { position: 'asc' } },
  users: {
    select: {
      id: true,
      person: { select: { preferred_name: true, full_name: true } },
    },
  },
} satisfies Prisma.pollsInclude;

type PollRecord = Prisma.pollsGetPayload<{ include: typeof pollInclude }>;

/**
 * Enquetes da congregação, numa aba própria.
 * Ministério, Auxiliar ou Admin criam; todos da congregação votam.
 * Votos são anônimos: ninguém vê quem votou em quê, só os totais.
 */
@Injectable()
export class PollsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: InAppNotificationsService,
  ) {}

  async list(user: AuthenticatedUser, query: ListPollsQueryDto) {
    const congregationId =
      user.isSystemAdmin && query.congregationId
        ? query.congregationId
        : user.congregationId;
    const now = new Date();
    const open: Prisma.pollsWhereInput = {
      closed_at: null,
      OR: [{ closes_at: null }, { closes_at: { gt: now } }],
    };
    const closed: Prisma.pollsWhereInput = {
      OR: [{ closed_at: { not: null } }, { closes_at: { lte: now } }],
    };

    const polls = await this.prisma.polls.findMany({
      where: {
        congregation_id: congregationId,
        status: 'A',
        ...(query.status === 'closed' ? closed : open),
      },
      include: pollInclude,
      orderBy: { id: 'desc' },
      take: LIST_LIMIT,
    });

    return Promise.all(polls.map((poll) => this.present(poll, user)));
  }

  async findOne(user: AuthenticatedUser, id: number) {
    const poll = await this.getVisiblePoll(user, id);
    return this.present(poll, user);
  }

  async create(user: AuthenticatedUser, dto: CreatePollDto) {
    const congregationId =
      user.isSystemAdmin && dto.congregationId
        ? dto.congregationId
        : user.congregationId;

    assertAllowed(
      Permissions.canPostForCongregation(user, congregationId),
      'Só Ministério, Auxiliar ou Admin criam enquetes.',
    );

    const normalized = dto.options.map((option) => option.toLowerCase());
    if (new Set(normalized).size !== normalized.length) {
      throw new BadRequestException('Há opções repetidas.');
    }

    let closesAt: Date | null = null;
    if (dto.closesAt) {
      closesAt = new Date(dto.closesAt);
      const now = Date.now();
      if (closesAt.getTime() <= now) {
        throw new BadRequestException('O encerramento deve ser no futuro.');
      }
      if (closesAt.getTime() > now + MAX_CLOSE_DAYS * 86_400_000) {
        throw new BadRequestException(
          `Uma enquete pode ficar aberta por até ${MAX_CLOSE_DAYS} dias.`,
        );
      }
    }

    const congregation = await this.prisma.congregations.findUnique({
      where: { id: congregationId },
      select: { status: true },
    });
    if (!congregation || congregation.status !== 'A') {
      throw new BadRequestException('Congregação inválida ou inativa.');
    }

    const poll = await this.prisma.polls.create({
      data: {
        congregation_id: congregationId,
        created_by_user_id: user.sub,
        question: dto.question,
        description: dto.description ?? null,
        allow_multiple: dto.allowMultiple ?? false,
        results_visibility:
          dto.resultsVisibility ?? ResultsVisibility.AFTER_VOTE,
        closes_at: closesAt,
        poll_options: {
          create: dto.options.map((text, index) => ({
            option_text: text,
            position: index + 1,
          })),
        },
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'POLL_CREATE',
      entityType: 'poll',
      entityId: poll.id,
      metadata: { congregationId, options: dto.options.length },
    });

    await this.notifications.notifyMany(
      await this.notifications.congregationUserIds(congregationId),
      {
        actorUserId: user.sub,
        type: NotificationType.POLL_CREATED,
        entityType: 'poll',
        entityId: poll.id,
        preview: dto.question,
      },
    );

    return this.findOne(user, poll.id);
  }

  /** Vota (ou troca o voto) enquanto a enquete está aberta. */
  async vote(user: AuthenticatedUser, id: number, dto: VotePollDto) {
    const poll = await this.getVisiblePoll(user, id);
    this.ensureCanVote(user, poll);

    const optionIds = [...new Set(dto.optionIds)];
    const valid = new Set(poll.poll_options.map((option) => option.id));

    if (optionIds.some((optionId) => !valid.has(optionId))) {
      throw new BadRequestException('Opção inválida para esta enquete.');
    }
    if (!poll.allow_multiple && optionIds.length !== 1) {
      throw new BadRequestException('Escolha só uma opção.');
    }

    await this.prisma.$transaction([
      this.prisma.poll_votes.deleteMany({
        where: { poll_id: id, user_id: user.sub },
      }),
      this.prisma.poll_votes.createMany({
        data: optionIds.map((optionId) => ({
          poll_id: id,
          option_id: optionId,
          user_id: user.sub,
        })),
      }),
    ]);

    return this.findOne(user, id);
  }

  /** Tira o voto enquanto a enquete está aberta. */
  async withdraw(user: AuthenticatedUser, id: number) {
    const poll = await this.getVisiblePoll(user, id);
    this.ensureCanVote(user, poll);

    await this.prisma.poll_votes.deleteMany({
      where: { poll_id: id, user_id: user.sub },
    });

    return this.findOne(user, id);
  }

  async close(user: AuthenticatedUser, id: number) {
    const poll = await this.getVisiblePoll(user, id);
    this.ensureCanManage(user, poll);

    if (!this.isOpen(poll)) {
      throw new BadRequestException('Esta enquete já está encerrada.');
    }

    await this.prisma.polls.update({
      where: { id },
      data: { closed_at: new Date() },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'POLL_CLOSE',
      entityType: 'poll',
      entityId: id,
    });

    return this.findOne(user, id);
  }

  async remove(user: AuthenticatedUser, id: number) {
    const poll = await this.getVisiblePoll(user, id);
    this.ensureCanManage(user, poll);

    await this.prisma.polls.update({
      where: { id },
      data: { status: 'I' },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'POLL_DELETE',
      entityType: 'poll',
      entityId: id,
    });

    return { ok: true };
  }

  /** Liga o link público (gera o token na primeira vez). */
  async enablePublicLink(user: AuthenticatedUser, id: number) {
    const poll = await this.getVisiblePoll(user, id);
    this.ensureCanManage(user, poll);

    if (!poll.public_token) {
      await this.prisma.polls.update({
        where: { id },
        data: { public_token: randomBytes(24).toString('base64url') },
      });
      await this.audit.log({
        userId: user.sub,
        action: 'POLL_PUBLIC_LINK_ON',
        entityType: 'poll',
        entityId: id,
      });
    }

    return this.findOne(user, id);
  }

  /** Desliga o link público (o link antigo para de funcionar). */
  async disablePublicLink(user: AuthenticatedUser, id: number) {
    const poll = await this.getVisiblePoll(user, id);
    this.ensureCanManage(user, poll);

    await this.prisma.polls.update({
      where: { id },
      data: { public_token: null },
    });
    await this.audit.log({
      userId: user.sub,
      action: 'POLL_PUBLIC_LINK_OFF',
      entityType: 'poll',
      entityId: id,
    });

    return this.findOne(user, id);
  }

  /** Página pública do link (sem login). */
  async publicView(token: string) {
    const poll = await this.getPublicPoll(token);
    return this.presentPublic(poll, false);
  }

  /** Voto de quem não tem conta: um por nome em cada enquete. */
  async publicVote(token: string, dto: GuestVoteDto, ip: string | null) {
    const poll = await this.getPublicPoll(token);

    if (!this.isOpen(poll)) {
      throw new BadRequestException('Esta enquete está encerrada.');
    }

    const optionIds = [...new Set(dto.optionIds)];
    const valid = new Set(poll.poll_options.map((option) => option.id));
    if (optionIds.some((optionId) => !valid.has(optionId))) {
      throw new BadRequestException('Opção inválida para esta enquete.');
    }
    if (!poll.allow_multiple && optionIds.length !== 1) {
      throw new BadRequestException('Escolha só uma opção.');
    }

    const name = dto.name.replace(/\s+/g, ' ').trim();
    const key = guestKey(name);

    try {
      await this.prisma.poll_guest_voters.create({
        data: {
          poll_id: poll.id,
          voter_name: name,
          voter_key: key,
          ip_address: ip?.slice(0, 45) ?? null,
          poll_guest_votes: {
            create: optionIds.map((optionId) => ({ option_id: optionId })),
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Alguém com esse nome já votou nesta enquete.',
        );
      }
      throw error;
    }

    return this.presentPublic(poll, true);
  }

  private async getPublicPoll(token: string) {
    const poll =
      token && token.length <= 43
        ? await this.prisma.polls.findUnique({
            where: { public_token: token },
            include: {
              ...pollInclude,
              congregations: { select: { name: true } },
            },
          })
        : null;

    if (!poll || poll.status !== 'A') {
      throw new NotFoundException(
        'Link de enquete inválido ou desativado. Peça um novo link para quem enviou.',
      );
    }
    return poll;
  }

  private async presentPublic(
    poll: PollRecord & { congregations: { name: string } },
    justVoted: boolean,
  ) {
    const isOpen = this.isOpen(poll);
    const canSeeResults =
      !isOpen ||
      poll.results_visibility === 'ALWAYS' ||
      (poll.results_visibility === 'AFTER_VOTE' && justVoted);

    let total = 0;
    const countByOption = new Map<number, number>();
    if (canSeeResults) {
      const [counts, guestCounts, voters, guests] = await Promise.all([
        this.prisma.poll_votes.groupBy({
          by: ['option_id'],
          where: { poll_id: poll.id },
          _count: { _all: true },
        }),
        this.prisma.poll_guest_votes.groupBy({
          by: ['option_id'],
          where: { voter: { poll_id: poll.id } },
          _count: { _all: true },
        }),
        this.prisma.poll_votes.groupBy({
          by: ['user_id'],
          where: { poll_id: poll.id },
        }),
        this.prisma.poll_guest_voters.count({ where: { poll_id: poll.id } }),
      ]);
      total = voters.length + guests;
      for (const item of [...counts, ...guestCounts]) {
        countByOption.set(
          item.option_id,
          (countByOption.get(item.option_id) ?? 0) + item._count._all,
        );
      }
    }

    return {
      question: poll.question,
      description: poll.description,
      congregationName: poll.congregations.name,
      allowMultiple: poll.allow_multiple,
      resultsVisibility: poll.results_visibility,
      closesAt: poll.closes_at,
      isOpen,
      voted: justVoted,
      canSeeResults,
      totalVoters: canSeeResults ? total : null,
      options: poll.poll_options.map((option) => {
        const votes = countByOption.get(option.id) ?? 0;
        return {
          id: option.id,
          text: option.option_text,
          votes: canSeeResults ? votes : null,
          percent: canSeeResults
            ? total > 0
              ? Math.round((votes / total) * 100)
              : 0
            : null,
        };
      }),
    };
  }

  private async present(poll: PollRecord, user: AuthenticatedUser) {
    const [counts, myVotes, voters, guestCounts, guests] = await Promise.all([
      this.prisma.poll_votes.groupBy({
        by: ['option_id'],
        where: { poll_id: poll.id },
        _count: { _all: true },
      }),
      this.prisma.poll_votes.findMany({
        where: { poll_id: poll.id, user_id: user.sub },
        select: { option_id: true },
      }),
      this.prisma.poll_votes.groupBy({
        by: ['user_id'],
        where: { poll_id: poll.id },
      }),
      this.prisma.poll_guest_votes.groupBy({
        by: ['option_id'],
        where: { voter: { poll_id: poll.id } },
        _count: { _all: true },
      }),
      this.prisma.poll_guest_voters.findMany({
        where: { poll_id: poll.id },
        include: { poll_guest_votes: { select: { option_id: true } } },
        orderBy: { id: 'asc' },
      }),
    ]);

    const isOpen = this.isOpen(poll);
    const hasVoted = myVotes.length > 0;
    const canManage = Permissions.canPostForCongregation(
      user,
      poll.congregation_id,
    );
    const canSeeResults =
      canManage ||
      !isOpen ||
      poll.results_visibility === 'ALWAYS' ||
      (poll.results_visibility === 'AFTER_VOTE' && hasVoted);

    // Votos de dentro (anônimos) + votos de fora (pelo link, com nome).
    const totalVoters = voters.length + guests.length;
    const countByOption = new Map(
      counts.map((item) => [item.option_id, item._count._all]),
    );
    for (const item of guestCounts) {
      countByOption.set(
        item.option_id,
        (countByOption.get(item.option_id) ?? 0) + item._count._all,
      );
    }

    return {
      id: poll.id,
      congregationId: poll.congregation_id,
      question: poll.question,
      description: poll.description,
      allowMultiple: poll.allow_multiple,
      resultsVisibility: poll.results_visibility,
      closesAt: poll.closes_at,
      closedAt: poll.closed_at,
      createdAt: poll.created_at,
      createdBy:
        poll.users.person.preferred_name || poll.users.person.full_name,
      isOpen,
      hasVoted,
      myOptionIds: myVotes.map((vote) => vote.option_id),
      canVote: isOpen && user.congregationId === poll.congregation_id,
      canManage,
      canSeeResults,
      totalVoters: canSeeResults ? totalVoters : null,
      guestVoters: canSeeResults ? guests.length : null,
      /** Só para quem gerencia: o link público e quem votou de fora. */
      publicToken: canManage ? poll.public_token : null,
      guests: canManage
        ? guests.map((guest) => ({
            name: `${guest.voter_name} (fora)`,
            optionIds: guest.poll_guest_votes.map((vote) => vote.option_id),
            createdAt: guest.created_at,
          }))
        : [],
      options: poll.poll_options.map((option) => {
        const votes = countByOption.get(option.id) ?? 0;
        return {
          id: option.id,
          text: option.option_text,
          votes: canSeeResults ? votes : null,
          percent:
            canSeeResults && totalVoters > 0
              ? Math.round((votes / totalVoters) * 100)
              : canSeeResults
                ? 0
                : null,
        };
      }),
    };
  }

  private isOpen(poll: { closed_at: Date | null; closes_at: Date | null }) {
    return (
      poll.closed_at === null &&
      (poll.closes_at === null || poll.closes_at > new Date())
    );
  }

  private async getVisiblePoll(user: AuthenticatedUser, id: number) {
    const poll = await this.prisma.polls.findUnique({
      where: { id },
      include: pollInclude,
    });

    if (!poll || poll.status !== 'A') {
      throw new NotFoundException('Enquete não encontrada.');
    }

    assertAllowed(
      Permissions.canViewCongregation(user, poll.congregation_id),
      'Esta enquete é de outra congregação.',
    );

    return poll;
  }

  /** Só quem é da congregação vota (o Admin de fora só acompanha). */
  private ensureCanVote(user: AuthenticatedUser, poll: PollRecord) {
    if (!this.isOpen(poll)) {
      throw new BadRequestException('Esta enquete está encerrada.');
    }
    if (user.congregationId !== poll.congregation_id) {
      throw new ForbiddenException('Só a congregação da enquete vota.');
    }
  }

  private ensureCanManage(user: AuthenticatedUser, poll: PollRecord) {
    assertAllowed(
      Permissions.canPostForCongregation(user, poll.congregation_id),
      'Usuário sem permissão para alterar esta enquete.',
    );
  }
}
