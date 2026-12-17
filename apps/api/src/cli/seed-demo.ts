/**
 * Enche o banco LOCAL com dados de exemplo para navegar pelo app com todas
 * as telas cheias: pessoas, crianças com responsáveis, publicações,
 * comentários, curtidas, avisos fixados, aniversariantes, quizzes com
 * ranking, recitativos, agenda, enquetes, vídeos, designs de ficha,
 * convites, denúncias, auditoria e notificações.
 *
 * Uso (na raiz do repositório, depois do bootstrap:admin):
 *   pnpm --filter api seed:demo             cria os dados de exemplo
 *   pnpm --filter api seed:demo -- --reset  apaga os de exemplo e cria de novo
 *   pnpm --filter api seed:demo -- --remove só apaga os de exemplo
 *
 * - Usa a congregação do admin (DEMO_ADMIN_USERNAME, padrão "admin").
 * - Tudo de exemplo é marcado (usuários "demo_*", pessoas com a observação
 *   "[exemplo]") e sai com --remove, sem tocar no que é seu.
 * - Todas as contas de exemplo usam a senha de DEMO_PASSWORD (padrão
 *   "Lambkin2026").
 * - Recusa rodar com NODE_ENV=production.
 */
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';
import { PrismaClient } from '../../generated/prisma/client';
import { normalizeDesignConfig } from '../sheet-designs/design-config';

loadEnv({ path: resolve(process.cwd(), '.env'), quiet: true });
loadEnv({ path: resolve(process.cwd(), '../../.env'), quiet: true });

const MARK = '[exemplo]';
const USER_PREFIX = 'demo_';
const EMAIL_DOMAIN = 'exemplo.lambkin.local';
const SECOND_CONGREGATION = 'Congregação Vila Nova (exemplo)';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Lambkin2026';
const ADMIN_USERNAME = process.env.DEMO_ADMIN_USERNAME || 'admin';

type Db = PrismaClient;

function createPrisma() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error('DATABASE_URL não definida. Configure o .env.');
  const url = new URL(raw);
  const adapter = new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.substring(1),
    connectionLimit: 4,
    allowPublicKeyRetrieval: true,
  });
  return new PrismaClient({ adapter });
}

// ---------------------------------------------------------------------------
// Utilidades (aleatório previsível e datas no horário de Brasília)
// ---------------------------------------------------------------------------

let seed = 20261217;
function rand() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(items: readonly T[]) =>
  items[Math.floor(rand() * items.length)];
const chance = (p: number) => rand() < p;
const between = (min: number, max: number) =>
  min + Math.floor(rand() * (max - min + 1));
function sample<T>(items: readonly T[], count: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

/** Brasília é UTC-3 (sem horário de verão desde 2019). */
const SP_OFFSET_H = 3;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function todaySp() {
  const sp = new Date(Date.now() - SP_OFFSET_H * HOUR);
  return {
    y: sp.getUTCFullYear(),
    m: sp.getUTCMonth() + 1,
    d: sp.getUTCDate(),
    weekday: sp.getUTCDay(),
  };
}
/** Data/hora local de Brasília → Date (UTC). */
function spDate(y: number, m: number, d: number, h = 0, min = 0) {
  return new Date(Date.UTC(y, m - 1, d, h + SP_OFFSET_H, min));
}
/** Dia (sem hora) para colunas DATE. */
function dateOnly(y: number, m: number, d: number) {
  return new Date(Date.UTC(y, m - 1, d));
}
/** Dia de hoje + n dias, no horário local, à hora informada. */
function dayFromToday(offset: number, h = 0, min = 0) {
  const t = todaySp();
  const base = Date.UTC(t.y, t.m - 1, t.d) + offset * DAY;
  const day = new Date(base);
  return spDate(
    day.getUTCFullYear(),
    day.getUTCMonth() + 1,
    day.getUTCDate(),
    h,
    min,
  );
}
function dateOnlyFromToday(offset: number) {
  const t = todaySp();
  return new Date(Date.UTC(t.y, t.m - 1, t.d) + offset * DAY);
}
const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000);
const hoursAgo = (n: number) => new Date(Date.now() - n * HOUR);

function slug(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');
}

// ---------------------------------------------------------------------------
// Conteúdo
// ---------------------------------------------------------------------------

type Role = 'MINISTRY' | 'ASSISTANT' | 'GUARDIAN' | 'LAMB';
type Gender = 'MALE' | 'FEMALE';

type PersonSpec = {
  key: string;
  fullName: string;
  preferredName: string;
  gender: Gender;
  role: Role;
  /** Idade em anos (aproximada). */
  age: number;
  /** Faz aniversário em N dias (0 = hoje). */
  birthdayIn?: number;
  account?: boolean;
  district?: string;
};

const ADULTS: PersonSpec[] = [
  {
    key: 'jose',
    fullName: 'José Carlos Ferreira',
    preferredName: 'Irmão José Carlos',
    gender: 'MALE',
    role: 'MINISTRY',
    age: 62,
    account: true,
    district: 'Centro',
  },
  {
    key: 'antonio',
    fullName: 'Antônio Ribeiro Lima',
    preferredName: 'Irmão Antônio',
    gender: 'MALE',
    role: 'MINISTRY',
    age: 55,
    account: true,
    district: 'Jardim das Flores',
  },
  {
    key: 'marta',
    fullName: 'Marta Oliveira Santos',
    preferredName: 'Irmã Marta',
    gender: 'FEMALE',
    role: 'ASSISTANT',
    age: 41,
    account: true,
    birthdayIn: 3,
    district: 'Centro',
  },
  {
    key: 'paulo',
    fullName: 'Paulo Henrique Souza',
    preferredName: 'Irmão Paulo',
    gender: 'MALE',
    role: 'ASSISTANT',
    age: 38,
    account: true,
    district: 'Vila Esperança',
  },
  {
    key: 'lidia',
    fullName: 'Lídia Gonçalves Rocha',
    preferredName: 'Irmã Lídia',
    gender: 'FEMALE',
    role: 'ASSISTANT',
    age: 33,
    account: true,
    district: 'Jardim das Flores',
  },
  {
    key: 'ana',
    fullName: 'Ana Beatriz Almeida',
    preferredName: 'Ana Beatriz',
    gender: 'FEMALE',
    role: 'GUARDIAN',
    age: 34,
    account: true,
    birthdayIn: 0,
    district: 'Centro',
  },
  {
    key: 'rafael',
    fullName: 'Rafael Almeida Costa',
    preferredName: 'Rafael Costa',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 36,
    account: true,
    district: 'Centro',
  },
  {
    key: 'juliana',
    fullName: 'Juliana Pereira Dias',
    preferredName: 'Juliana Dias',
    gender: 'FEMALE',
    role: 'GUARDIAN',
    age: 29,
    account: true,
    district: 'Vila Esperança',
  },
  {
    key: 'marcos',
    fullName: 'Marcos Vinícius Dias',
    preferredName: 'Marcos Dias',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 31,
    account: true,
    birthdayIn: 5,
    district: 'Vila Esperança',
  },
  {
    key: 'fernanda',
    fullName: 'Fernanda Lopes Martins',
    preferredName: 'Fernanda Martins',
    gender: 'FEMALE',
    role: 'GUARDIAN',
    age: 45,
    account: true,
    district: 'Jardim das Flores',
  },
  {
    key: 'ricardo',
    fullName: 'Ricardo Martins Neto',
    preferredName: 'Ricardo Martins',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 47,
    account: true,
    district: 'Jardim das Flores',
  },
  {
    key: 'camila',
    fullName: 'Camila Rodrigues Freitas',
    preferredName: 'Camila Freitas',
    gender: 'FEMALE',
    role: 'GUARDIAN',
    age: 27,
    account: true,
    district: 'Centro',
  },
  {
    key: 'thiago',
    fullName: 'Thiago Barbosa Nunes',
    preferredName: 'Thiago Nunes',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 24,
    account: true,
    birthdayIn: 0,
    district: 'Parque das Águas',
  },
  {
    key: 'gabriela',
    fullName: 'Gabriela Moreira Pinto',
    preferredName: 'Gabi Pinto',
    gender: 'FEMALE',
    role: 'GUARDIAN',
    age: 22,
    account: true,
    district: 'Parque das Águas',
  },
  {
    key: 'lucas',
    fullName: 'Lucas Andrade Teixeira',
    preferredName: 'Lucas Teixeira',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 19,
    account: true,
    district: 'Centro',
  },
  {
    key: 'beatriz',
    fullName: 'Beatriz Cardoso Lima',
    preferredName: 'Bia Cardoso',
    gender: 'FEMALE',
    role: 'GUARDIAN',
    age: 18,
    account: true,
    birthdayIn: 6,
    district: 'Vila Esperança',
  },
  {
    key: 'samuel',
    fullName: 'Samuel Vieira Campos',
    preferredName: 'Samuel Campos',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 21,
    account: true,
    district: 'Parque das Águas',
  },
  {
    key: 'raquel',
    fullName: 'Raquel Monteiro Silva',
    preferredName: 'Raquel Monteiro',
    gender: 'FEMALE',
    role: 'GUARDIAN',
    age: 52,
    account: true,
    district: 'Centro',
  },
  {
    key: 'davi',
    fullName: 'Davi Fernandes Araújo',
    preferredName: 'Davi Araújo',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 26,
    account: true,
    district: 'Jardim das Flores',
  },
  {
    key: 'priscila',
    fullName: 'Priscila Araújo Mendes',
    preferredName: 'Priscila Mendes',
    gender: 'FEMALE',
    role: 'GUARDIAN',
    age: 25,
    account: true,
    district: 'Jardim das Flores',
  },
  {
    key: 'eliseu',
    fullName: 'Eliseu Batista Cunha',
    preferredName: 'Eliseu Cunha',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 68,
    account: true,
    district: 'Centro',
  },
  {
    key: 'noemi',
    fullName: 'Noemi Batista Cunha',
    preferredName: 'Noemi Cunha',
    gender: 'FEMALE',
    role: 'GUARDIAN',
    age: 66,
    account: false,
    district: 'Centro',
  },
  {
    key: 'joao',
    fullName: 'João Pedro Machado',
    preferredName: 'João Machado',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 17,
    account: true,
    district: 'Parque das Águas',
  },
  {
    key: 'larissa',
    fullName: 'Larissa Gomes Duarte',
    preferredName: 'Larissa Duarte',
    gender: 'FEMALE',
    role: 'GUARDIAN',
    age: 16,
    account: true,
    birthdayIn: 2,
    district: 'Vila Esperança',
  },
  {
    key: 'mateus',
    fullName: 'Mateus Ramos Correia',
    preferredName: 'Mateus Correia',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 15,
    account: false,
    district: 'Centro',
  },
];

