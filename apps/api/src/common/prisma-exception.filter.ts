import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

type PrismaKnownError = {
  name: string;
  code: string;
  meta?: Record<string, unknown>;
};

const PRISMA_STATUS: Record<string, { status: HttpStatus; message: string }> = {
  // Violação de campo único (e-mail, WhatsApp, usuário...).
  P2002: {
    status: HttpStatus.CONFLICT,
    message: 'Já existe um registro com esses dados.',
  },
  // Registro não encontrado em update/delete.
  P2025: {
    status: HttpStatus.NOT_FOUND,
    message: 'Registro não encontrado.',
  },
  // Valor maior que a coluna.
  P2000: {
    status: HttpStatus.BAD_REQUEST,
    message: 'Algum campo passou do tamanho permitido.',
  },
  // Chave estrangeira inválida (ex.: id de congregação que não existe).
  P2003: {
    status: HttpStatus.BAD_REQUEST,
    message: 'Referência inválida.',
  },
};

export function isPrismaKnownError(error: unknown): error is PrismaKnownError {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'PrismaClientKnownRequestError' &&
    typeof (error as { code?: unknown }).code === 'string'
  );
}

/**
 * Converte erros conhecidos do Prisma em respostas HTTP claras.
 * Sem isto, uma violação de unicidade em condição de corrida
 * (duas requisições ao mesmo tempo) virava erro 500.
 * Erros não mapeados viram 500 genérico, sem expor detalhes do banco.
 */
@Catch()
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      response.status(exception.getStatus()).json(exception.getResponse());
      return;
    }

    if (isPrismaKnownError(exception) && PRISMA_STATUS[exception.code]) {
      const { status, message } = PRISMA_STATUS[exception.code];
      response.status(status).json({ statusCode: status, message });
      return;
    }

    this.logger.error(
      exception instanceof Error ? exception.stack : String(exception),
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Erro interno do servidor.',
    });
  }
}
