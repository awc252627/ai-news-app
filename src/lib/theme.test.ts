import { describe, expect, it } from "vitest";
import { nextTheme, parseTheme, THEME_INIT_SCRIPT } from "./theme";

describe("parseTheme", () => {
  it("light와 dark만 받아들인다", () => {
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("system")).toBeNull();
    expect(parseTheme(null)).toBeNull();
    expect(parseTheme(undefined)).toBeNull();
  });
});

describe("nextTheme", () => {
  it("누를 때마다 다크와 라이트를 오간다", () => {
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });
});

describe("THEME_INIT_SCRIPT", () => {
  it("문법 오류 없이 파싱된다", () => {
    expect(() => new Function(THEME_INIT_SCRIPT)).not.toThrow();
  });
});
