import { describe, expect, it } from "vitest";
import { parseSearchQuery, SEARCH_MAX, searchPatterns } from "./search";

describe("parseSearchQuery", () => {
  it("값이 없거나 공백뿐이면 빈 문자열", () => {
    expect(parseSearchQuery(undefined)).toBe("");
    expect(parseSearchQuery("   ")).toBe("");
  });

  it("공백을 정리하고, 배열이면 첫 값을 쓴다", () => {
    expect(parseSearchQuery("  OpenAI   모델 ")).toBe("OpenAI 모델");
    expect(parseSearchQuery(["구글", "애플"])).toBe("구글");
  });

  it("너무 긴 검색어는 자른다", () => {
    expect(parseSearchQuery("a".repeat(500))).toHaveLength(SEARCH_MAX);
  });
});

describe("searchPatterns", () => {
  it("단어마다 패턴을 만든다", () => {
    expect(searchPatterns("OpenAI 모델")).toEqual(["%OpenAI%", "%모델%"]);
    expect(searchPatterns("")).toEqual([]);
  });

  it("와일드카드 문자는 이스케이프한다", () => {
    expect(searchPatterns("100% a_b \\")).toEqual([
      "%100\\%%",
      "%a\\_b%",
      "%\\\\%",
    ]);
  });
});
