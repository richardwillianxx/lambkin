import { ArgumentsHost, ForbiddenException } from '@nestjs/common';
import { PrismaExceptionFilter } from './prisma-exception.filter';

function mockHost() {
  const json = jest.fn();
  const status = jest.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

function prismaError(code: string) {
  return Object.assign(new Error('prisma'), {
    name: 'PrismaClientKnownRequestError',
    code,
  });
}

describe('PrismaExceptionFilter', () => {
  const filter = new PrismaExceptionFilter();

  it.each([
    ['P2002', 409],
    ['P2025', 404],
    ['P2000', 400],
    ['P2003', 400],
  ])('converte %s em HTTP %i', (code, expected) => {
    const { host, status } = mockHost();
    filter.catch(prismaError(code), host);
    expect(status).toHaveBeenCalledWith(expected);
  });

  it('mantém exceções HTTP do Nest como estão', () => {
    const { host, status, json } = mockHost();
    filter.catch(new ForbiddenException('sem permissão'), host);
    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'sem permissão' }),
    );
  });

  it('erro desconhecido vira 500 sem detalhes internos', () => {
    const { host, status, json } = mockHost();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    filter.catch(new Error('SELECT * FROM segredo'), host);
    expect(status).toHaveBeenCalledWith(500);
    expect(JSON.stringify(json.mock.calls)).not.toContain('segredo');
  });
});
