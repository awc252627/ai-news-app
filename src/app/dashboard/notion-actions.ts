"use server";

import { revalidatePath } from "next/cache";
import { denyReason } from "@/lib/auth";
import { NotionError } from "@/lib/notion/client";
import { saveArticleToNotion } from "@/lib/notion/save";

export type SaveResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

export async function saveToNotionAction(id: number): Promise<SaveResult> {
  const denied = await denyReason();
  if (denied) return { ok: false, error: denied };
  if (!Number.isSafeInteger(id) || id <= 0) {
    return { ok: false, error: "잘못된 요청이에요." };
  }

  try {
    const url = await saveArticleToNotion(id);
    revalidatePath("/dashboard");
    return { ok: true, url };
  } catch (error) {
    console.error("노션 저장 실패", error);
    return {
      ok: false,
      error:
        error instanceof NotionError ? error.message : "노션에 저장하지 못했어요.",
    };
  }
}
