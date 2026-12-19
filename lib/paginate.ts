// Pure pagination for section lists. No imports, so it is easy to test.

export const PAGE_SIZE = 30;

export type Pagination<T> = {
  pageCount: number; // always at least 1, even for an empty list
  page: number; // the requested page
  inRange: boolean; // true when 1 <= page <= pageCount and page is an integer
  items: T[]; // the slice for this page; empty when out of range
};

export function pageCountFor(total: number, size: number = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / size));
}

export function paginate<T>(
  all: readonly T[],
  page: number,
  size: number = PAGE_SIZE,
): Pagination<T> {
  const pageCount = pageCountFor(all.length, size);
  const inRange = Number.isInteger(page) && page >= 1 && page <= pageCount;
  const items = inRange ? all.slice((page - 1) * size, page * size) : [];
  return { pageCount, page, inRange, items };
}
