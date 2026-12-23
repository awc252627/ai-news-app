import { describe, expect, it } from "vitest";
import { categoryFilterHref, parseCategoryFilter } from "./category-filter";
import { formatRelativeTime, sourceLabel } from "./format";

describe("parseCategoryFilter", () => {
  it("값이 없으면 전체", () => {
    expect(parseCategoryFilter(undefined)).toBe("all");
    expect(parseCategoryFilter("")).toBe("all");
  });

  it("uncategorized는 미분류", () => {
    expect(parseCategoryFilter("uncategorized")).toBe("uncategorized");
  });

  it("양의 정수는 카테고리 ID", () => {
    expect(parseCategoryFilter("3")).toBe(3);
  });

  it("배열이면 첫 값을 쓴다", () => {
    expect(parseCategoryFilter(["2", "5"])).toBe(2);
  });

  it("잘못된 값은 전체", () => {
    for (const bad of ["0", "-1", "1.5", "abc", "1; DROP", "99999999999"]) {
      expect(parseCategoryFilter(bad)).toBe("all");
    }
  });
});

describe("categoryFilterHref", () => {
  it("필터를 URL로 바꾼다", () => {
    expect(categoryFilterHref("all")).toBe("/dashboard");
    expect(categoryFilterHref("uncategorized")).toBe(
      "/dashboard?category=uncategorized",
    );
    expect(categoryFilterHref(4)).toBe("/dashboard?category=4");
  });

  it("검색어를 함께 담는다", () => {
    expect(categoryFilterHref("all", "a&b c")).toBe("/dashboard?q=a%26b+c");
    expect(categoryFilterHref(4, "gpt")).toBe("/dashboard?category=4&q=gpt");
  });
});

describe("formatRelativeTime", () => {
  const now = new Date("2026-12-22T12:00:00Z");
  const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000);

  it("상대 시간으로 표시한다", () => {
    expect(formatRelativeTime(ago(30), now)).toBe("방금 전");
    expect(formatRelativeTime(ago(5 * 60), now)).toBe("5분 전");
    expect(formatRelativeTime(ago(2 * 3600), now)).toBe("2시간 전");
    expect(formatRelativeTime(ago(3 * 86400), now)).toBe("3일 전");
  });

  it("미래 시각은 방금 전", () => {
    expect(formatRelativeTime(new Date(now.getTime() + 60_000), now)).toBe(
      "방금 전",
    );
  });

  it("일주일이 넘으면 날짜로 표시한다", () => {
    expect(formatRelativeTime(ago(10 * 86400), now)).toBe("2026년 12월 12일");
  });
});

describe("sourceLabel", () => {
  it("알려진 출처는 표시 이름, 모르는 출처는 그대로", () => {
    expect(sourceLabel("techcrunch")).toBe("TechCrunch");
    expect(sourceLabel("theverge")).toBe("The Verge");
    expect(sourceLabel("other")).toBe("other");
  });
});
