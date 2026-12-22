import { and, count, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import type { CategoryInput } from "./validate";

export type StoreResult = { ok: true } | { ok: false; error: string };

const duplicated: StoreResult = { ok: false, error: "같은 이름의 카테고리가 있어요." };
const missing: StoreResult = { ok: false, error: "이미 삭제된 카테고리예요." };

export async function createCategory(input: CategoryInput): Promise<StoreResult> {
  const inserted = await db
    .insert(categories)
    .values(input)
    .onConflictDoNothing({ target: categories.name })
    .returning({ id: categories.id });
  return inserted.length > 0 ? { ok: true } : duplicated;
}

export async function updateCategory(
  id: number,
  input: CategoryInput,
): Promise<StoreResult> {
  const same = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.name, input.name), ne(categories.id, id)));
  if (same.length > 0) return duplicated;

  const updated = await db
    .update(categories)
    .set(input)
    .where(eq(categories.id, id))
    .returning({ id: categories.id });
  return updated.length > 0 ? { ok: true } : missing;
}

// 기사의 categoryId는 외래 키의 ON DELETE SET NULL로 비워진다(미분류).
export async function deleteCategory(id: number): Promise<StoreResult> {
  // 카테고리가 하나도 없으면 새 기사를 분류할 수 없어 마지막 하나는 남긴다.
  const [{ total }] = await db.select({ total: count() }).from(categories);
  if (total <= 1) {
    return { ok: false, error: "마지막 카테고리는 삭제할 수 없어요." };
  }

  const deleted = await db
    .delete(categories)
    .where(eq(categories.id, id))
    .returning({ id: categories.id });
  return deleted.length > 0 ? { ok: true } : missing;
}
