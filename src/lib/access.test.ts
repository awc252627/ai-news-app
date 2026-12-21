import { describe, expect, it } from "vitest";
import { checkAccess } from "./access";

describe("checkAccess", () => {
  it("로그인하지 않으면 signed-out", () => {
    expect(checkAccess(null, "user_me")).toBe("signed-out");
  });

  it("허용된 계정은 allowed", () => {
    expect(checkAccess("user_me", "user_me")).toBe("allowed");
  });

  it("다른 계정은 forbidden", () => {
    expect(checkAccess("user_other", "user_me")).toBe("forbidden");
  });

  it("허용 ID가 비어 있으면 로그인해도 forbidden", () => {
    expect(checkAccess("user_me", "")).toBe("forbidden");
    expect(checkAccess("user_me", undefined)).toBe("forbidden");
  });
});
