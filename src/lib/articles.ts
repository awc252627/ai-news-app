import { and, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import type { CategoryFilter } from "./category-filter";
import { PAGE_SIZE, totalPagesOf } from "./pagination";

// 실패한 기사는 숨긴다(다음 수집 때 다시 처리된다). 번역·요약 전의 대기(pending) 기사는
// 원문 제목으로 보여 준다(카드가 titleKo가 없으면 titleOriginal을 쓴다).
const isVisible = inArray(articles.status, ["done", "pending"]);

export async function getDashboardData(
  filter: CategoryFilter,
  requestedPage: number,
) {
  const filterCondition =
    filter === "all"
      ? undefined
      : filter === "uncategorized"
        ? isNull(articles.categoryId)
        : eq(articles.categoryId, filter);

  // 칩에 보여 줄 건수. 선택한 필터의 총 건수도 여기서 얻는다.
  const [categoryRows, countRows] = await Promise.all([
    db
      .select({
        id: categories.id,
        name: categories.name,
        description: categories.description,
      })
      .from(categories)
      .orderBy(categories.id),
    db
      .select({ categoryId: articles.categoryId, total: count() })
      .from(articles)
      .where(isVisible)
      .groupBy(articles.categoryId),
  ]);

  const countByCategory = new Map(
    countRows.map((row) => [row.categoryId, row.total]),
  );
  const allTotal = countRows.reduce((sum, row) => sum + row.total, 0);
  const uncategorizedTotal = countByCategory.get(null) ?? 0;

  const filteredTotal =
    filter === "all"
      ? allTotal
      : filter === "uncategorized"
        ? uncategorizedTotal
        : (countByCategory.get(filter) ?? 0);

  // 범위를 넘은 페이지 번호(기사가 줄었거나 URL을 고친 경우)는 마지막 페이지로 맞춘다.
  const totalPages = totalPagesOf(filteredTotal);
  const page = Math.min(requestedPage, totalPages);

  const articleRows = await db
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
      status: articles.status,
      categoryName: categories.name,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(and(isVisible, filterCondition))
    // 최신순. 게시일을 모르는 기사는 맨 뒤로 보낸다. id로 순서를 고정해 페이지가 겹치지 않게 한다.
    .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  return {
    articles: articleRows,
    categories: categoryRows.map((category) => ({
      ...category,
      total: countByCategory.get(category.id) ?? 0,
    })),
    uncategorizedTotal,
    allTotal,
    page,
    totalPages,
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
export type DashboardArticle = DashboardData["articles"][number];
