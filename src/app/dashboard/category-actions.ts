"use server";

import { desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { denyReason } from "@/lib/auth";
import {
  createCategory,
  deleteCategory,
  type StoreResult,
  updateCategory,
} from "@/lib/categories/store";
import { type CategoryInput, parseCategoryInput } from "@/lib/categories/validate";
import { BATCH_SIZE, isBatchOfIds } from "@/lib/claude/constants";
import { reclassifyBatch } from "@/lib/claude/process-batch";
import type { ProcessResult } from "./actions";

const badRequest = { ok: false as const, error: "잘못된 요청이에요." };
const isId = (id: number) => Number.isSafeInteger(id) && id > 0;

// 권한 확인 → 저장 → 화면 갱신. 카테고리 변경은 기존 기사의 분류를 다시 하지 않는다.
async function change(work: () => Promise<StoreResult>): Promise<StoreResult> {
  const denied = await denyReason();
  if (denied) return { ok: false, error: denied };

  try {
    const result = await work();
    revalidatePath("/dashboard");
    return result;
  } catch (error) {
    console.error("카테고리 변경 실패", error);
    return { ok: false, error: "카테고리를 저장하지 못했어요." };
  }
}

export async function createCategoryAction(input: CategoryInput) {
  return change(async () => {
    const parsed = parseCategoryInput(input);
    return parsed.ok ? createCategory(parsed.value) : parsed;
  });
}

export async function updateCategoryAction(id: number, input: CategoryInput) {
  return change(async () => {
    if (!isId(id)) return badRequest;
    const parsed = parseCategoryInput(input);
    return parsed.ok ? updateCategory(id, parsed.value) : parsed;
  });
}

export async function deleteCategoryAction(id: number) {
  return change(async () => (isId(id) ? deleteCategory(id) : badRequest));
}

// 전체 재분류 대상. 번역·요약이 끝난 기사만이다(나머지는 다음 수집 때 분류된다).
export async function listReclassifyIdsAction(): Promise<
  { ok: true; ids: number[] } | { ok: false; error: string }
> {
  const denied = await denyReason();
  if (denied) return { ok: false, error: denied };

  try {
    const rows = await db
      .select({ id: articles.id })
      .from(articles)
      .where(eq(articles.status, "done"))
      .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.id));
    return { ok: true, ids: rows.map((row) => row.id) };
  } catch (error) {
    console.error("재분류 대상 조회 실패", error);
    return { ok: false, error: "기사를 읽지 못했어요." };
  }
}

export async function reclassifyArticlesAction(
  ids: number[],
): Promise<ProcessResult> {
  const denied = await denyReason();
  if (denied) return { ok: false, error: denied };
  if (!isBatchOfIds(ids, BATCH_SIZE)) return badRequest;

  try {
    const outcome = await reclassifyBatch(ids);
    revalidatePath("/dashboard");
    return { ok: true, outcome };
  } catch (error) {
    console.error("재분류 실패", error);
    return { ok: false, error: "분류 결과를 저장하지 못했어요." };
  }
}
