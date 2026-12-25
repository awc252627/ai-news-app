"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { denyReason } from "@/lib/auth";

export type DeleteResult = { ok: true } | { ok: false; error: string };

// DB의 행만 지운다. 노션에 저장한 페이지는 그대로 남는다.
export async function deleteArticleAction(id: number): Promise<DeleteResult> {
  const denied = await denyReason();
  if (denied) return { ok: false, error: denied };
  if (!Number.isSafeInteger(id) || id <= 0) {
    return { ok: false, error: "잘못된 요청이에요." };
  }

  try {
    await db.delete(articles).where(eq(articles.id, id));
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("뉴스 삭제 실패", error);
    return { ok: false, error: "뉴스를 삭제하지 못했어요." };
  }
}
