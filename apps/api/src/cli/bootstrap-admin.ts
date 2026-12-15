/**
 * Cria a primeira congregação e o primeiro System Admin.
 *
 * Uso (na raiz do repositório):
 *   pnpm --filter api bootstrap:admin
 *
 * Pergunta os dados no terminal. Para rodar sem perguntas (CI/servidor),
 * defina as variáveis BOOTSTRAP_* (veja .env.example).
 *
 * Por segurança, não faz nada se já existir um System Admin ativo,
 * a menos que receba --force.
 */
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import * as argon2 from 'argon2';
import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';
import * as readline from 'node:readline';
import { PrismaClient } from '../../generated/prisma/client';

// Mesmo comportamento da API: .env em apps/api ou na raiz do repositório.
loadEnv({ path: resolve(process.cwd(), '.env'), quiet: true });
loadEnv({ path: resolve(process.cwd(), '../../.env'), quiet: true });

type Answers = {
  congregationName: string;
  fullName: string;
  preferredName: string;
  gender: 'MALE' | 'FEMALE';
  birthDate: string;
  email: string | null;
  whatsapp: string | null;
  username: string;
  password: string;
};

function createPrisma() {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    throw new Error('DATABASE_URL não definida. Configure o .env antes.');
  }
  const url = new URL(raw);
  const adapter = new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.substring(1),
    connectionLimit: 2,
    allowPublicKeyRetrieval: true,
  });
  return new PrismaClient({ adapter });
}

function ask(
  rl: readline.Interface,
  question: string,
  options: { defaultValue?: string; secret?: boolean } = {},
): Promise<string> {
  const suffix = options.defaultValue ? ` [${options.defaultValue}]` : '';
  return new Promise((resolveAnswer) => {
    const output = (rl as unknown as { output: NodeJS.WriteStream }).output;
    const anyRl = rl as unknown as { _writeToOutput?: (s: string) => void };
    const originalWrite = anyRl._writeToOutput;

    rl.question(`${question}${suffix}: `, (answer) => {
      if (options.secret) {
        anyRl._writeToOutput = originalWrite;
        output.write('\n');
      }
      resolveAnswer(answer.trim() || options.defaultValue || '');
    });

    if (options.secret) {
      anyRl._writeToOutput = (text: string) => {
        if (text.includes(question)) output.write(text);
        else output.write('*');
      };
    }
  });
}

async function collectAnswers(): Promise<Answers> {
  const env = process.env;

  if (env.BOOTSTRAP_USERNAME && env.BOOTSTRAP_PASSWORD) {
    return {
      congregationName:
        env.BOOTSTRAP_CONGREGATION_NAME ?? 'Congregação Principal',
      fullName: env.BOOTSTRAP_FULL_NAME ?? 'Administrador',
      preferredName: env.BOOTSTRAP_PREFERRED_NAME ?? 'Admin',
      gender: env.BOOTSTRAP_GENDER === 'FEMALE' ? 'FEMALE' : 'MALE',
      birthDate: env.BOOTSTRAP_BIRTH_DATE ?? '1990-01-01',
      email: env.BOOTSTRAP_EMAIL || null,
      whatsapp: env.BOOTSTRAP_WHATSAPP || null,
      username: env.BOOTSTRAP_USERNAME,
      password: env.BOOTSTRAP_PASSWORD,
    };
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    console.log('\nLambkin — criação do primeiro administrador\n');
    const congregationName = await ask(rl, 'Nome da congregação', {
      defaultValue: 'Congregação Principal',
    });
    const fullName = await ask(rl, 'Nome completo do administrador');
    const preferredName = await ask(rl, 'Como prefere ser chamado', {
      defaultValue: fullName.split(' ')[0],
    });
    const genderAnswer = await ask(rl, 'Gênero (M/F)', { defaultValue: 'M' });
    const birthDate = await ask(rl, 'Data de nascimento (AAAA-MM-DD)');
    const email = await ask(rl, 'E-mail (opcional)');
    const whatsapp = await ask(rl, 'WhatsApp com DDD, só números (opcional)');
    const username = await ask(rl, 'Usuário para login', {
      defaultValue: 'admin',
    });
    const password = await ask(rl, 'Senha (mínimo 6 caracteres)', {
      secret: true,
    });
    const confirm = await ask(rl, 'Confirme a senha', { secret: true });

    if (password !== confirm) {
      throw new Error('As senhas não conferem.');
    }

    return {
      congregationName,
      fullName,
      preferredName,
      gender: genderAnswer.toUpperCase().startsWith('F') ? 'FEMALE' : 'MALE',
      birthDate,
      email: email || null,
      whatsapp: whatsapp || null,
      username,
      password,
    };
  } finally {
    rl.close();
  }
}

