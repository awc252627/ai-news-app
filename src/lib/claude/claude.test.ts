import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { classifyArticle, processArticle } from "./process-article";
import { buildSystemPrompt } from "./prompt";
import { runBatch } from "./run-batch";

const categories = [{ id: 1, name: "모델·연구", description: "모델 출시" }];
const article = { source: "techcrunch", titleOriginal: "Title", excerpt: null };
const good = { titleKo: "제목", summaryLines: ["첫 줄.", "둘째 줄."], categoryId: 1 };

function fakeClient(response: { stop_reason: string; parsed_output: unknown }) {
  const parse = vi.fn().mockResolvedValue(response);
  return { client: { messages: { parse } } as unknown as Anthropic, parse };
}

const run = (output: unknown, stopReason = "end_turn") =>
  processArticle(
    fakeClient({ stop_reason: stopReason, parsed_output: output }).client,
    article,
    categories,
  );

describe("processArticle", () => {
  it("요약 줄을 합쳐 돌려준다", async () => {
    await expect(run(good)).resolves.toEqual({
      titleKo: "제목",
      summaryKo: "첫 줄.\n둘째 줄.",
      categoryId: 1,
    });
  });

  it("미분류(null)를 허용한다", async () => {
    await expect(run({ ...good, categoryId: null })).resolves.toMatchObject({
      categoryId: null,
    });
  });

  it("PRD의 모델과 effort로 한 번 호출한다", async () => {
    const { client, parse } = fakeClient({ stop_reason: "end_turn", parsed_output: good });
    await processArticle(client, article, categories);
    expect(parse).toHaveBeenCalledTimes(1);
    expect(parse.mock.calls[0][0]).toMatchObject({
      model: "claude-haiku-5-5",
      output_config: { effort: "low" },
    });
  });

  it.each(["refusal", "max_tokens"])("stop_reason %s는 실패다", async (reason) => {
    await expect(run(good, reason)).rejects.toThrow(reason);
  });

  it("목록에 없는 카테고리 ID는 실패다", async () => {
    await expect(run({ ...good, categoryId: 99 })).rejects.toThrow("99");
  });

  it.each([[[]], [["a", "b", "c", "d"]]])("요약 줄 수 %j는 실패다", async (lines) => {
    await expect(run({ ...good, summaryLines: lines })).rejects.toThrow("줄");
  });
});

describe("classifyArticle", () => {
  it("분류만 돌려주고 목록에 없는 ID는 거부한다", async () => {
    const classify = (categoryId: number) =>
      classifyArticle(
        fakeClient({ stop_reason: "end_turn", parsed_output: { categoryId } }).client,
        article,
        categories,
      );
    await expect(classify(1)).resolves.toBe(1);
    await expect(classify(99)).rejects.toThrow("99");
  });
});

describe("buildSystemPrompt", () => {
  it("카테고리 설명을 넣는다", () => {
    expect(buildSystemPrompt(categories)).toContain("모델 출시");
  });
});

describe("runBatch", () => {
  const result = { titleKo: "제목", summaryKo: "요약", categoryId: null };

  it("한 건이 실패해도 나머지를 저장한다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const saveDone = vi.fn();
    const saveFailed = vi.fn();
    const outcome = await runBatch([{ id: 1 }, { id: 2 }], {
      process: async ({ id }) => {
        if (id === 1) throw new Error("실패");
        return result;
      },
      saveDone,
      saveFailed,
    });
    expect(outcome).toEqual({ done: 1, failed: 1 });
    expect(saveDone).toHaveBeenCalledWith(2, result);
    expect(saveFailed).toHaveBeenCalledWith(1);
    vi.restoreAllMocks();
  });

  it("인증 오류는 기사를 실패로 만들지 않고 중단을 알린다", async () => {
    const saveFailed = vi.fn();
    const outcome = await runBatch([{ id: 1 }], {
      process: async () => {
        throw new Anthropic.AuthenticationError(401, undefined, "bad key", new Headers());
      },
      saveDone: vi.fn(),
      saveFailed,
    });
    expect(outcome.fatalError).toBeDefined();
    expect(saveFailed).not.toHaveBeenCalled();
  });
});
