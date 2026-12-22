import { and, count, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import type { CategoryFilter } from "./category-filter";

// 한 번에 보여 줄 최대 기사 수. 두 피드가 한 번에 20건 안팎이라 충분하다.
const ARTICLE_LIMIT = 100;

// 번역·요약이 끝난 기사만 보여 준다. 대기·실패 기사는 다음 수집 때 다시 처리된다.
const isDone = eq(articles.status, "done");

export async function getDashboardData(filter: CategoryFilter) {
  const filterCondition =
    filter === "all"
      ? undefined
      : filter === "uncategorized"
        ? isNull(articles.categoryId)
        : eq(articles.categoryId, filter);

  const [articleRows, categoryRows, countRows] = await Promise.all([
    db
      .select({
        id: articles.id,
        source: articles.source,
        url: articles.url,
        titleKo: articles.titleKo,
        titleOriginal: articles.titleOriginal,
        summaryKo: articles.summaryKo,
        publishedAt: articles.publishedAt,
        createdAt: articles.createdAt,
        notionPageUrl: articles.notionPageUrl,
        categoryName: categories.name,
      })
      .from(articles)
      .leftJoin(categories, eq(articles.categoryId, categories.id))
      .where(and(isDone, filterCondition))
      // 최신순. 게시일을 모르는 기사는 맨 뒤로 보낸다.
      .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.id))
      .limit(ARTICLE_LIMIT),
    db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .orderBy(categories.id),
    db
      .select({ categoryId: articles.categoryId, total: count() })
      .from(articles)
      .where(isDone)
      .groupBy(articles.categoryId),
  ]);

  const countByCategory = new Map(
    countRows.map((row) => [row.categoryId, row.total]),
  );

  return {
    articles: articleRows,
    categories: categoryRows.map((category) => ({
      ...category,
      total: countByCategory.get(category.id) ?? 0,
    })),
    uncategorizedTotal: countByCategory.get(null) ?? 0,
    allTotal: countRows.reduce((sum, row) => sum + row.total, 0),
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
export type DashboardArticle = DashboardData["articles"][number];