function validate(answers: Answers) {
  const errors: string[] = [];
  if (!answers.fullName) errors.push('Nome completo é obrigatório.');
  if (!answers.preferredName) errors.push('Nome preferido é obrigatório.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(answers.birthDate)) {
    errors.push('Data de nascimento deve estar no formato AAAA-MM-DD.');
  }
  if (!/^[a-zA-Z0-9._-]{3,80}$/.test(answers.username)) {
    errors.push(
      'Usuário deve ter de 3 a 80 caracteres (letras, números, . _ -).',
    );
  }
  if (answers.password.length < 6) {
    errors.push('A senha precisa ter pelo menos 6 caracteres.');
  }
  if (!answers.email && !answers.whatsapp) {
    errors.push(
      'Informe pelo menos e-mail ou WhatsApp (usados para recuperar a senha).',
    );
  }
  if (errors.length > 0) {
    throw new Error(errors.join('\n'));
  }
}

async function main() {
  const force = process.argv.includes('--force');
  const prisma = createPrisma();

  try {
    const existingAdmin = await prisma.users.findFirst({
      where: { is_system_admin: true, status: 'A' },
    });

    if (existingAdmin && !force) {
      console.log(
        `\nJá existe um System Admin ativo (${existingAdmin.username}). Nada foi alterado.` +
          '\nUse --force para criar outro mesmo assim.\n',
      );
      return;
    }

    const answers = await collectAnswers();
    validate(answers);

    const passwordHash = await argon2.hash(answers.password, {
      type: argon2.argon2id,
    });

    const result = await prisma.$transaction(async (tx) => {
      const congregation =
        (await tx.congregations.findFirst({
          where: { name: answers.congregationName },
        })) ??
        (await tx.congregations.create({
          data: { name: answers.congregationName, status: 'A' },
        }));

      const person = await tx.people.create({
        data: {
          congregation_id: congregation.id,
          role: 'MINISTRY',
          gender: answers.gender,
          full_name: answers.fullName,
          preferred_name: answers.preferredName,
          birth_date: new Date(`${answers.birthDate}T00:00:00.000Z`),
          email: answers.email,
          whatsapp: answers.whatsapp,
        },
      });

      const now = new Date();
      const user = await tx.users.create({
        data: {
          person_id: person.id,
          username: answers.username,
          password_hash: passwordHash,
          is_system_admin: true,
          email_verified_at: answers.email ? now : null,
          whatsapp_verified_at: answers.whatsapp ? now : null,
          status: 'A',
        },
      });

      await tx.audit_logs.create({
        data: {
          user_id: user.id,
          action: 'BOOTSTRAP_ADMIN',
          entity_type: 'user',
          entity_id: user.id,
          metadata: { congregationId: congregation.id },
        },
      });

      return { congregation, user };
    });

    console.log(
      `\nPronto! Congregação "${result.congregation.name}" (id ${result.congregation.id}) ` +
        `e administrador "${result.user.username}" criados.\nFaça login no app com esse usuário.\n`,
    );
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
