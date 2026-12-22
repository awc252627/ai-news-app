"use server";

import { revalidatePath } from "next/cache";
import { getAccess } from "@/lib/auth";
import { type CollectSummary, collectNews } from "@/lib/rss/collect";

export type CollectResult =
  | { ok: true; summary: CollectSummary }
  | { ok: false; error: string };

export async function collectNewsAction(): Promise<CollectResult> {
  // Server Action은 직접 POST로도 호출된다. 데이터를 다루기 전에 반드시 확인한다.
  const { access } = await getAccess();
  if (access !== "allowed") {
    return {
      ok: false,
      error:
        access === "signed-out"
          ? "로그인이 필요해요."
          : "이 계정은 사용할 수 없어요.",
    };
  }

  try {
    const summary = await collectNews(new Date());
    if (summary.totalInserted > 0) revalidatePath("/dashboard");
    return { ok: true, summary };
  } catch (error) {
    console.error("뉴스 수집 실패", error);
    return { ok: false, error: "뉴스를 저장하지 못했어요." };
  }
}
