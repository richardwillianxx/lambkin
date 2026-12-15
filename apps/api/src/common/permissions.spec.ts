import type { AuthenticatedUser } from '../auth/auth.types';
import { Permissions } from './permissions';

function user(overrides: Partial<AuthenticatedUser> = {}): AuthenticatedUser {
  return {
    sub: 1,
    personId: 10,
    sessionId: 100,
    username: 'teste',
    isSystemAdmin: false,
    role: 'LAMB',
    congregationId: 5,
    ...overrides,
  };
}

describe('Permissions', () => {
  it('quiz: Admin, Ministério e Auxiliar criam; Responsável e Cordeiro não', () => {
    expect(Permissions.canCreateQuiz(user({ isSystemAdmin: true }))).toBe(true);
    expect(Permissions.canCreateQuiz(user({ role: 'MINISTRY' }))).toBe(true);
    expect(Permissions.canCreateQuiz(user({ role: 'ASSISTANT' }))).toBe(true);
    expect(Permissions.canCreateQuiz(user({ role: 'GUARDIAN' }))).toBe(false);
    expect(Permissions.canCreateQuiz(user({ role: 'LAMB' }))).toBe(false);
  });

  it('recitativo: só Admin e Auxiliar', () => {
    expect(Permissions.canCreateRecitative(user({ isSystemAdmin: true }))).toBe(
      true,
    );
    expect(Permissions.canCreateRecitative(user({ role: 'ASSISTANT' }))).toBe(
      true,
    );
    expect(Permissions.canCreateRecitative(user({ role: 'MINISTRY' }))).toBe(
      false,
    );
  });

  it('publicar pela congregação: só a própria (exceto Admin)', () => {
    const ministry = user({ role: 'MINISTRY', congregationId: 5 });
    expect(Permissions.canPostForCongregation(ministry, 5)).toBe(true);
    expect(Permissions.canPostForCongregation(ministry, 6)).toBe(false);
    expect(Permissions.canPostForCongregation(user({ role: 'LAMB' }), 5)).toBe(
      false,
    );
    expect(
      Permissions.canPostForCongregation(user({ isSystemAdmin: true }), 99),
    ).toBe(true);
  });

  it('gerenciar conteúdo: autor ou Admin', () => {
    expect(Permissions.canManageOwned(user({ sub: 1 }), 1)).toBe(true);
    expect(Permissions.canManageOwned(user({ sub: 1 }), 2)).toBe(false);
    expect(Permissions.canManageOwned(user({ isSystemAdmin: true }), 2)).toBe(
      true,
    );
  });

  it('ver congregação: a própria ou Admin', () => {
    expect(
      Permissions.canViewCongregation(user({ congregationId: 5 }), 5),
    ).toBe(true);
    expect(
      Permissions.canViewCongregation(user({ congregationId: 5 }), 6),
    ).toBe(false);
  });

  it('vídeos: Admin, ou Ministério/Auxiliar da própria congregação', () => {
    expect(Permissions.canManageVideos(user({ isSystemAdmin: true }), 9)).toBe(
      true,
    );
    expect(Permissions.canManageVideos(user({ role: 'MINISTRY' }), 5)).toBe(
      true,
    );
    expect(Permissions.canManageVideos(user({ role: 'ASSISTANT' }), 5)).toBe(
      true,
    );
    expect(Permissions.canManageVideos(user({ role: 'ASSISTANT' }), 6)).toBe(
      false,
    );
    expect(Permissions.canManageVideos(user({ role: 'GUARDIAN' }), 5)).toBe(
      false,
    );
  });

  it('designs de ficha: Admin (inclusive de todas) ou Auxiliar da própria', () => {
    const admin = user({ isSystemAdmin: true });
    const aux = user({ role: 'ASSISTANT' });
    expect(Permissions.canManageSheetDesigns(admin, null)).toBe(true);
    expect(Permissions.canManageSheetDesigns(admin, 9)).toBe(true);
    expect(Permissions.canManageSheetDesigns(aux, 5)).toBe(true);
    expect(Permissions.canManageSheetDesigns(aux, 6)).toBe(false);
    expect(Permissions.canManageSheetDesigns(aux, null)).toBe(false);
    expect(
      Permissions.canManageSheetDesigns(user({ role: 'MINISTRY' }), 5),
    ).toBe(false);
  });
});
