"use server";

import { revalidatePath } from "next/cache";
import { denyReason } from "@/lib/auth";
import { BATCH_SIZE, isBatchOfIds } from "@/lib/claude/constants";
import { processBatch } from "@/lib/claude/process-batch";
import type { BatchOutcome } from "@/lib/claude/run-batch";
import { type CollectSummary, collectNews } from "@/lib/rss/collect";

export type CollectResult =
  | { ok: true; summary: CollectSummary }
  | { ok: false; error: string };

export async function collectNewsAction(): Promise<CollectResult> {
  const denied = await denyReason();
  if (denied) return { ok: false, error: denied };

  try {
    const summary = await collectNews(new Date());
    if (summary.totalInserted > 0) revalidatePath("/dashboard");
    return { ok: true, summary };
  } catch (error) {
    console.error("뉴스 수집 실패", error);
    return { ok: false, error: "뉴스를 저장하지 못했어요." };
  }
}

export type ProcessResult =
  | { ok: true; outcome: BatchOutcome }
  | { ok: false; error: string };

export async function processArticlesAction(
  ids: number[],
): Promise<ProcessResult> {
  const denied = await denyReason();
  if (denied) return { ok: false, error: denied };

  if (!isBatchOfIds(ids, BATCH_SIZE)) return { ok: false, error: "잘못된 요청이에요." };

  try {
    const outcome = await processBatch(ids);
    revalidatePath("/dashboard");
    return { ok: true, outcome };
  } catch (error) {
    console.error("번역·요약 실패", error);
    return { ok: false, error: "번역·요약 결과를 저장하지 못했어요." };
  }
}
