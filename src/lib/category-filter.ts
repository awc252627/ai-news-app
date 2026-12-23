// 대시보드 카테고리 필터. URL의 ?category= 값으로 표현한다.
//   (없음) → 전체, "uncategorized" → 미분류, 숫자 → 해당 카테고리 ID
export type CategoryFilter = "all" | "uncategorized" | number;

export const UNCATEGORIZED_PARAM = "uncategorized";

// URL 값은 사용자가 바꿀 수 있으므로 형식이 맞지 않으면 전체로 취급한다.
export function parseCategoryFilter(
  value: string | string[] | undefined,
): CategoryFilter {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === UNCATEGORIZED_PARAM) return "uncategorized";
  if (raw && /^[1-9]\d{0,8}$/.test(raw)) return Number(raw);
  return "all";
}

// query는 키워드 검색어(?q=). 카테고리를 바꿔도 검색은 유지한다.
export function categoryFilterHref(filter: CategoryFilter, query = ""): string {
  const params = new URLSearchParams();
  if (filter !== "all") {
    params.set(
      "category",
      filter === "uncategorized" ? UNCATEGORIZED_PARAM : String(filter),
    );
  }
  if (query) params.set("q", query);
  const search = params.toString();
  return search ? `/dashboard?${search}` : "/dashboard";
}
