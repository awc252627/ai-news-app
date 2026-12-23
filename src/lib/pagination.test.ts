import { describe, expect, it } from "vitest";
import {
  dashboardHref,
  PAGE_SIZE,
  pageItems,
  parsePage,
  totalPagesOf,
} from "./pagination";

describe("parsePage", () => {
  it("값이 없으면 1", () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage("")).toBe(1);
  });

  it("양의 정수는 그대로, 배열이면 첫 값", () => {
    expect(parsePage("3")).toBe(3);
    expect(parsePage(["2", "5"])).toBe(2);
  });

  it("잘못된 값은 1", () => {
    for (const bad of ["0", "-1", "1.5", "abc", "1; DROP", "9999999999"]) {
      expect(parsePage(bad)).toBe(1);
    }
  });
});

describe("totalPagesOf", () => {
  it("한 페이지에 9건씩", () => {
    expect(PAGE_SIZE).toBe(9);
    expect(totalPagesOf(0)).toBe(1);
    expect(totalPagesOf(9)).toBe(1);
    expect(totalPagesOf(10)).toBe(2);
    expect(totalPagesOf(27)).toBe(3);
    expect(totalPagesOf(28)).toBe(4);
  });
});

describe("dashboardHref", () => {
  it("1페이지는 page를 붙이지 않는다", () => {
    expect(dashboardHref("all", 1)).toBe("/dashboard");
    expect(dashboardHref(3, 1)).toBe("/dashboard?category=3");
  });

  it("검색어를 유지한다", () => {
    expect(dashboardHref("all", 2, "gpt")).toBe("/dashboard?q=gpt&page=2");
  });

  it("필터가 있으면 &로 잇는다", () => {
    expect(dashboardHref("all", 2)).toBe("/dashboard?page=2");
    expect(dashboardHref(3, 2)).toBe("/dashboard?category=3&page=2");
    expect(dashboardHref("uncategorized", 4)).toBe(
      "/dashboard?category=uncategorized&page=4",
    );
  });
});

describe("pageItems", () => {
  it("7페이지 이하는 전부 보여 준다", () => {
    expect(pageItems(1, 1)).toEqual([1]);
    expect(pageItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("많으면 처음·끝·현재 주변만 보여 준다", () => {
    expect(pageItems(1, 12)).toEqual([1, 2, "ellipsis", 12]);
    expect(pageItems(6, 12)).toEqual([1, "ellipsis", 5, 6, 7, "ellipsis", 12]);
    expect(pageItems(12, 12)).toEqual([1, "ellipsis", 11, 12]);
  });

  it("건너뛴 페이지가 하나뿐이면 생략 부호 대신 숫자를 보여 준다", () => {
    expect(pageItems(4, 12)).toEqual([1, 2, 3, 4, 5, "ellipsis", 12]);
  });
});
