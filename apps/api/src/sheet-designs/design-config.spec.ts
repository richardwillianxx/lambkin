import {
  DEFAULT_BACKGROUND,
  DEFAULT_CONFIGURABLE,
  DesignConfigError,
  mergeDesignConfig,
  normalizeDesignConfig,
  readStoredConfig,
  type BackgroundConfig,
  type ConfigurableConfig,
} from './design-config';

describe('normalizeDesignConfig', () => {
  it('completa o configurável com os padrões', () => {
    expect(normalizeDesignConfig('CONFIGURABLE', undefined)).toEqual(
      DEFAULT_CONFIGURABLE,
    );
    expect(normalizeDesignConfig('CONFIGURABLE', {})).toEqual(
      DEFAULT_CONFIGURABLE,
    );
  });

  it('aceita valores válidos, limpa texto e ignora chaves desconhecidas', () => {
    const config = normalizeDesignConfig('CONFIGURABLE', {
      headerText: '  Ficha da Mocidade  ',
      accentColor: '#1D4ED8',
      border: 'rounded',
      decoration: 'flower',
      hack: '<script>',
    }) as ConfigurableConfig;
    expect(config.headerText).toBe('Ficha da Mocidade');
    expect(config.accentColor).toBe('#1d4ed8');
    expect(config.border).toBe('rounded');
    expect(config.decoration).toBe('flower');
    expect(config).not.toHaveProperty('hack');
  });

  it('recusa valores inválidos listando os problemas', () => {
    try {
      normalizeDesignConfig('CONFIGURABLE', {
        textColor: 'red',
        border: 'zigzag',
        headerText: 'x'.repeat(81),
        fontFamily: 42,
      });
      fail('deveria lançar');
    } catch (error) {
      expect(error).toBeInstanceOf(DesignConfigError);
      expect((error as DesignConfigError).problems).toHaveLength(4);
    }
  });

  it('recusa config que não é objeto', () => {
    expect(() => normalizeDesignConfig('CONFIGURABLE', [])).toThrow(
      DesignConfigError,
    );
    expect(() => normalizeDesignConfig('BACKGROUND', 'x')).toThrow(
      DesignConfigError,
    );
  });

  it('completa o de fundo campo a campo', () => {
    const config = normalizeDesignConfig('BACKGROUND', {
      fields: { name: { x: 30, fontSize: 16 } },
    }) as BackgroundConfig;
    expect(config.fields.name).toEqual({
      ...DEFAULT_BACKGROUND.fields.name,
      x: 30,
      fontSize: 16,
    });
    expect(config.fields.book).toEqual(DEFAULT_BACKGROUND.fields.book);
  });

  it('recusa posição fora da ficha e tamanho de letra absurdo', () => {
    expect(() =>
      normalizeDesignConfig('BACKGROUND', {
        fields: { name: { x: 120 } },
      }),
    ).toThrow('fields.name.x deve ficar entre 0 e 100.');
    expect(() =>
      normalizeDesignConfig('BACKGROUND', {
        fields: { day: { fontSize: 200 } },
      }),
    ).toThrow('fields.day.fontSize');
    expect(() =>
      normalizeDesignConfig('BACKGROUND', {
        fields: { day: { visible: 'sim' } },
      }),
    ).toThrow('fields.day.visible');
  });

  it('arredonda posições para uma casa decimal', () => {
    const config = normalizeDesignConfig('BACKGROUND', {
      fields: { name: { x: 12.3456 } },
    }) as BackgroundConfig;
    expect(config.fields.name.x).toBe(12.3);
  });
});

describe('mergeDesignConfig', () => {
  it('mantém o que não mudou no configurável', () => {
    const current = normalizeDesignConfig('CONFIGURABLE', {
      border: 'double',
    });
    const merged = mergeDesignConfig('CONFIGURABLE', current, {
      textColor: '#000000',
    }) as ConfigurableConfig;
    expect(merged.border).toBe('double');
    expect(merged.textColor).toBe('#000000');
  });

  it('junta campos do fundo um a um', () => {
    const current = normalizeDesignConfig('BACKGROUND', {
      fields: { name: { x: 30, y: 20 } },
    });
    const merged = mergeDesignConfig('BACKGROUND', current, {
      fields: { name: { y: 25 } },
    }) as BackgroundConfig;
    expect(merged.fields.name.x).toBe(30);
    expect(merged.fields.name.y).toBe(25);
  });

  it('recusa fields malformado no patch', () => {
    expect(() =>
      mergeDesignConfig('BACKGROUND', DEFAULT_BACKGROUND, { fields: 'x' }),
    ).toThrow(DesignConfigError);
  });
});

describe('readStoredConfig', () => {
  it('completa design salvo antes da opção de foto', () => {
    const config = readStoredConfig('CONFIGURABLE', {
      headerText: 'Antigo',
      border: 'solid',
    }) as ConfigurableConfig;
    expect(config.headerText).toBe('Antigo');
    expect(config.photoPosition).toBe('none');
  });

  it('valor salvo inválido volta ao padrão sem lançar', () => {
    const config = readStoredConfig('CONFIGURABLE', {
      border: 'zigzag',
    }) as ConfigurableConfig;
    expect(config.border).toBe('none');
  });
});