/** Crianças: guardian = chave do responsável; account = tem login. */
const CHILDREN: (PersonSpec & {
  guardians: [string, 'FATHER' | 'MOTHER' | 'GRANDMOTHER' | 'GRANDFATHER'][];
})[] = [
  {
    key: 'sofia',
    fullName: 'Sofia Almeida Costa',
    preferredName: 'Sofia Costa',
    gender: 'FEMALE',
    role: 'LAMB',
    age: 9,
    account: true,
    guardians: [
      ['ana', 'MOTHER'],
      ['rafael', 'FATHER'],
    ],
  },
  {
    key: 'pedrinho',
    fullName: 'Pedro Almeida Costa',
    preferredName: 'Pedrinho',
    gender: 'MALE',
    role: 'LAMB',
    age: 6,
    account: false,
    birthdayIn: 1,
    guardians: [
      ['ana', 'MOTHER'],
      ['rafael', 'FATHER'],
    ],
  },
  {
    key: 'helena',
    fullName: 'Helena Dias',
    preferredName: 'Helena Dias',
    gender: 'FEMALE',
    role: 'LAMB',
    age: 7,
    account: false,
    guardians: [
      ['juliana', 'MOTHER'],
      ['marcos', 'FATHER'],
    ],
  },
  {
    key: 'miguel',
    fullName: 'Miguel Dias',
    preferredName: 'Miguel Dias',
    gender: 'MALE',
    role: 'LAMB',
    age: 10,
    account: true,
    guardians: [
      ['juliana', 'MOTHER'],
      ['marcos', 'FATHER'],
    ],
  },
  {
    key: 'alice',
    fullName: 'Alice Martins',
    preferredName: 'Alice Martins',
    gender: 'FEMALE',
    role: 'LAMB',
    age: 11,
    account: true,
    birthdayIn: 0,
    guardians: [['fernanda', 'MOTHER']],
  },
  {
    key: 'arthur',
    fullName: 'Arthur Martins',
    preferredName: 'Arthur Martins',
    gender: 'MALE',
    role: 'LAMB',
    age: 8,
    account: false,
    guardians: [
      ['fernanda', 'MOTHER'],
      ['ricardo', 'FATHER'],
    ],
  },
  {
    key: 'laura',
    fullName: 'Laura Freitas',
    preferredName: 'Laurinha',
    gender: 'FEMALE',
    role: 'LAMB',
    age: 5,
    account: false,
    guardians: [['camila', 'MOTHER']],
  },
  {
    key: 'benjamin',
    fullName: 'Benjamin Araújo',
    preferredName: 'Benjamin Araújo',
    gender: 'MALE',
    role: 'LAMB',
    age: 4,
    account: false,
    guardians: [
      ['davi', 'FATHER'],
      ['priscila', 'MOTHER'],
    ],
  },
  {
    key: 'isabela',
    fullName: 'Isabela Cunha',
    preferredName: 'Isabela Cunha',
    gender: 'FEMALE',
    role: 'LAMB',
    age: 10,
    account: true,
    guardians: [
      ['noemi', 'GRANDMOTHER'],
      ['eliseu', 'GRANDFATHER'],
    ],
  },
  {
    key: 'heitor',
    fullName: 'Heitor Monteiro',
    preferredName: 'Heitor Monteiro',
    gender: 'MALE',
    role: 'LAMB',
    age: 9,
    account: false,
    birthdayIn: 4,
    guardians: [['raquel', 'GRANDMOTHER']],
  },
  {
    key: 'valentina',
    fullName: 'Valentina Ramos',
    preferredName: 'Valentina Ramos',
    gender: 'FEMALE',
    role: 'LAMB',
    age: 12,
    account: true,
    guardians: [['raquel', 'GRANDMOTHER']],
  },
  {
    key: 'gael',
    fullName: 'Gael Teixeira',
    preferredName: 'Gael Teixeira',
    gender: 'MALE',
    role: 'LAMB',
    age: 3,
    account: false,
    guardians: [['lucas', 'FATHER']],
  },
];

const SECOND: PersonSpec[] = [
  {
    key: 'v_sergio',
    fullName: 'Sérgio Augusto Prado',
    preferredName: 'Irmão Sérgio',
    gender: 'MALE',
    role: 'MINISTRY',
    age: 58,
    account: true,
  },
  {
    key: 'v_debora',
    fullName: 'Débora Prado Nogueira',
    preferredName: 'Irmã Débora',
    gender: 'FEMALE',
    role: 'ASSISTANT',
    age: 39,
    account: true,
  },
  {
    key: 'v_caio',
    fullName: 'Caio Nogueira Alves',
    preferredName: 'Caio Alves',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 30,
    account: true,
  },
  {
    key: 'v_tais',
    fullName: 'Taís Alves Ribeiro',
    preferredName: 'Taís Ribeiro',
    gender: 'FEMALE',
    role: 'GUARDIAN',
    age: 28,
    account: true,
  },
  {
    key: 'v_renato',
    fullName: 'Renato Souza Leal',
    preferredName: 'Renato Leal',
    gender: 'MALE',
    role: 'GUARDIAN',
    age: 44,
    account: true,
  },
  {
    key: 'v_clara',
    fullName: 'Clara Leal',
    preferredName: 'Clarinha',
    gender: 'FEMALE',
    role: 'LAMB',
    age: 7,
    account: false,
  },
];

