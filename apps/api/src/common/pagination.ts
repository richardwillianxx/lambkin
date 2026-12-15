export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export function clampLimit(limit?: number) {
  if (!limit || limit < 1) return DEFAULT_PAGE_SIZE;
  return Math.min(limit, MAX_PAGE_SIZE);
}

/** Resposta paginada por número de página (listas da administração). */
export type PagedResult<T> = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: T[];
};

export function paged<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): PagedResult<T> {
  return { page, limit, total, totalPages: Math.ceil(total / limit), items };
}
