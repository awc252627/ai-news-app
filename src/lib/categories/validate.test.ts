import { describe, expect, it } from "vitest";
import { parseCategoryInput } from "./validate";

describe("parseCategoryInput", () => {
  it("앞뒤 공백을 지운다", () => {
    expect(parseCategoryInput({ name: " 로봇 ", description: " 로봇 소식 " })).toEqual({
      ok: true,
      value: { name: "로봇", description: "로봇 소식" },
    });
  });

  it.each([
    null,
    { name: 1, description: "설명" },
    { name: " ", description: "설명" },
    { name: "가".repeat(21), description: "설명" },
    { name: "미분류", description: "설명" },
    { name: "로봇", description: "" },
    { name: "로봇", description: "가".repeat(301) },
  ])("%j는 거부한다", (input) => {
    expect(parseCategoryInput(input).ok).toBe(false);
  });
});
