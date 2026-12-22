import Anthropic from "@anthropic-ai/sdk";
import { and, eq, inArray, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { classifyArticle, processArticle } from "./process-article";
import { type BatchOutcome, runBatch } from "./run-batch";

// 아직 끝나지 않은 기사만 대상으로 한다. 이미 done이면 Claude를 다시 호출하지 않는다.
const isUnfinished = inArray(articles.status, ["pending", "failed"]);

// 키와 카테고리를 확인하고 대상 기사를 읽는다.
async function prepare(ids: number[], condition: SQL) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return { fatalError: "ANTHROPIC_API_KEY가 설정되어 있지 않아요." };
  }

  const [articleRows, categoryRows] = await Promise.all([
    db
      .select({
        id: articles.id,
        source: articles.source,
        titleOriginal: articles.titleOriginal,
        excerpt: articles.excerpt,
      })
      .from(articles)
      .where(and(inArray(articles.id, ids), condition)),
    db
      .select({
        id: categories.id,
        name: categories.name,
        description: categories.description,
      })
      .from(categories)
      .orderBy(categories.id),
  ]);

  // 카테고리 없이 처리하면 모두 미분류로 끝나 버리므로 중단한다.
  if (categoryRows.length === 0) return { fatalError: "등록된 카테고리가 없어요." };

  return { articleRows, categoryRows, client: new Anthropic() };
}

export async function processBatch(ids: number[]): Promise<BatchOutcome> {
  const job = await prepare(ids, isUnfinished);
  if ("fatalError" in job) return { done: 0, failed: 0, fatalError: job.fatalError };

  return runBatch(job.articleRows, {
    process: (article) => processArticle(job.client, article, job.categoryRows),
    saveDone: async (id, result) => {
      await db
        .update(articles)
        .set({ ...result, status: "done" })
        .where(and(eq(articles.id, id), isUnfinished));
    },
    saveFailed: async (id) => {
      await db
        .update(articles)
        .set({ status: "failed" })
        .where(and(eq(articles.id, id), isUnfinished));
    },
  });
}

export async function reclassifyBatch(ids: number[]): Promise<BatchOutcome> {
  const job = await prepare(ids, eq(articles.status, "done"));
  if ("fatalError" in job) return { done: 0, failed: 0, fatalError: job.fatalError };

  return runBatch(job.articleRows, {
    process: (article) => classifyArticle(job.client, article, job.categoryRows),
    saveDone: async (id, categoryId) => {
      await db.update(articles).set({ categoryId }).where(eq(articles.id, id));
    },
    // 실패하면 기존 분류를 그대로 둔다. 번역·요약은 유효하므로 상태도 바꾸지 않는다.
    saveFailed: async () => {},
  });
}
