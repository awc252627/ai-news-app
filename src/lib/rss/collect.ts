import { desc, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { collectFeeds } from "./collect-feeds";
import type { FeedSource } from "./types";

export type CollectSummary = {
  perSource: Array<{
    source: FeedSource;
    label: string;
    inserted: number; // 새로 저장한 수
    duplicates: number; // 이미 저장되어 있던 수
    skipped: number; // 24시간 밖이거나 날짜가 없어 제외한 수
    error?: string;
  }>;
  totalInserted: number;
  // 번역·요약할 기사. 이전 실행에서 남았거나 실패한 것도 포함한다.
  pendingIds: number[];
};

// 지난 24시간 기사를 읽어 articles에 저장한다. 번역·요약·분류는 lib/claude에서 이어서 한다.
export async function collectNews(now: Date): Promise<CollectSummary> {
  const results = await collectFeeds(now);
  const rows = results.flatMap((result) => result.items);

  // (source, guid) 유니크 제약으로 중복을 걸러내므로 여러 번 실행해도 안전하다.
  // status는 기본값 'pending'.
  const inserted =
    rows.length === 0
      ? []
      : await db
          .insert(articles)
          .values(
            rows.map((item) => ({
              source: item.source,
              guid: item.guid,
              url: item.url,
              titleOriginal: item.titleOriginal,
              excerpt: item.excerpt,
              author: item.author,
              publishedAt: item.publishedAt,
            })),
          )
          .onConflictDoNothing({ target: [articles.source, articles.guid] })
          .returning({ source: articles.source });

  const insertedBySource = new Map<string, number>();
  for (const row of inserted) {
    insertedBySource.set(row.source, (insertedBySource.get(row.source) ?? 0) + 1);
  }

  const unfinished = await db
    .select({ id: articles.id })
    .from(articles)
    .where(inArray(articles.status, ["pending", "failed"]))
    .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.id));

  return {
    perSource: results.map((result) => {
      const count = insertedBySource.get(result.source) ?? 0;
      return {
        source: result.source,
        label: result.label,
        inserted: count,
        duplicates: result.items.length - count,
        skipped: result.skipped,
        ...(result.error ? { error: result.error } : {}),
      };
    }),
    totalInserted: inserted.length,
    pendingIds: unfinished.map((row) => row.id),
  };
}
