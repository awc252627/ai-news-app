import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import type { CategoryFilter } from "./category-filter";
import { PAGE_SIZE, totalPagesOf } from "./pagination";
import { searchPatterns } from "./search";

// 실패한 기사는 숨긴다(다음 수집 때 다시 처리된다). 번역·요약 전의 대기(pending) 기사는
// 원문 제목으로 보여 준다(카드가 titleKo가 없으면 titleOriginal을 쓴다).
const isVisible = inArray(articles.status, ["done", "pending"]);

function matchesSearch(query: string) {
  // 단어가 여러 개면 모두 들어 있어야 한다. 각 단어는 한국어 제목·원문 제목·요약 중 한 곳에 있으면 된다.
  return and(
    isVisible,
    ...searchPatterns(query).map((pattern) =>
      or(
        ilike(articles.titleKo, pattern),
        ilike(articles.titleOriginal, pattern),
        ilike(articles.summaryKo, pattern),
      ),
    ),
  );
}

export async function getDashboardData(
  filter: CategoryFilter,
  requestedPage: number,
  query = "",
) {
  const matchesQuery = matchesSearch(query);

  // 칩에 보여 줄 건수. 선택한 필터의 총 건수도 여기서 얻는다.
  const [categoryRows, countRows, [{ totalCount }]] = await Promise.all([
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
      .where(matchesQuery)
      .groupBy(articles.categoryId),
    // 상단 배지용. 검색·필터와 상관없이 화면에 보일 수 있는 전체 건수다.
    db.select({ totalCount: count() }).from(articles).where(isVisible),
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

  return {
    categories: categoryRows.map((category) => ({
      ...category,
      total: countByCategory.get(category.id) ?? 0,
    })),
    uncategorizedTotal,
    allTotal,
    totalCount,
    page,
    totalPages,
  };
}

// 카드 목록만 따로 읽는다. 목록이 늦어도 카테고리 줄과 검색창은 먼저 보이게 한다.
export async function getArticles(
  filter: CategoryFilter,
  page: number,
  query = "",
) {
  const filterCondition =
    filter === "all"
      ? undefined
      : filter === "uncategorized"
        ? isNull(articles.categoryId)
        : eq(articles.categoryId, filter);

  return (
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
        status: articles.status,
        categoryName: categories.name,
      })
      .from(articles)
      .leftJoin(categories, eq(articles.categoryId, categories.id))
      .where(and(matchesSearch(query), filterCondition))
      // 최신순. 게시일을 모르는 기사는 맨 뒤로 보낸다. id로 순서를 고정해 페이지가 겹치지 않게 한다.
      .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE)
  );
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
export type DashboardArticle = Awaited<ReturnType<typeof getArticles>>[number];
