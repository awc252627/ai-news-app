// 키워드 검색. 검색어는 URL의 ?q= 값으로 표현한다.
export const SEARCH_MAX = 100;

// URL 값은 사용자가 바꿀 수 있으므로 공백을 정리하고 길이를 제한한다. 빈 문자열은 검색 안 함.
export function parseSearchQuery(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? "").replace(/\s+/g, " ").trim().slice(0, SEARCH_MAX).trim();
}

// 단어별 ILIKE 패턴. %, _, \ 는 글자 그대로 찾도록 이스케이프한다.
export function searchPatterns(query: string): string[] {
  return query
    .split(" ")
    .filter(Boolean)
    .map((term) => `%${term.replace(/[\\%_]/g, "\\$&")}%`);
}
