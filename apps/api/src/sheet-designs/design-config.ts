/**
 * Configuração dos designs de ficha, validada aqui (função pura).
 * O que vier faltando recebe o padrão; chaves desconhecidas são ignoradas;
 * valor inválido gera DesignConfigError com a lista de problemas.
 * O web (apps/web/src/features/sheet-designs) usa os mesmos nomes e padrões.
 */

export type DesignKind = 'CONFIGURABLE' | 'BACKGROUND';

export const FONT_FAMILIES = ['sans', 'serif', 'rounded', 'handwriting'];
export const BORDERS = ['none', 'solid', 'double', 'dashed', 'rounded'];
export const DECORATIONS = [
  'none',
  'rotate',
  'lamb',
  'butterfly',
  'bee',
  'flower',
];
export const ALIGNS = ['left', 'center'];
/** Onde vai a foto do design (a imagem enviada) na ficha personalizável. */
export const PHOTO_POSITIONS = [
  'none',
  'left',
  'right',
  'header-left',
  'header-right',
  'header-both',
  'watermark',
];
export const PHOTO_SHAPES = ['square', 'rounded', 'circle'];

export const SHEET_FIELDS = [
  'name',
  'book',
  'chapter',
  'verseStart',
  'verseEnd',
  'after',
  'day',
  'month',
  'year',
  'assistant',
] as const;
export type SheetField = (typeof SHEET_FIELDS)[number];

export type ConfigurableConfig = {
  headerText: string;
  headerAlign: string;
  fontFamily: string;
  textColor: string;
  accentColor: string;
  lineColor: string;
  backgroundColor: string;
  border: string;
  borderColor: string;
  decoration: string;
  decorationPosition: string;
  photoPosition: string;
  photoShape: string;
};

export type FieldPlacement = {
  /** Canto esquerdo, em % da largura da ficha. */
  x: number;
  /** Linha de base do texto, em % da altura da ficha. */
  y: number;
  /** Largura máxima, em % da largura da ficha. */
  width: number;
  /** Tamanho da letra, em pontos. */
  fontSize: number;
  align: string;
  visible: boolean;
};

export type BackgroundConfig = {
  fontFamily: string;
  textColor: string;
  fields: Record<SheetField, FieldPlacement>;
};

export const DEFAULT_CONFIGURABLE: ConfigurableConfig = {
  headerText: 'Congregação Cristã no Brasil',
  headerAlign: 'center',
  fontFamily: 'sans',
  textColor: '#000000',
  accentColor: '#000000',
  lineColor: '#000000',
  backgroundColor: '#ffffff',
  border: 'none',
  borderColor: '#737373',
  decoration: 'none',
  decorationPosition: 'right',
  photoPosition: 'none',
  photoShape: 'rounded',
};

const place = (
  x: number,
  y: number,
  width: number,
  align = 'left',
): FieldPlacement => ({ x, y, width, fontSize: 9.5, align, visible: true });

/**
 * Posições iguais às linhas da ficha Clássica (medidas na ficha de
 * 105 × 59,4 mm), para começar a ajustar.
 */
export const DEFAULT_BACKGROUND: BackgroundConfig = {
  fontFamily: 'sans',
  textColor: '#171717',
  fields: {
    name: place(15.2, 30.8, 80),
    book: place(15.2, 43, 80),
    chapter: place(21.6, 55.5, 12.4, 'center'),
    verseStart: place(48.2, 55.5, 11.4, 'center'),
    verseEnd: place(66, 55.5, 11.4, 'center'),
    after: place(14.5, 67.8, 80.7),
    day: place(43, 80.2, 7.6, 'center'),
    month: place(51.5, 80.2, 7.6, 'center'),
    year: place(60.1, 80.2, 11.4, 'center'),
    assistant: place(20.2, 92.6, 75.1),
  },
};

const HEX = /^#[0-9a-fA-F]{6}$/;

export class DesignConfigError extends Error {
  constructor(readonly problems: string[]) {
    super(problems.join(' '));
  }
}

type Reader = {
  problems: string[];
  source: Record<string, unknown>;
  path: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readOption(
  reader: Reader,
  key: string,
  options: string[],
  fallback: string,
) {
  const value = reader.source[key];
  if (value === undefined) return fallback;
  if (typeof value === 'string' && options.includes(value)) return value;
  reader.problems.push(`${reader.path}${key} inválido.`);
  return fallback;
}

function readColor(reader: Reader, key: string, fallback: string) {
  const value = reader.source[key];
  if (value === undefined) return fallback;
  if (typeof value === 'string' && HEX.test(value)) return value.toLowerCase();
  reader.problems.push(`${reader.path}${key} deve ser uma cor como #1a2b3c.`);
  return fallback;
}

function readText(reader: Reader, key: string, max: number, fallback: string) {
  const value = reader.source[key];
  if (value === undefined) return fallback;
  if (typeof value === 'string' && value.trim().length <= max) {
    return value.trim();
  }
  reader.problems.push(`${reader.path}${key} deve ter até ${max} letras.`);
  return fallback;
}

function readNumber(
  reader: Reader,
  key: string,
  min: number,
  max: number,
  fallback: number,
) {
  const value = reader.source[key];
  if (value === undefined) return fallback;
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (value >= min && value <= max) return Math.round(value * 10) / 10;
  }
  reader.problems.push(
    `${reader.path}${key} deve ficar entre ${min} e ${max}.`,
  );
  return fallback;
}

function readBoolean(reader: Reader, key: string, fallback: boolean) {
  const value = reader.source[key];
  if (value === undefined) return fallback;
  if (typeof value === 'boolean') return value;
  reader.problems.push(`${reader.path}${key} deve ser verdadeiro ou falso.`);
  return fallback;
}

