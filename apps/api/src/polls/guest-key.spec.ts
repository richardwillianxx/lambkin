import { guestKey } from './polls.service';

describe('guestKey', () => {
  it('ignora acentos, maiúsculas e espaços extras', () => {
    expect(guestKey('  José   da Silva ')).toBe('jose da silva');
    expect(guestKey('JOSÉ DA SILVA')).toBe(guestKey('jose da silva'));
    expect(guestKey('Conceição')).toBe('conceicao');
  });

  it('nomes diferentes continuam diferentes', () => {
    expect(guestKey('Ana Maria')).not.toBe(guestKey('Ana Mara'));
  });
});
