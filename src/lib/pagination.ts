import { categoryFilterHref, type CategoryFilter } from "./category-filter";

// 한 페이지에 보여 줄 뉴스 카드 수 (3열 그리드 3줄)
export const PAGE_SIZE = 9;

// URL의 ?page= 값. 사용자가 바꿀 수 있으므로 형식이 맞지 않으면 1페이지로 취급한다.
export function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw && /^[1-9]\d{0,5}$/.test(raw)) return Number(raw);
  return 1;
}

export function totalPagesOf(total: number): number {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}

// 1페이지는 page 값을 붙이지 않는다.
export function dashboardHref(
  filter: CategoryFilter,
  page: number,
  query = "",
): string {
  const base = categoryFilterHref(filter, query);
  if (page <= 1) return base;
  return `${base}${base.includes("?") ? "&" : "?"}page=${page}`;
}

// 처음·끝·현재 주변만 보여 주고 나머지는 "ellipsis"로 줄인다. 예: 1 … 4 5 6 … 12
export function pageItems(
  current: number,
  totalPages: number,
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([1, totalPages, current - 1, current, current + 1]);
  const sorted = [...pages]
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);

  const items: Array<number | "ellipsis"> = [];
  sorted.forEach((page, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && page - prev === 2) items.push(prev + 1);
    else if (prev !== undefined && page - prev > 2) items.push("ellipsis");
    items.push(page);
  });
  return items;
}