const POSTS: {
  author: string;
  text: string;
  daysAgo: number;
  global?: boolean;
}[] = [
  {
    author: 'jose',
    daysAgo: 0,
    text: 'A paz de Deus, irmãos! Lembrando que neste domingo teremos Santa Ceia. Vamos nos preparar em oração durante a semana. 🙏',
  },
  {
    author: 'marta',
    daysAgo: 0,
    text: 'Os recitativos de domingo já estão na agenda. Quem ainda não pegou a ficha, me procura depois do culto que eu entrego. Que Deus abençoe as crianças!',
  },
  {
    author: 'ana',
    daysAgo: 1,
    text: 'Que alegria ver a Sofia recitando pela primeira vez no domingo passado! Obrigada a todas as irmãs que ajudaram a preparar. ❤️',
  },
  {
    author: 'paulo',
    daysAgo: 1,
    text: 'Ensaio da orquestra confirmado para sábado às 15h. Tragam os hinários e cheguem 10 minutos antes para afinar.',
  },
  {
    author: 'thiago',
    daysAgo: 2,
    text: '"Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho." Salmos 119:105. Boa semana a todos!',
  },
  {
    author: 'fernanda',
    daysAgo: 2,
    text: 'Alguém tem receita de bolo de fubá para a confraternização das crianças? Prometi levar e quero acertar 😅',
  },
  {
    author: 'lidia',
    daysAgo: 3,
    text: 'Reunião das crianças foi uma bênção! 23 crianças presentes, cantamos o hino 441 e falamos sobre Davi e Golias.',
  },
  {
    author: 'antonio',
    daysAgo: 3,
    text: 'Irmãos, a limpeza da casa de oração será no sábado pela manhã. Quem puder ajudar, será muito bem-vindo. Teremos café.',
  },
  {
    author: 'gabriela',
    daysAgo: 4,
    text: 'Hoje completo 1 ano de batismo. Gratidão a Deus por cada irmão que caminhou comigo. 🕊️',
  },
  {
    author: 'rafael',
    daysAgo: 4,
    text: 'Passeio da família no parque depois do culto. A Laurinha e o Pedrinho correram a tarde inteira!',
  },
  {
    author: 'raquel',
    daysAgo: 5,
    text: 'Minha neta Valentina aprendeu o hino 5 inteiro de cor. Deus é fiel em cada geração.',
  },
  {
    author: 'samuel',
    daysAgo: 5,
    text: 'Jovens, nosso encontro mensal será no dia 20. Vamos estudar o livro de Jonas. Convidem os amigos!',
  },
  {
    author: 'camila',
    daysAgo: 6,
    text: 'Pedido de oração pela saúde da minha avó, que está internada. Agradeço de coração a todos que puderem orar.',
  },
  {
    author: 'eliseu',
    daysAgo: 7,
    text: '50 anos frequentando esta casa de oração. Vi muitas crianças crescerem e hoje trazem seus filhos. Glória a Deus!',
  },
  {
    author: 'juliana',
    daysAgo: 8,
    text: 'O Miguel perguntou se pode levar o violino no próximo ensaio. Irmão Paulo, tudo bem?',
  },
  {
    author: 'marcos',
    daysAgo: 9,
    text: 'Mutirão para pintar a sala das crianças foi um sucesso. Ficou linda! Obrigado a todos.',
  },
  {
    author: 'priscila',
    daysAgo: 10,
    text: 'O Benjamin dormiu no meu colo durante o culto inteiro, mas acordou na hora do hino final cantando 😄',
  },
  {
    author: 'lucas',
    daysAgo: 11,
    text: 'Alguém indo para a congregação da Vila Nova no sábado? Preciso de carona para 2 pessoas.',
  },
  {
    author: 'davi',
    daysAgo: 12,
    text: 'Foto do batismo de ontem: 7 almas! Que alegria imensa. 🙌',
  },
  {
    author: 'bia',
    daysAgo: 13,
    text: 'Primeira vez tocando no culto hoje. Coração acelerado, mas deu tudo certo pela graça de Deus.',
  },
  {
    author: 'jose',
    daysAgo: 14,
    text: 'Recordando a todos: os horários de culto continuam os mesmos — domingo 18h30 e quinta-feira 19h30.',
  },
  {
    author: 'larissa',
    daysAgo: 15,
    text: 'Estudando Provérbios esta semana. Qual é o versículo preferido de vocês?',
  },
  {
    author: 'ricardo',
    daysAgo: 17,
    text: 'Agradecimento especial aos irmãos que ajudaram na mudança. Que Deus recompense cada um.',
  },
  {
    author: 'joao',
    daysAgo: 19,
    text: 'Consegui passar no vestibular! Agradeço as orações de todos. 🎓',
  },
  {
    author: 'marta',
    daysAgo: 21,
    text: 'Lista dos recitativos do mês atualizada. Quem quiser trocar de data, me avise até quinta.',
  },
  {
    author: 'jose',
    daysAgo: 24,
    global: true,
    text: 'Mensagem a todas as congregações: que neste fim de ano possamos estar unidos em oração e gratidão.',
  },
  {
    author: 'paulo',
    daysAgo: 26,
    text: 'Novos hinários chegaram! Quem encomendou pode retirar com a irmã Lídia.',
  },
  {
    author: 'v_sergio',
    daysAgo: 2,
    text: 'A paz de Deus! Culto especial de jovens na Vila Nova no sábado. Todos convidados.',
  },
  {
    author: 'v_debora',
    daysAgo: 5,
    text: 'Reunião de crianças da Vila Nova: trazer lápis de cor e a Bíblia ilustrada.',
  },
];
// "bia" é apelido usado acima para Beatriz.
const AUTHOR_ALIAS: Record<string, string> = { bia: 'beatriz' };

const COMMENTS = [
  'Amém! 🙏',
  'Glória a Deus!',
  'Que bênção!',
  'Estarei lá, se Deus quiser.',
  'Que lindo! ❤️',
  'Deus abençoe!',
  'Conte comigo.',
  'Orando por vocês.',
  'Muito bom, irmão!',
  'Que alegria!',
  'Obrigado pelo aviso.',
  'Vou levar minha família.',
  'Parabéns! Deus é fiel.',
  'Isso mesmo!',
  'Lembrem de levar os hinários.',
  'Deus seja louvado!',
  'Que notícia boa!',
  'A paz de Deus a todos.',
];

const PINNED = [
  {
    author: 'jose',
    days: 6,
    text: '📢 AVISO: Santa Ceia neste domingo, às 18h30. Venham em jejum e oração. Crianças devem estar acompanhadas dos responsáveis.',
  },
  {
    author: 'antonio',
    days: 3,
    text: '📌 Batismo no próximo sábado às 15h. Quem deseja ser batizado deve conversar com o ministério até quinta-feira.',
  },
];

const QUIZZES = [
  {
    title: 'Heróis da Bíblia',
    description:
      'Teste o que você sabe sobre os grandes personagens do Antigo Testamento.',
    state: 'ACTIVE' as const,
    questions: [
      [
        'Quem enfrentou o gigante Golias?',
        ['Davi', 'Saul', 'Sansão', 'Josué'],
        0,
      ],
      [
        'Quem foi engolido por um grande peixe?',
        ['Elias', 'Jonas', 'Pedro', 'Daniel'],
        1,
      ],
      ['Quem construiu a arca?', ['Abraão', 'Moisés', 'Noé', 'Isaque'], 2],
      [
        'Quem foi jogado na cova dos leões?',
        ['José', 'Daniel', 'Jeremias', 'Elias'],
        1,
      ],
      [
        'Quem guiou o povo na travessia do Mar Vermelho?',
        ['Moisés', 'Arão', 'Josué', 'Calebe'],
        0,
      ],
    ],
  },
  {
    title: 'A vida de Jesus',
    description: 'Perguntas sobre os evangelhos.',
    state: 'ACTIVE' as const,
    questions: [
      [
        'Em que cidade Jesus nasceu?',
        ['Nazaré', 'Belém', 'Jerusalém', 'Cafarnaum'],
        1,
      ],
      [
        'Qual foi o primeiro milagre de Jesus?',
        [
          'Andar sobre as águas',
          'Multiplicar os pães',
          'Transformar água em vinho',
          'Curar um cego',
        ],
        2,
      ],
      ['Quantos discípulos Jesus escolheu?', ['7', '10', '12', '70'], 2],
      ['Quem negou Jesus três vezes?', ['Judas', 'Pedro', 'Tomé', 'João'], 1],
      [
        'Em qual monte Jesus fez o sermão das bem-aventuranças?',
        ['Sinai', 'das Oliveiras', 'um monte na Galileia', 'Carmelo'],
        2,
      ],
    ],
  },
  {
    title: 'Para os pequenos',
    description: 'Quiz fácil para as crianças responderem com os pais.',
    state: 'ACTIVE' as const,
    questions: [
      [
        'Quantos dias Deus levou para criar o mundo?',
        ['3', '6', '10', '40'],
        1,
      ],
      [
        'Qual animal falou com Balaão?',
        ['Um leão', 'Uma jumenta', 'Uma ovelha', 'Um camelo'],
        1,
      ],
      ['Qual o nome da mãe de Jesus?', ['Marta', 'Maria', 'Ana', 'Isabel'], 1],
      [
        'O que a pomba trouxe para Noé?',
        ['Um pão', 'Uma pedra', 'Um ramo de oliveira', 'Uma flor'],
        2,
      ],
    ],
  },
  {
    title: 'Livros da Bíblia',
    description: 'Quiz encerrado do mês passado.',
    state: 'CLOSED' as const,
    questions: [
      [
        'Qual é o primeiro livro da Bíblia?',
        ['Êxodo', 'Gênesis', 'Mateus', 'Salmos'],
        1,
      ],
      [
        'Qual é o maior livro da Bíblia?',
        ['Salmos', 'Isaías', 'Gênesis', 'Jeremias'],
        0,
      ],
      ['Quantos livros tem o Novo Testamento?', ['27', '39', '66', '12'], 0],
      [
        'Qual é o último livro da Bíblia?',
        ['Judas', 'Malaquias', 'Apocalipse', 'Atos'],
        2,
      ],
    ],
  },
  {
    title: 'Quiz de Natal (rascunho)',
    description: 'Ainda sendo montado.',
    state: 'DRAFT' as const,
    questions: [
      [
        'Quem visitou Jesus guiado por uma estrela?',
        ['Os pastores', 'Os magos', 'Os anjos', 'Os fariseus'],
        1,
      ],
    ],
  },
] as const;

const BOOKS: [string, number, number][] = [
  ['Salmos', 23, 6],
  ['Salmos', 121, 8],
  ['Salmos', 1, 6],
  ['Provérbios', 3, 6],
  ['João', 3, 16],
  ['Mateus', 5, 12],
  ['Isaías', 40, 31],
  ['Romanos', 8, 28],
  ['Filipenses', 4, 13],
  ['1 Coríntios', 13, 7],
  ['Lucas', 2, 14],
  ['Gênesis', 1, 5],
  ['Efésios', 6, 4],
  ['Josué', 1, 9],
  ['Mateus', 6, 13],
];
const HYMNS = [
  'Hino 5',
  'Hino 23',
  'Hino 441',
  'Hino 444',
  'Hino 117',
  'Hino 186',
  'Hino 410',
  'Hino 336',
  'Coro 6',
];