function normalizeConfigurable(source: Record<string, unknown>) {
  const reader: Reader = { problems: [], source, path: '' };
  const d = DEFAULT_CONFIGURABLE;
  const config: ConfigurableConfig = {
    headerText: readText(reader, 'headerText', 80, d.headerText),
    headerAlign: readOption(reader, 'headerAlign', ALIGNS, d.headerAlign),
    fontFamily: readOption(reader, 'fontFamily', FONT_FAMILIES, d.fontFamily),
    textColor: readColor(reader, 'textColor', d.textColor),
    accentColor: readColor(reader, 'accentColor', d.accentColor),
    lineColor: readColor(reader, 'lineColor', d.lineColor),
    backgroundColor: readColor(reader, 'backgroundColor', d.backgroundColor),
    border: readOption(reader, 'border', BORDERS, d.border),
    borderColor: readColor(reader, 'borderColor', d.borderColor),
    decoration: readOption(reader, 'decoration', DECORATIONS, d.decoration),
    decorationPosition: readOption(
      reader,
      'decorationPosition',
      ['left', 'right'],
      d.decorationPosition,
    ),
    photoPosition: readOption(
      reader,
      'photoPosition',
      PHOTO_POSITIONS,
      d.photoPosition,
    ),
    photoShape: readOption(reader, 'photoShape', PHOTO_SHAPES, d.photoShape),
  };
  return { config, problems: reader.problems };
}

function normalizeBackground(source: Record<string, unknown>) {
  const reader: Reader = { problems: [], source, path: '' };
  const d = DEFAULT_BACKGROUND;
  const fieldsSource = source.fields;

  if (fieldsSource !== undefined && !isRecord(fieldsSource)) {
    reader.problems.push('fields inválido.');
  }

  const fields = {} as Record<SheetField, FieldPlacement>;
  for (const field of SHEET_FIELDS) {
    const raw = isRecord(fieldsSource) ? fieldsSource[field] : undefined;
    const fallback = d.fields[field];
    if (raw !== undefined && !isRecord(raw)) {
      reader.problems.push(`fields.${field} inválido.`);
    }
    const fieldReader: Reader = {
      problems: reader.problems,
      source: isRecord(raw) ? raw : {},
      path: `fields.${field}.`,
    };
    fields[field] = {
      x: readNumber(fieldReader, 'x', 0, 100, fallback.x),
      y: readNumber(fieldReader, 'y', 0, 100, fallback.y),
      width: readNumber(fieldReader, 'width', 1, 100, fallback.width),
      fontSize: readNumber(fieldReader, 'fontSize', 6, 36, fallback.fontSize),
      align: readOption(fieldReader, 'align', ALIGNS, fallback.align),
      visible: readBoolean(fieldReader, 'visible', fallback.visible),
    };
  }

  const config: BackgroundConfig = {
    fontFamily: readOption(reader, 'fontFamily', FONT_FAMILIES, d.fontFamily),
    textColor: readColor(reader, 'textColor', d.textColor),
    fields,
  };
  return { config, problems: reader.problems };
}

/** Valida e completa a configuração. Lança DesignConfigError se inválida. */
export function normalizeDesignConfig(
  kind: DesignKind,
  input: unknown,
): ConfigurableConfig | BackgroundConfig {
  if (input !== undefined && !isRecord(input)) {
    throw new DesignConfigError(['config deve ser um objeto.']);
  }
  const source = input ?? {};
  const { config, problems } =
    kind === 'CONFIGURABLE'
      ? normalizeConfigurable(source)
      : normalizeBackground(source);

  if (problems.length) {
    throw new DesignConfigError(problems);
  }
  return config;
}

/**
 * Junta a configuração salva com a mudança (campos de fundo um a um),
 * para o PATCH poder mandar só o que mudou.
 */
export function mergeDesignConfig(
  kind: DesignKind,
  current: unknown,
  patch: unknown,
): ConfigurableConfig | BackgroundConfig {
  const base = isRecord(current) ? current : {};
  if (!isRecord(patch)) {
    return normalizeDesignConfig(kind, patch === undefined ? base : patch);
  }
  if (kind === 'CONFIGURABLE') {
    return normalizeDesignConfig(kind, { ...base, ...patch });
  }
  const baseFields = isRecord(base.fields) ? base.fields : {};
  const patchFields = isRecord(patch.fields) ? patch.fields : undefined;
  const fields = patchFields
    ? Object.fromEntries(
        SHEET_FIELDS.map((field) => [
          field,
          {
            ...(isRecord(baseFields[field]) ? baseFields[field] : {}),
            ...(isRecord(patchFields[field]) ? patchFields[field] : {}),
          },
        ]),
      )
    : baseFields;
  if (patch.fields !== undefined && !patchFields) {
    // Deixa a validação recusar "fields" malformado.
    return normalizeDesignConfig(kind, { ...base, ...patch });
  }
  return normalizeDesignConfig(kind, { ...base, ...patch, fields });
}

/**
 * Configuração salva pronta para mostrar: completa com os padrões o que
 * faltar (designs salvos antes de uma opção nova existir). Nunca lança:
 * valor salvo inválido volta ao padrão.
 */
export function readStoredConfig(
  kind: DesignKind,
  stored: unknown,
): ConfigurableConfig | BackgroundConfig {
  try {
    return normalizeDesignConfig(kind, isRecord(stored) ? stored : {});
  } catch {
    return kind === 'CONFIGURABLE' ? DEFAULT_CONFIGURABLE : DEFAULT_BACKGROUND;
  }
}
