import { describe, expect, it } from "vitest";
import { buildProperties, parseDatabaseId } from "./page";

const article = {
  title: "제목",
  summary: "요약",
  categoryName: "모델·연구",
  source: "theverge",
  publishedAt: new Date("2026-12-23T01:00:00Z"),
  url: "https://example.com/a",
};

describe("buildProperties", () => {
  it("기사를 노션 속성으로 바꾼다", () => {
    expect(buildProperties(article)).toEqual({
      제목: { title: [{ text: { content: "제목" } }] },
      요약: { rich_text: [{ text: { content: "요약" } }] },
      카테고리: { select: { name: "모델·연구" } },
      출처: { select: { name: "The Verge" } },
      게시일: { date: { start: "2026-12-23T01:00:00.000Z" } },
      "원문 URL": { url: "https://example.com/a" },
    });
  });

  it("미분류와 게시일 없음은 넣지 않는다", () => {
    const properties = buildProperties({
      ...article,
      categoryName: null,
      publishedAt: null,
    });
    expect(properties).not.toHaveProperty("카테고리");
    expect(properties).not.toHaveProperty("게시일");
  });

  it("선택 옵션의 쉼표를 없앤다", () => {
    const properties = buildProperties({ ...article, categoryName: "A,B" });
    expect(properties).toHaveProperty("카테고리", { select: { name: "A B" } });
  });
});

describe("parseDatabaseId", () => {
  const id = "0123456789abcdef0123456789abcdef";

  it("ID와 링크를 모두 받는다", () => {
    expect(parseDatabaseId(id)).toBe(id);
    expect(parseDatabaseId(`https://www.notion.so/me/AI-${id}?v=abc`)).toBe(id);
    expect(parseDatabaseId("01234567-89ab-cdef-0123-456789abcdef")).toBe(id);
  });

  it("형식이 아니면 null", () => {
    expect(parseDatabaseId("")).toBeNull();
    expect(parseDatabaseId("abc")).toBeNull();
  });
});