/**
 * Vídeos reais do YouTube (públicos e com reprodução fora do site).
 * O título é conferido no YouTube na hora; se não responder, usa este.
 */
const VIDEOS: {
  id: string;
  title: string;
  audience: 'CHILDREN' | 'YOUTH' | 'ALL';
  categories: string[];
  featured?: boolean;
  description?: string;
}[] = [
  {
    id: 'Zg7LplPbp44',
    title: 'Mulheres de Honra: Ana, Ester e Rute',
    audience: 'CHILDREN',
    categories: ['Histórias bíblicas', 'Mulheres da Bíblia'],
    featured: true,
    description: 'Três histórias de fé para assistir com as crianças.',
  },
  {
    id: '32_Izk21ktw',
    title: 'Superbook: Davi e Golias',
    audience: 'CHILDREN',
    categories: ['Histórias bíblicas', 'Desenhos'],
    featured: true,
  },
  {
    id: '4dzjD5FxJPg',
    title: 'Superbook: No princípio',
    audience: 'CHILDREN',
    categories: ['Histórias bíblicas', 'Desenhos'],
  },
  {
    id: 'Jp0bSkNQhJ0',
    title: 'Superbook: Davi e Saul',
    audience: 'ALL',
    categories: ['Desenhos'],
  },
  {
    id: '-pCjZT_7RtI',
    title: 'Superbook: Rei Salomão',
    audience: 'ALL',
    categories: ['Desenhos', 'Histórias bíblicas'],
  },
  {
    id: 'syzvUKr4f44',
    title: 'Visão geral: Gênesis 1-11',
    audience: 'YOUTH',
    categories: ['Estudos bíblicos'],
    featured: true,
    description: 'Bom para o estudo dos jovens.',
  },
  {
    id: 'VaZdOfekgo8',
    title: 'Visão geral: Gênesis 12-50',
    audience: 'YOUTH',
    categories: ['Estudos bíblicos'],
  },
  {
    id: 'fOPF8khGeII',
    title: 'Visão geral: Salmos',
    audience: 'ALL',
    categories: ['Estudos bíblicos'],
  },
];

async function fetchOembed(id: string) {
  try {
    const url = new URL('https://www.youtube.com/oembed');
    url.searchParams.set('url', `https://www.youtube.com/watch?v=${id}`);
    url.searchParams.set('format', 'json');
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (
      response.status === 401 ||
      response.status === 403 ||
      response.status === 404 ||
      response.status === 400
    ) {
      return { ok: false as const, gone: true };
    }
    if (!response.ok) return { ok: false as const, gone: false };
    const data = (await response.json()) as {
      title?: string;
      author_name?: string;
    };
    return {
      ok: true as const,
      title: data.title?.slice(0, 200),
      channel: data.author_name?.slice(0, 150),
    };
  } catch {
    return { ok: false as const, gone: false };
  }
}

// ---------------------------------------------------------------------------
// Remoção dos dados de exemplo
// ---------------------------------------------------------------------------

async function removeDemo(prisma: Db) {
  const users = await prisma.users.findMany({
    where: { username: { startsWith: USER_PREFIX } },
    select: { id: true, person_id: true },
  });
  const userIds = users.map((u) => u.id);
  const people = await prisma.people.findMany({
    where: {
      OR: [
        { notes: { startsWith: MARK } },
        { id: { in: users.map((u) => u.person_id) } },
      ],
    },
    select: { id: true },
  });
  const personIds = people.map((p) => p.id);

  if (userIds.length === 0 && personIds.length === 0) {
    console.log('Nenhum dado de exemplo encontrado.');
    return false;
  }

  const ids = async <T extends { id: number }>(rows: Promise<T[]>) =>
    (await rows).map((r) => r.id);
  const postIds = await ids(
    prisma.posts.findMany({
      where: { author_user_id: { in: userIds } },
      select: { id: true },
    }),
  );
  const quizIds = await ids(
    prisma.quizzes.findMany({
      where: { created_by_user_id: { in: userIds } },
      select: { id: true },
    }),
  );
  const pollIds = await ids(
    prisma.polls.findMany({
      where: { created_by_user_id: { in: userIds } },
      select: { id: true },
    }),
  );
  const eventIds = await ids(
    prisma.events.findMany({
      where: { created_by_user_id: { in: userIds } },
      select: { id: true },
    }),
  );
  const inviteIds = await ids(
    prisma.invites.findMany({
      where: { created_by_user_id: { in: userIds } },
      select: { id: true },
    }),
  );
  const requestIds = await ids(
    prisma.invite_requests.findMany({
      where: { invite_id: { in: inviteIds } },
      select: { id: true },
    }),
  );
  const commentIds = await ids(
    prisma.post_comments.findMany({
      where: {
        OR: [{ post_id: { in: postIds } }, { user_id: { in: userIds } }],
      },
      select: { id: true },
    }),
  );
  const reportIds = await ids(
    prisma.content_reports.findMany({
      where: {
        OR: [
          { reporter_user_id: { in: userIds } },
          { resolved_by_user_id: { in: userIds } },
          { target_type: 'POST', target_id: { in: postIds } },
          { target_type: 'COMMENT', target_id: { in: commentIds } },
        ],
      },
      select: { id: true },
    }),
  );
  const attemptIds = await ids(
    prisma.quiz_attempts.findMany({
      where: {
        OR: [{ quiz_id: { in: quizIds } }, { user_id: { in: userIds } }],
      },
      select: { id: true },
    }),
  );
  const questionIds = await ids(
    prisma.quiz_questions.findMany({
      where: { quiz_id: { in: quizIds } },
      select: { id: true },
    }),
  );

  await prisma.$transaction([
    prisma.notifications.deleteMany({
      where: {
        OR: [
          { user_id: { in: userIds } },
          { actor_user_id: { in: userIds } },
          { entity_type: 'post', entity_id: { in: postIds } },
          { entity_type: 'quiz', entity_id: { in: quizIds } },
          { entity_type: 'poll', entity_id: { in: pollIds } },
          { entity_type: 'event', entity_id: { in: eventIds } },
          { entity_type: 'person', entity_id: { in: personIds } },
          { entity_type: 'report', entity_id: { in: reportIds } },
          { entity_type: 'invite_request', entity_id: { in: requestIds } },
        ],
      },
    }),
    prisma.content_reports.deleteMany({ where: { id: { in: reportIds } } }),
    prisma.post_comments.deleteMany({ where: { id: { in: commentIds } } }),
    prisma.post_reactions.deleteMany({
      where: {
        OR: [{ post_id: { in: postIds } }, { user_id: { in: userIds } }],
      },
    }),
    prisma.post_media.deleteMany({ where: { post_id: { in: postIds } } }),
    prisma.posts.deleteMany({ where: { id: { in: postIds } } }),
    prisma.posts.updateMany({
      where: { pinned_by_user_id: { in: userIds } },
      data: { pinned_by_user_id: null, pinned_at: null, pinned_until: null },
    }),
    prisma.quiz_answers.deleteMany({
      where: {
        OR: [
          { attempt_id: { in: attemptIds } },
          { question_id: { in: questionIds } },
        ],
      },
    }),
    prisma.quiz_attempts.deleteMany({ where: { id: { in: attemptIds } } }),
    prisma.quiz_options.deleteMany({
      where: { question_id: { in: questionIds } },
    }),
    prisma.quiz_questions.deleteMany({ where: { id: { in: questionIds } } }),
    prisma.quizzes.deleteMany({ where: { id: { in: quizIds } } }),
    prisma.poll_votes.deleteMany({ where: { user_id: { in: userIds } } }),
    prisma.polls.deleteMany({ where: { id: { in: pollIds } } }),
    prisma.events.deleteMany({ where: { id: { in: eventIds } } }),
    prisma.recitatives.deleteMany({
      where: { created_by_user_id: { in: userIds } },
    }),
    prisma.videos.deleteMany({
      where: { created_by_user_id: { in: userIds } },
    }),
    prisma.video_categories.deleteMany({
      where: { created_by_user_id: { in: userIds } },
    }),
    prisma.sheet_designs.deleteMany({
      where: { created_by_user_id: { in: userIds } },
    }),
    prisma.invite_requests.deleteMany({
      where: {
        OR: [
          { id: { in: requestIds } },
          { decided_by_user_id: { in: userIds } },
        ],
      },
    }),
    prisma.invites.deleteMany({ where: { id: { in: inviteIds } } }),
    prisma.quiz_cancellations.deleteMany({
      where: { user_id: { in: userIds } },
    }),
    prisma.audit_logs.deleteMany({ where: { user_id: { in: userIds } } }),
    prisma.user_sessions.deleteMany({ where: { user_id: { in: userIds } } }),
    prisma.user_tokens.deleteMany({ where: { user_id: { in: userIds } } }),
    prisma.media.deleteMany({
      where: { uploaded_by_user_id: { in: userIds } },
    }),
    prisma.image_authorizations.deleteMany({
      where: {
        OR: [
          { person_id: { in: personIds } },
          { authorized_by_person_id: { in: personIds } },
        ],
      },
    }),
    prisma.person_guardians.deleteMany({
      where: {
        OR: [
          { child_person_id: { in: personIds } },
          { guardian_person_id: { in: personIds } },
        ],
      },
    }),
    prisma.users.deleteMany({ where: { id: { in: userIds } } }),
    prisma.people.deleteMany({ where: { id: { in: personIds } } }),
  ]);

  const second = await prisma.congregations.findFirst({
    where: { name: SECOND_CONGREGATION },
  });
  if (second) {
    await prisma.congregations
      .delete({ where: { id: second.id } })
      .catch(() => {
        console.log(
          `Aviso: a "${SECOND_CONGREGATION}" ficou porque tem dados criados por você.`,
        );
      });
  }

  console.log(
    `Dados de exemplo apagados (${users.length} contas, ${people.length} pessoas, ${postIds.length} publicações).`,
  );
  return true;
}

