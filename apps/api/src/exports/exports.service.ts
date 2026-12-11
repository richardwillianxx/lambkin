import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { todayInAppZone } from '../common/app-time';
import { ensureSystemAdmin } from '../common/system-admin';
import { PeopleService } from '../people-users/people.service';
import { PrismaService } from '../prisma/prisma.service';
import { QuizAttemptsService } from '../quizzes-ranking/quiz-attempts.service';
import {
  ExportPeopleQueryDto,
  ExportRankingQueryDto,
  ExportRecitativesQueryDto,
} from './dto/export.dto';

const ROLE = {
  MINISTRY: 'Ministério',
  ASSISTANT: 'Auxiliar',
  GUARDIAN: 'Responsável',
  LAMB: 'Cordeiro',
} as Record<string, string>;
const GENDER = { MALE: 'Masculino', FEMALE: 'Feminino' } as Record<
  string,
  string
>;
const GROUP = {
  FIRST: 'Primeiro',
  SECOND: 'Segundo',
  THIRD: 'Terceiro',
  FOURTH: 'Quarto',
} as Record<string, string>;

type Column = { header: string; key: string; width: number };

export type ExportFile = { filename: string; buffer: Buffer };

/** Data de hoje no fuso do app, para o nome do arquivo. */
function today() {
  const { year, month, day } = todayInAppZone();
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Datas "AAAA-MM-DD" viram "DD/MM/AAAA". */
function brDate(value: string | Date | null | undefined) {
  if (!value) return '';
  const iso = typeof value === 'string' ? value : value.toISOString();
  const [year, month, day] = iso.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

/**
 * Planilhas (.xlsx) para a administração: pessoas, ranking e recitativos.
 * Os valores entram como texto/número comuns (nunca como fórmula), então um
 * nome começando com "=" não vira fórmula no Excel.
 */
@Injectable()
export class ExportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly peopleService: PeopleService,
    private readonly ranking: QuizAttemptsService,
  ) {}

  async peopleSheet(admin: AuthenticatedUser, query: ExportPeopleQueryDto) {
    ensureSystemAdmin(admin);

    // Sem `page`, findAll devolve a lista inteira.
    const result = await this.peopleService.findAll({
      congregationId: query.congregationId,
      status: query.status,
    });
    const list = Array.isArray(result) ? result : result.items;

    const rows = list.map((person) => ({
      fullName: person.full_name,
      preferredName: person.preferred_name,
      role: ROLE[person.role] ?? person.role,
      gender: GENDER[person.gender] ?? person.gender,
      birthDate: brDate(person.birth_date),
      age: person.age,
      congregation: person.congregations?.name ?? '',
      email: person.email ?? '',
      whatsapp: person.whatsapp ?? '',
      address: [
        [person.street, person.number].filter(Boolean).join(', '),
        person.complement,
        person.district,
        [person.city, person.state].filter(Boolean).join(' - '),
        person.zip_code,
      ]
        .filter(Boolean)
        .join(' · '),
      username: person.account?.username ?? '',
      account: person.account
        ? person.account.status === 'A'
          ? 'Ativa'
          : 'Inativa'
        : 'Sem conta',
      status: person.status === 'A' ? 'Ativa' : 'Inativa',
      image:
        person.imageAuthorization?.status === 'AUTHORIZED'
          ? 'Autorizada'
          : 'Não autorizada',
    }));

    await this.log(admin, 'people', rows.length, query);

    return this.build(
      'Pessoas',
      `pessoas-${today()}.xlsx`,
      [
        { header: 'Nome completo', key: 'fullName', width: 32 },
        { header: 'Como é chamado', key: 'preferredName', width: 20 },
        { header: 'Função', key: 'role', width: 14 },
        { header: 'Gênero', key: 'gender', width: 12 },
        { header: 'Nascimento', key: 'birthDate', width: 12 },
        { header: 'Idade', key: 'age', width: 7 },
        { header: 'Congregação', key: 'congregation', width: 26 },
        { header: 'E-mail', key: 'email', width: 28 },
        { header: 'WhatsApp', key: 'whatsapp', width: 16 },
        { header: 'Endereço', key: 'address', width: 40 },
        { header: 'Usuário', key: 'username', width: 18 },
        { header: 'Conta', key: 'account', width: 11 },
        { header: 'Situação', key: 'status', width: 10 },
        { header: 'Uso de imagem', key: 'image', width: 15 },
      ],
      rows,
    );
  }

  async rankingSheet(admin: AuthenticatedUser, query: ExportRankingQueryDto) {
    ensureSystemAdmin(admin);

    const result = await this.ranking.getGeneralRanking(
      admin,
      query.congregationId,
      100_000,
    );

    const rows = result.items.map((item) => ({
      position: item.position,
      name: item.user?.person.full_name ?? '',
      preferredName: item.user?.person.preferred_name ?? '',
      congregation: item.user?.person.congregations?.name ?? '',
      score: item.totalScore,
      correct: item.totalCorrectAnswers,
      quizzes: item.quizzesCount,
    }));

    await this.log(admin, 'ranking', rows.length, query);

    return this.build(
      'Ranking',
      `ranking-${today()}.xlsx`,
      [
        { header: 'Posição', key: 'position', width: 9 },
        { header: 'Nome', key: 'name', width: 32 },
        { header: 'Como é chamado', key: 'preferredName', width: 20 },
        { header: 'Congregação', key: 'congregation', width: 26 },
        { header: 'Pontos', key: 'score', width: 9 },
        { header: 'Acertos', key: 'correct', width: 9 },
        { header: 'Quizzes', key: 'quizzes', width: 9 },
      ],
      rows,
    );
  }

  async recitativesSheet(
    admin: AuthenticatedUser,
    query: ExportRecitativesQueryDto,
  ) {
    ensureSystemAdmin(admin);

    const list = await this.prisma.recitatives.findMany({
      where: {
        status: 'A',
        ...(query.congregationId
          ? { congregation_id: query.congregationId }
          : {}),
        ...(query.from || query.to
          ? {
              recitative_date: {
                ...(query.from
                  ? { gte: new Date(`${query.from}T00:00:00Z`) }
                  : {}),
                ...(query.to ? { lte: new Date(`${query.to}T00:00:00Z`) } : {}),
              },
            }
          : {}),
      },
      include: {
        congregations: { select: { name: true } },
        users: { select: { person: { select: { full_name: true } } } },
      },
      orderBy: [
        { recitative_date: 'asc' },
        { group_number: 'asc' },
        { id: 'asc' },
      ],
    });

    const rows = list.map((item) => ({
      date: brDate(item.recitative_date),
      name: item.name,
      book: item.bible_book,
      chapter: item.bible_chapter,
      verses: item.bible_verse,
      after: item.after_text ?? '',
      group: GROUP[item.group_number] ?? item.group_number,
      gender: GENDER[item.gender] ?? item.gender,
      congregation: item.congregations.name,
      assistant: item.users.person.full_name,
    }));

    await this.log(admin, 'recitatives', rows.length, query);

    return this.build(
      'Recitativos',
      `recitativos-${today()}.xlsx`,
      [
        { header: 'Data', key: 'date', width: 12 },
        { header: 'Nome', key: 'name', width: 28 },
        { header: 'Livro', key: 'book', width: 16 },
        { header: 'Capítulo', key: 'chapter', width: 9 },
        { header: 'Versos', key: 'verses', width: 10 },
        { header: 'Após', key: 'after', width: 22 },
        { header: 'Conjunto', key: 'group', width: 11 },
        { header: 'Gênero', key: 'gender', width: 11 },
        { header: 'Congregação', key: 'congregation', width: 26 },
        { header: 'Auxiliar', key: 'assistant', width: 26 },
      ],
      rows,
    );
  }

  private async build(
    sheetName: string,
    filename: string,
    columns: Column[],
    rows: Record<string, string | number>[],
  ): Promise<ExportFile> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Lambkin';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet(sheetName, {
      views: [{ state: 'frozen', ySplit: 1 }],
    });
    sheet.columns = columns;

    const header = sheet.getRow(1);
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    header.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF395886' },
    };

    for (const row of rows) sheet.addRow(row);

    if (rows.length > 0) {
      sheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: columns.length },
      };
    }

    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    return { filename, buffer };
  }

  private log(
    admin: AuthenticatedUser,
    kind: string,
    rows: number,
    filters: object,
  ) {
    return this.audit.log({
      userId: admin.sub,
      action: 'EXPORT_SPREADSHEET',
      entityType: 'export',
      metadata: { kind, rows, filters: { ...filters } },
    });
  }
}