// ---------------------------------------------------------------------------
// Criação
// ---------------------------------------------------------------------------

async function createDemo(prisma: Db) {
  const adminUser =
    (await prisma.users.findUnique({
      where: { username: ADMIN_USERNAME },
      include: { person: true },
    })) ??
    (await prisma.users.findFirst({
      where: { is_system_admin: true, status: 'A' },
      orderBy: { id: 'asc' },
      include: { person: true },
    }));
  if (!adminUser) {
    throw new Error(
      'Nenhum admin encontrado. Rode antes: pnpm --filter api bootstrap:admin',
    );
  }
  const C = adminUser.person.congregation_id;
  const congregation = await prisma.congregations.findUniqueOrThrow({
    where: { id: C },
  });
  console.log(
    `Usando a congregação "${congregation.name}" (id ${C}) do admin "${adminUser.username}".`,
  );

  // Endereço da congregação (aparece nos detalhes)
  if (!congregation.city) {
    await prisma.congregations.update({
      where: { id: C },
      data: {
        street: 'Rua das Oliveiras',
        number: '120',
        district: 'Centro',
        city: 'Campinas',
        state: 'SP',
        zip_code: '13010000',
      },
    });
  }
  const second = await prisma.congregations.create({
    data: {
      name: SECOND_CONGREGATION,
      street: 'Av. Brasil',
      number: '845',
      district: 'Vila Nova',
      city: 'Campinas',
      state: 'SP',
      zip_code: '13060000',
    },
  });

  console.log('Criando pessoas e contas...');
  const passwordHash = await argon2.hash(DEMO_PASSWORD, {
    type: argon2.argon2id,
  });
  const t = todaySp();

  type Created = {
    personId: number;
    userId?: number;
    spec: PersonSpec;
    congregationId: number;
  };
  const byKey = new Map<string, Created>();
  let phone = 11900000000 + between(1000, 9000) * 100;

  async function createPerson(spec: PersonSpec, congregationId: number) {
    let birth: Date;
    if (spec.birthdayIn !== undefined) {
      // Aniversário daqui a N dias (0 = hoje), completando `age` anos.
      const b = new Date(Date.UTC(t.y, t.m - 1, t.d) + spec.birthdayIn * DAY);
      birth = dateOnly(
        b.getUTCFullYear() - spec.age,
        b.getUTCMonth() + 1,
        b.getUTCDate(),
      );
    } else {
      // Longe de hoje (2 a 10 meses), para não virar aniversariante por acaso.
      const month = ((t.m - 1 + between(2, 10)) % 12) + 1;
      birth = dateOnly(
        t.y - spec.age - (month > t.m ? 1 : 0),
        month,
        between(1, 28),
      );
    }
    const adult = spec.role !== 'LAMB';
    const email = adult ? `${slug(spec.fullName)}@${EMAIL_DOMAIN}` : null;
    phone += between(7, 97);
    const person = await prisma.people.create({
      data: {
        congregation_id: congregationId,
        role: spec.role,
        gender: spec.gender,
        full_name: spec.fullName,
        preferred_name: spec.preferredName,
        birth_date: birth,
        email,
        whatsapp: adult && chance(0.7) ? String(phone) : null,
        street: adult
          ? pick([
              'Rua das Palmeiras',
              'Rua Sete de Setembro',
              'Av. Brasil',
              'Rua da Paz',
              'Rua São João',
            ])
          : null,
        number: adult ? String(between(10, 999)) : null,
        district: spec.district ?? null,
        city: 'Campinas',
        state: 'SP',
        notes: `${MARK} Pessoa fictícia criada pelo seed:demo.`,
        created_at: hoursAgo(between(24 * 30, 24 * 400)),
      },
    });
    const created: Created = { personId: person.id, spec, congregationId };
    byKey.set(spec.key, created);
    return created;
  }

  async function createAccount(
    created: Created,
    verificationPersonId: number | null,
  ) {
    const user = await prisma.users.create({
      data: {
        person_id: created.personId,
        verification_person_id: verificationPersonId,
        username: `${USER_PREFIX}${created.spec.key.replace(/^v_/, 'vn_')}`,
        password_hash: passwordHash,
        email_verified_at: new Date(),
        status: 'A',
        created_at: hoursAgo(between(24 * 20, 24 * 300)),
      },
    });
    created.userId = user.id;
  }

  for (const spec of ADULTS) {
    const created = await createPerson(spec, C);
    if (spec.account) await createAccount(created, null);
  }
  for (const spec of CHILDREN) {
    const created = await createPerson(spec, C);
    for (const [guardianKey, relationship] of spec.guardians) {
      const guardian = byKey.get(guardianKey)!;
      await prisma.person_guardians.create({
        data: {
          child_person_id: created.personId,
          guardian_person_id: guardian.personId,
          relationship,
        },
      });
    }
    const firstGuardian = byKey.get(spec.guardians[0][0])!;
    if (chance(0.8)) {
      await prisma.image_authorizations.create({
        data: {
          person_id: created.personId,
          authorized_by_person_id: firstGuardian.personId,
          terms_version: '2026-01',
          accepted_at: hoursAgo(between(24, 24 * 200)),
        },
      });
    }
    if (spec.account) {
      const withAccount =
        spec.guardians.map(([k]) => byKey.get(k)!).find((g) => g.userId) ??
        firstGuardian;
      await createAccount(created, withAccount.personId);
    }
  }
  for (const spec of SECOND) {
    const created = await createPerson(spec, second.id);
    if (spec.account) await createAccount(created, null);
  }
  const clara = byKey.get('v_clara')!;
  await prisma.person_guardians.create({
    data: {
      child_person_id: clara.personId,
      guardian_person_id: byKey.get('v_tais')!.personId,
      relationship: 'MOTHER',
    },
  });

  const user = (key: string) => byKey.get(AUTHOR_ALIAS[key] ?? key)!.userId!;
  const localUsers = [...byKey.values()]
    .filter((c) => c.userId && c.congregationId === C)
    .map((c) => c.userId!);
  const secondUsers = [...byKey.values()]
    .filter((c) => c.userId && c.congregationId === second.id)
    .map((c) => c.userId!);
  const adminId = adminUser.id;

  // ----- Publicações, comentários e curtidas -----
  console.log('Criando publicações, comentários e curtidas...');
  const postIds: {
    id: number;
    author: number;
    congregationId: number | null;
    caption: string;
  }[] = [];
  // Do mais antigo para o mais novo: os ids seguem a ordem das datas.
  for (const post of [...POSTS].sort((a, b) => b.daysAgo - a.daysAgo)) {
    const authorKey = AUTHOR_ALIAS[post.author] ?? post.author;
    const author = byKey.get(authorKey)!;
    const createdAt = new Date(
      Date.now() - post.daysAgo * DAY - between(10, 600) * 60_000,
    );
    const congregationId = post.global ? null : author.congregationId;
    const created = await prisma.posts.create({
      data: {
        author_user_id: author.userId!,
        congregation_id: congregationId,
        caption: post.text,
        created_at: createdAt,
        updated_at: createdAt,
      },
    });
    postIds.push({
      id: created.id,
      author: author.userId!,
      congregationId,
      caption: post.text,
    });

    const pool = congregationId === second.id ? secondUsers : localUsers;
    for (const reactor of sample(
      pool.filter((u) => u !== author.userId!),
      between(2, Math.min(14, pool.length - 1)),
    )) {
      await prisma.post_reactions.create({
        data: {
          post_id: created.id,
          user_id: reactor,
          reaction_type: chance(0.75) ? 'HEART' : 'CLAP',
          created_at: new Date(createdAt.getTime() + between(5, 600) * 60_000),
        },
      });
    }
    const commenters = sample(
      pool.filter((u) => u !== author.userId!),
      between(0, 5),
    );
    let at = createdAt.getTime();
    for (const commenter of commenters) {
      at += between(3, 180) * 60_000;
      await prisma.post_comments.create({
        data: {
          post_id: created.id,
          user_id: commenter,
          body: pick(COMMENTS),
          created_at: new Date(Math.min(at, Date.now() - 60_000)),
        },
      });
    }
  }
  // O admin curte várias (aba "Minhas curtidas")
  for (const post of sample(
    postIds.filter((p) => p.congregationId !== second.id),
    9,
  )) {
    await prisma.post_reactions.upsert({
      where: { post_id_user_id: { post_id: post.id, user_id: adminId } },
      update: {},
      create: {
        post_id: post.id,
        user_id: adminId,
        reaction_type: chance(0.7) ? 'HEART' : 'CLAP',
      },
    });
  }

  // Avisos fixados
  const pinnedIds: number[] = [];
  for (const notice of PINNED) {
    const author = user(notice.author);
    const pinnedAt = hoursAgo(between(2, 30));
    const created = await prisma.posts.create({
      data: {
        author_user_id: author,
        congregation_id: C,
        caption: notice.text,
        pinned_at: pinnedAt,
        pinned_until: new Date(Date.now() + notice.days * DAY),
        pinned_by_user_id: author,
        created_at: pinnedAt,
      },
    });
    pinnedIds.push(created.id);
    postIds.push({
      id: created.id,
      author,
      congregationId: C,
      caption: notice.text,
    });
    for (const reactor of sample(
      localUsers.filter((u) => u !== author),
      10,
    )) {
      await prisma.post_reactions.create({
        data: { post_id: created.id, user_id: reactor, reaction_type: 'HEART' },
      });
    }
  }

  // ----- Quizzes e ranking -----
  console.log('Criando quizzes e respostas (ranking)...');
  const quizIds: number[] = [];
  for (const [index, quiz] of QUIZZES.entries()) {
    const createdAt = hoursAgo(24 * (40 - index * 7));
    const created = await prisma.quizzes.create({
      data: {
        title: quiz.title,
        description: quiz.description,
        quiz_state: quiz.state,
        max_attempts: quiz.state === 'ACTIVE' ? 2 : 1,
        created_by_user_id: user(index % 2 === 0 ? 'jose' : 'marta'),
        created_at: createdAt,
      },
    });
    quizIds.push(created.id);
    const questions: {
      id: number;
      points: number;
      options: { id: number; correct: boolean }[];
    }[] = [];
    for (const [qIndex, [text, options, correct]] of quiz.questions.entries()) {
      const points = pick([10, 10, 20]);
      const question = await prisma.quiz_questions.create({
        data: {
          quiz_id: created.id,
          question_text: text,
          points,
          position: qIndex + 1,
        },
      });
      const optionRows: { id: number; correct: boolean }[] = [];
      for (const [oIndex, option] of options.entries()) {
        const row = await prisma.quiz_options.create({
          data: {
            question_id: question.id,
            option_text: option,
            is_correct: oIndex === correct,
            position: oIndex + 1,
          },
        });
        optionRows.push({ id: row.id, correct: oIndex === correct });
      }
      questions.push({ id: question.id, points, options: optionRows });
    }
    if (quiz.state === 'DRAFT') continue;

    const players = sample(
      [...localUsers, ...secondUsers],
      quiz.state === 'CLOSED' ? 14 : between(12, 20),
    );
    for (const player of players) {
      const skill = 0.45 + rand() * 0.5;
      const attempts = quiz.state === 'ACTIVE' && chance(0.25) ? 2 : 1;
      for (let a = 0; a < attempts; a++) {
        const answers = questions.map((q) => {
          const right = chance(skill);
          const option = right
            ? q.options.find((o) => o.correct)!
            : pick(q.options.filter((o) => !o.correct));
          return { q, option, right };
        });
        const score = answers.reduce(
          (s, x) => s + (x.right ? x.q.points : 0),
          0,
        );
        const correctCount = answers.filter((x) => x.right).length;
        const owner = [...byKey.values()].find((c) => c.userId === player)!;
        const attempt = await prisma.quiz_attempts.create({
          data: {
            quiz_id: created.id,
            user_id: player,
            congregation_id: owner.congregationId,
            score,
            correct_answers: correctCount,
            total_questions: questions.length,
            created_at: new Date(
              createdAt.getTime() + between(1, 24 * 6) * HOUR + a * HOUR,
            ),
          },
        });
        await prisma.quiz_answers.createMany({
          data: answers.map((x) => ({
            attempt_id: attempt.id,
            question_id: x.q.id,
            selected_option_id: x.option.id,
            is_correct: x.right,
            points_awarded: x.right ? x.q.points : 0,
          })),
        });
      }
    }
  }

  // ----- Recitativos -----
  console.log('Criando recitativos...');
  const kids = CHILDREN.map((c) => c.fullName).concat([
    'Lucas Teixeira',
    'Larissa Duarte',
    'João Pedro Machado',
    'Mateus Correia',
  ]);
  const assistants = ['marta', 'paulo', 'lidia'];
  // Domingos: 8 passados e 4 próximos
  const daysToSunday = (7 - t.weekday) % 7;
  const groups = ['FIRST', 'SECOND', 'THIRD', 'FOURTH'] as const;
  let recitativeCount = 0;
  for (let w = -8; w <= 3; w++) {
    const date = dateOnlyFromToday(daysToSunday + w * 7);
    const names = sample(kids, w >= 0 ? between(5, 7) : between(3, 6));
    for (const [i, name] of names.entries()) {
      const [book, chapter, maxVerse] = pick(BOOKS);
      const start = between(1, Math.max(1, maxVerse - 2));
      const end = Math.min(maxVerse, start + between(0, 3));
      const child = CHILDREN.find((c) => c.fullName === name);
      const gender =
        child?.gender ??
        ADULTS.find((a) => a.fullName === name)?.gender ??
        'FEMALE';
      await prisma.recitatives.create({
        data: {
          name,
          group_number: groups[i % 4],
          bible_book: book,
          bible_chapter: chapter,
          bible_verse: start === end ? String(start) : `${start}-${end}`,
          verse_start: start,
          verse_end: end,
          gender,
          congregation_id: C,
          created_by_user_id: user(pick(assistants)),
          recitative_date: date,
          after_text: pick(HYMNS),
          reciters_count: chance(0.2) ? 2 : 1,
        },
      });
      recitativeCount++;
    }
  }
  for (let i = 0; i < 4; i++) {
    const [book, chapter] = pick(BOOKS);
    await prisma.recitatives.create({
      data: {
        name: pick(['Clara Leal', 'Caio Alves', 'Taís Ribeiro']),
        group_number: 'FIRST',
        bible_book: book,
        bible_chapter: chapter,
        bible_verse: '1-2',
        verse_start: 1,
        verse_end: 2,
        gender: 'FEMALE',
        congregation_id: second.id,
        created_by_user_id: user('v_debora'),
        recitative_date: dateOnlyFromToday(daysToSunday + i * 7),
        after_text: 'Hino 5',
        reciters_count: 1,
      },
    });
  }

  // ----- Agenda -----
  console.log('Criando agenda...');
  const nextSunday = daysToSunday === 0 ? 0 : daysToSunday;
  const lastSunday = nextSunday - 7;
  const daysToThursday = (4 - t.weekday + 7) % 7;
  const eventSpecs = [
    {
      title: 'Culto de domingo',
      category: 'WORSHIP',
      start: dayFromToday(lastSunday - 56, 18, 30),
      duration: 90,
      recurrence: 'WEEKLY',
      location: 'Casa de oração',
      description: 'Culto oficial. Chegue com antecedência.',
    },
    {
      title: 'Culto de quinta-feira',
      category: 'WORSHIP',
      start: dayFromToday(daysToThursday - 63, 19, 30),
      duration: 75,
      recurrence: 'WEEKLY',
      location: 'Casa de oração',
    },
    {
      title: 'Ensaio da orquestra',
      category: 'REHEARSAL',
      start: dayFromToday(daysToSunday - 1 - 28, 15, 0),
      duration: 120,
      recurrence: 'BIWEEKLY',
      location: 'Salão dos fundos',
      description: 'Trazer hinário e estante.',
    },
    {
      title: 'Reunião de jovens',
      category: 'YOUTH',
      start: dayFromToday(-40, 19, 0),
      duration: 90,
      recurrence: 'MONTHLY',
      location: 'Sala 2',
      description: 'Estudo do livro de Jonas.',
    },
    {
      title: 'Reunião das crianças',
      category: 'CHILDREN',
      start: dayFromToday(daysToSunday - 21, 9, 30),
      duration: 60,
      recurrence: 'BIWEEKLY',
      location: 'Sala das crianças',
    },
    {
      title: 'Santa Ceia',
      category: 'WORSHIP',
      start: dayFromToday(nextSunday === 0 ? 7 : nextSunday, 18, 30),
      duration: 120,
      recurrence: 'NONE',
      location: 'Casa de oração',
      description: 'Venham em jejum e oração.',
    },
    {
      title: 'Batismo',
      category: 'WORSHIP',
      start: dayFromToday(6, 15, 0),
      duration: 90,
      recurrence: 'NONE',
      location: 'Casa de oração',
    },
    {
      title: 'Reunião do ministério',
      category: 'MEETING',
      start: dayFromToday(0, 20, 30),
      duration: 60,
      recurrence: 'NONE',
      location: 'Sala da administração',
      description: 'Pauta: confraternização de fim de ano.',
    },
    {
      title: 'Limpeza da casa de oração',
      category: 'OTHER',
      start: dayFromToday(daysToSunday - 1 || 6, 8, 0),
      duration: 180,
      recurrence: 'NONE',
      location: 'Casa de oração',
      description: 'Teremos café para todos.',
    },
    {
      title: 'Confraternização das crianças',
      category: 'CHILDREN',
      start: dayFromToday(12, 16, 0),
      duration: 150,
      recurrence: 'NONE',
      location: 'Salão dos fundos',
      description: 'Cada família leva um prato doce ou salgado.',
    },
  ] as const;
  const eventIds: { id: number; title: string; start: Date }[] = [];
  for (const [i, e] of eventSpecs.entries()) {
    const created = await prisma.events.create({
      data: {
        congregation_id: C,
        created_by_user_id: user(
          i % 3 === 0 ? 'jose' : i % 3 === 1 ? 'marta' : 'antonio',
        ),
        title: e.title,
        description: 'description' in e ? e.description : null,
        location: e.location,
        category: e.category,
        starts_at: e.start,
        duration_minutes: e.duration,
        recurrence: e.recurrence,
      },
    });
    eventIds.push({ id: created.id, title: e.title, start: e.start });
  }
  await prisma.events.create({
    data: {
      congregation_id: second.id,
      created_by_user_id: user('v_sergio'),
      title: 'Culto de jovens (Vila Nova)',
      category: 'YOUTH',
      location: 'Vila Nova',
      starts_at: dayFromToday(3, 19, 30),
      duration_minutes: 90,
      recurrence: 'NONE',
    },
  });

  // ----- Enquetes -----
  console.log('Criando enquetes...');
  const pollSpecs = [
    {
      q: 'Qual o melhor horário para o ensaio da orquestra?',
      d: 'Vamos ajustar para que mais irmãos possam participar.',
      opts: ['Sábado 9h', 'Sábado 15h', 'Domingo 14h'],
      multiple: false,
      vis: 'ALWAYS',
      closes: 5,
      author: 'paulo',
    },
    {
      q: 'O que levar na confraternização das crianças?',
      d: 'Pode marcar mais de uma opção.',
      opts: ['Bolo', 'Salgados', 'Frutas', 'Sucos', 'Pipoca'],
      multiple: true,
      vis: 'AFTER_VOTE',
      closes: 10,
      author: 'lidia',
    },
    {
      q: 'Tema do próximo encontro de jovens',
      d: null,
      opts: ['Livro de Jonas', 'Parábolas de Jesus', 'Vida de Davi'],
      multiple: false,
      vis: 'AFTER_CLOSE',
      closes: 2,
      author: 'samuel',
    },
    {
      q: 'Onde fazer o passeio de fim de ano?',
      d: 'Enquete encerrada.',
      opts: ['Parque Taquaral', 'Sítio do irmão Eliseu', 'Lagoa do Bosque'],
      multiple: false,
      vis: 'ALWAYS',
      closes: -3,
      author: 'antonio',
    },
  ] as const;
  const pollIds: { id: number; q: string }[] = [];
  for (const [i, p] of pollSpecs.entries()) {
    const createdAt = hoursAgo(24 * (i + 1) + between(1, 10));
    const closesAt = new Date(Date.now() + p.closes * DAY);
    const poll = await prisma.polls.create({
      data: {
        congregation_id: C,
        created_by_user_id: user(p.author),
        question: p.q,
        description: p.d,
        allow_multiple: p.multiple,
        results_visibility: p.vis,
        closes_at: closesAt,
        closed_at: p.closes < 0 ? closesAt : null,
        created_at: createdAt,
      },
    });
    pollIds.push({ id: poll.id, q: p.q });
    const options: { id: number }[] = [];
    for (const [pos, text] of p.opts.entries()) {
      options.push(
        await prisma.poll_options.create({
          data: { poll_id: poll.id, option_text: text, position: pos + 1 },
        }),
      );
    }
    const weights = options.map(() => 0.3 + rand());
    const total = weights.reduce((a, b) => a + b, 0);
    const choose = () => {
      let r = rand() * total;
      for (const [k, w] of weights.entries()) {
        if ((r -= w) <= 0) return options[k];
      }
      return options[0];
    };
    for (const voter of sample(
      localUsers,
      between(10, localUsers.length - 2),
    )) {
      const chosen = p.multiple ? sample(options, between(1, 3)) : [choose()];
      await prisma.poll_votes.createMany({
        data: chosen.map((o) => ({
          poll_id: poll.id,
          option_id: o.id,
          user_id: voter,
        })),
      });
    }
  }

  // ----- Vídeos -----
  console.log('Criando vídeos (conferindo no YouTube)...');
  const categoryIds = new Map<string, number>();
  for (const name of [
    'Histórias bíblicas',
    'Desenhos',
    'Estudos bíblicos',
    'Mulheres da Bíblia',
    'Hinos',
  ]) {
    const category = await prisma.video_categories.create({
      data: { congregation_id: C, name, created_by_user_id: user('jose') },
    });
    categoryIds.set(name, category.id);
  }
  let videoCount = 0;
  let offline = 0;
  for (const [i, v] of VIDEOS.entries()) {
    const info = await fetchOembed(v.id);
    if (!info.ok && info.gone) {
      console.log(`  - pulando ${v.id}: não está mais disponível no YouTube`);
      continue;
    }
    if (!info.ok) offline++;
    await prisma.videos.create({
      data: {
        congregation_id: C,
        created_by_user_id: user(pick(['jose', 'marta', 'paulo'])),
        youtube_id: v.id,
        title: (info.ok && info.title) || v.title,
        description: v.description ?? null,
        channel_name: info.ok ? (info.channel ?? null) : null,
        audience: v.audience,
        featured: v.featured ?? false,
        position: i + 1,
        links: {
          create: v.categories.map((name) => ({
            category_id: categoryIds.get(name)!,
          })),
        },
      },
    });
    videoCount++;
  }
  if (offline > 0)
    console.log(
      `  (${offline} vídeos sem consulta ao YouTube: ficaram com o título do script)`,
    );

  // ----- Designs de ficha -----
  console.log('Criando designs de ficha...');
  await prisma.sheet_designs.create({
    data: {
      congregation_id: C,
      created_by_user_id: user('marta'),
      name: 'Natal',
      kind: 'CONFIGURABLE',
      config: normalizeDesignConfig('CONFIGURABLE', {
        headerText: 'Recitativo de Natal',
        headerAlign: 'center',
        fontFamily: 'serif',
        accentColor: '#b91c1c',
        lineColor: '#9ca3af',
        backgroundColor: '#fff8e7',
        border: 'double',
        borderColor: '#b91c1c',
        decoration: 'flower',
      }),
    },
  });
  await prisma.sheet_designs.create({
    data: {
      congregation_id: C,
      created_by_user_id: user('lidia'),
      name: 'Crianças (colorido)',
      kind: 'CONFIGURABLE',
      config: normalizeDesignConfig('CONFIGURABLE', {
        headerText: 'Meu recitativo',
        fontFamily: 'rounded',
        textColor: '#1e3a8a',
        accentColor: '#2563eb',
        lineColor: '#93c5fd',
        backgroundColor: '#eff6ff',
        border: 'rounded',
        borderColor: '#60a5fa',
        decoration: 'rotate',
        decorationPosition: 'left',
      }),
    },
  });
  await prisma.sheet_designs.create({
    data: {
      congregation_id: C,
      created_by_user_id: user('paulo'),
      name: 'Simples (sem enfeite)',
      kind: 'CONFIGURABLE',
      config: normalizeDesignConfig('CONFIGURABLE', {
        headerText: '',
        border: 'solid',
        decoration: 'none',
      }),
    },
  });

  // ----- Convites -----
  console.log('Criando convites e pedidos...');
  const invite = await prisma.invites.create({
    data: {
      token_hash: createHash('sha256').update(randomBytes(32)).digest('hex'),
      congregation_id: C,
      role: 'GUARDIAN',
      max_uses: 20,
      uses: 4,
      expires_at: new Date(Date.now() + 12 * DAY),
      note: 'Grupo de WhatsApp da congregação',
      created_by_user_id: user('jose'),
      created_at: hoursAgo(24 * 3),
    },
  });
  await prisma.invites.create({
    data: {
      token_hash: createHash('sha256').update(randomBytes(32)).digest('hex'),
      congregation_id: C,
      role: 'ASSISTANT',
      max_uses: 1,
      uses: 0,
      expires_at: new Date(Date.now() + 5 * DAY),
      note: 'Nova auxiliar das crianças',
      created_by_user_id: user('jose'),
      created_at: hoursAgo(20),
    },
  });
  const requestSpecs = [
    {
      name: 'Carolina Mendes Rocha',
      nick: 'Carol Rocha',
      gender: 'FEMALE',
      status: 'PENDING',
      hours: 3,
    },
    {
      name: 'Felipe Augusto Barros',
      nick: 'Felipe Barros',
      gender: 'MALE',
      status: 'PENDING',
      hours: 9,
    },
    {
      name: 'Patrícia Lima Torres',
      nick: 'Patrícia Torres',
      gender: 'FEMALE',
      status: 'PENDING',
      hours: 26,
    },
    {
      name: 'Rodrigo Silva Pacheco',
      nick: 'Rodrigo Pacheco',
      gender: 'MALE',
      status: 'REJECTED',
      hours: 50,
    },
  ] as const;
  const requestIds: { id: number; name: string }[] = [];
  for (const r of requestSpecs) {
    const created = await prisma.invite_requests.create({
      data: {
        invite_id: invite.id,
        full_name: r.name,
        preferred_name: r.nick,
        birth_date: dateOnly(
          t.y - between(20, 50),
          between(1, 12),
          between(1, 28),
        ),
        gender: r.gender,
        email: `${slug(r.name)}@${EMAIL_DOMAIN}`,
        username: `pedido.${slug(r.nick)}`,
        password_hash: passwordHash,
        request_status: r.status,
        decided_by_user_id: r.status === 'REJECTED' ? user('jose') : null,
        decided_at: r.status === 'REJECTED' ? hoursAgo(40) : null,
        ip_address: '127.0.0.1',
        created_at: hoursAgo(r.hours),
      },
    });
    requestIds.push({ id: created.id, name: r.name });
  }

  // ----- Denúncias -----
  console.log('Criando denúncias...');
  const comments = await prisma.post_comments.findMany({
    where: { post_id: { in: postIds.map((p) => p.id) } },
    take: 6,
    orderBy: { id: 'desc' },
  });
  const reportIds: { id: number; text: string }[] = [];
  const reportSpecs = [
    {
      reporter: 'camila',
      type: 'POST' as const,
      target: postIds[17],
      reason: 'SPAM' as const,
      details: 'Parece anúncio, não é assunto da congregação.',
    },
    {
      reporter: 'raquel',
      type: 'COMMENT' as const,
      target: comments[0],
      reason: 'INAPPROPRIATE' as const,
      details: null,
    },
    {
      reporter: 'eliseu',
      type: 'COMMENT' as const,
      target: comments[1],
      reason: 'OFFENSIVE' as const,
      details: 'Achei o tom desrespeitoso.',
    },
  ];
  for (const r of reportSpecs) {
    if (!r.target) continue;
    const report = await prisma.content_reports.create({
      data: {
        reporter_user_id: user(r.reporter),
        target_type: r.type,
        target_id: r.target.id,
        reason: r.reason,
        details: r.details,
        created_at: hoursAgo(between(1, 30)),
      },
    });
    reportIds.push({
      id: report.id,
      text: 'caption' in r.target ? r.target.caption : r.target.body,
    });
  }
  if (comments[2]) {
    await prisma.content_reports.create({
      data: {
        reporter_user_id: user('ana'),
        target_type: 'COMMENT',
        target_id: comments[2].id,
        reason: 'OTHER',
        details: 'Já resolvido.',
        report_status: 'KEPT',
        resolved_by_user_id: user('jose'),
        resolved_at: hoursAgo(70),
        created_at: hoursAgo(80),
      },
    });
  }

  // ----- Notificações do admin (sininho) -----
  console.log('Criando notificações...');
  const notes: {
    type: string;
    actor: number | null;
    entity: string;
    id: number;
    preview: string;
    minutes: number;
    read: boolean;
  }[] = [];
  for (const r of reportIds)
    notes.push({
      type: 'REPORT_CREATED',
      actor: null,
      entity: 'report',
      id: r.id,
      preview: r.text.slice(0, 200),
      minutes: between(30, 600),
      read: false,
    });
  for (const rq of requestIds.slice(0, 3))
    notes.push({
      type: 'INVITE_REQUEST',
      actor: null,
      entity: 'invite_request',
      id: rq.id,
      preview: `${rq.name} · ${congregation.name}`,
      minutes: between(60, 1500),
      read: false,
    });
  notes.push({
    type: 'PINNED_NOTICE',
    actor: user('jose'),
    entity: 'post',
    id: pinnedIds[0],
    preview: PINNED[0].text.slice(0, 200),
    minutes: 120,
    read: false,
  });
  notes.push({
    type: 'PINNED_NOTICE',
    actor: user('antonio'),
    entity: 'post',
    id: pinnedIds[1],
    preview: PINNED[1].text.slice(0, 200),
    minutes: 900,
    read: true,
  });
  for (const key of ['ana', 'thiago', 'alice']) {
    notes.push({
      type: 'BIRTHDAY',
      actor: null,
      entity: 'person',
      id: byKey.get(key)!.personId,
      preview: byKey.get(key)!.spec.preferredName,
      minutes: between(60, 400),
      read: false,
    });
  }
  notes.push({
    type: 'POLL_CREATED',
    actor: user('lidia'),
    entity: 'poll',
    id: pollIds[1].id,
    preview: pollIds[1].q,
    minutes: 60 * 20,
    read: true,
  });
  notes.push({
    type: 'POLL_CREATED',
    actor: user('samuel'),
    entity: 'poll',
    id: pollIds[2].id,
    preview: pollIds[2].q,
    minutes: 60 * 46,
    read: true,
  });
  notes.push({
    type: 'QUIZ_PUBLISHED',
    actor: user('marta'),
    entity: 'quiz',
    id: quizIds[2],
    preview: QUIZZES[2].title,
    minutes: 60 * 30,
    read: true,
  });
  const meeting = eventIds.find((e) => e.title === 'Reunião do ministério')!;
  notes.push({
    type: 'EVENT_REMINDER_DAY',
    actor: null,
    entity: 'event',
    id: meeting.id,
    preview: `${meeting.title} · hoje às 20:30`,
    minutes: 240,
    read: false,
  });
  for (const n of notes) {
    await prisma.notifications.create({
      data: {
        user_id: adminId,
        actor_user_id: n.actor,
        type: n.type,
        entity_type: n.entity,
        entity_id: n.id,
        preview: n.preview,
        read_at: n.read ? minutesAgo(n.minutes - 5) : null,
        created_at: minutesAgo(n.minutes),
      },
    });
  }
  // A Ana (demo_ana) também tem sininho cheio, para quem entrar como ela.
  const anaPost = postIds.find((p) => p.author === user('ana'))!;
  for (const actor of sample(
    localUsers.filter((u) => u !== user('ana')),
    6,
  )) {
    await prisma.notifications.create({
      data: {
        user_id: user('ana'),
        actor_user_id: actor,
        type: chance(0.5) ? 'POST_COMMENT' : 'POST_REACTION',
        entity_type: 'post',
        entity_id: anaPost.id,
        preview: chance(0.5) ? pick(COMMENTS) : anaPost.caption.slice(0, 200),
        created_at: minutesAgo(between(10, 2000)),
      },
    });
  }

  // ----- Auditoria -----
  const auditActions = [
    ['PERSON_CREATE', 'person'],
    ['USER_CREATE', 'user'],
    ['POST_CREATE', 'post'],
    ['RECITATIVE_CREATE', 'recitative'],
    ['EVENT_CREATE', 'event'],
    ['POLL_CREATE', 'poll'],
    ['VIDEO_CREATE', 'video'],
    ['QUIZ_PUBLISH', 'quiz'],
    ['POST_PIN', 'post'],
    ['INVITE_CREATE', 'invite'],
    ['SHEET_DESIGN_CREATE', 'sheet_design'],
    ['LOGIN', 'user'],
  ] as const;
  await prisma.audit_logs.createMany({
    data: Array.from({ length: 60 }, () => {
      const [action, entity] = pick(auditActions);
      return {
        user_id: user(pick(['jose', 'antonio', 'marta', 'paulo', 'lidia'])),
        action,
        entity_type: entity,
        entity_id: between(1, 500),
        metadata: { origem: 'seed:demo' },
        created_at: minutesAgo(between(10, 60 * 24 * 30)),
      };
    }),
  });

  const accounts = [...byKey.values()].filter((c) => c.userId).length;
  console.log(`
Pronto! Dados de exemplo criados:
  - ${byKey.size} pessoas (${CHILDREN.length + 1} crianças com responsáveis) e ${accounts} contas
  - ${postIds.length} publicações (2 avisos fixados), com comentários e curtidas
  - ${QUIZZES.length} quizzes com ranking, ${recitativeCount + 4} recitativos, ${eventSpecs.length + 1} eventos
  - ${pollSpecs.length} enquetes, ${videoCount} vídeos, 3 designs de ficha
  - convites, ${requestSpecs.length} pedidos de cadastro, denúncias, auditoria e ${notes.length} notificações para "${adminUser.username}"
  - 2ª congregação: "${SECOND_CONGREGATION}"

Entre com seu admin, ou com uma conta de exemplo (senha: ${DEMO_PASSWORD}):
  demo_jose (Ministério) · demo_marta (Auxiliar) · demo_ana (membro, aniversariante) · demo_sofia (criança)

Para apagar tudo o que é de exemplo: pnpm --filter api seed:demo -- --remove
`);
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'seed:demo não roda com NODE_ENV=production. É só para o banco local.',
    );
  }
  const args = process.argv.slice(2);
  const prisma = createPrisma();
  try {
    if (args.includes('--remove')) {
      await removeDemo(prisma);
      return;
    }
    const existing = await prisma.users.count({
      where: { username: { startsWith: USER_PREFIX } },
    });
    if (existing > 0) {
      if (!args.includes('--reset')) {
        console.log(
          '\nJá existem dados de exemplo. Para recriar: pnpm --filter api seed:demo -- --reset\n',
        );
        return;
      }
      await removeDemo(prisma);
    }
    await createDemo(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(
    `\nErro: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exit(1);
});
