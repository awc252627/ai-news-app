import { UserButton } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArticleCard, ArticleCardSkeleton } from "@/components/article-card";
import { CategoryBar } from "@/components/category-bar";
import {
  CollectButton,
  CollectProvider,
  CollectStatus,
} from "@/components/collect-button";
import { Pagination } from "@/components/pagination";
import { RetryButton } from "@/components/retry-button";
import { ForbiddenNotice } from "@/components/forbidden-notice";
import { SearchForm } from "@/components/search-form";
import { SignInGate } from "@/components/sign-in-gate";
import { ThemeToggle } from "@/components/theme-toggle";
import { getArticles, getDashboardData } from "@/lib/articles";
import { getAccess } from "@/lib/auth";
import {
  categoryFilterHref,
  parseCategoryFilter,
  type CategoryFilter,
} from "@/lib/category-filter";
import { parsePage } from "@/lib/pagination";
import { parseSearchQuery } from "@/lib/search";

const SKELETON_CARD_COUNT = 6;

export const metadata: Metadata = {
  title: "대시보드 · AI 뉴스 수집기",
};

export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  // 화면마다 직접 확인한다. proxy는 API만 막는다.
  const { access, userId } = await getAccess();
  if (access === "signed-out") return <SignInGate />;
  if (access === "forbidden") return <ForbiddenNotice userId={userId} />;

  const params = await searchParams;
  const filter = parseCategoryFilter(params.category);
  const query = parseSearchQuery(params.q);
  const data = await getDashboardData(filter, parsePage(params.page), query);

  return (
    <CollectProvider>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <p className="mb-4">
          <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-muted dark:bg-stone-800">
            총 {data.totalCount.toLocaleString("ko-KR")}개의 뉴스
          </span>
        </p>
        <CategoryBar data={data} selected={filter} query={query} />
        <SearchForm filter={filter} query={query} />
        {/* key: 카테고리·검색·페이지가 바뀌면 이전 카드 대신 스켈레톤을 다시 보여 준다. */}
        <Suspense
          key={JSON.stringify([filter, data.page, query])}
          fallback={<ArticleGridSkeleton />}
        >
          <ArticleList filter={filter} page={data.page} query={query} />
        </Suspense>
        <Pagination
          filter={filter}
          page={data.page}
          totalPages={data.totalPages}
          query={query}
        />
      </main>
      <Footer />
    </CollectProvider>
  );
}

async function ArticleList({
  filter,
  page,
  query,
}: {
  filter: CategoryFilter;
  page: number;
  query: string;
}) {
  let articles;
  try {
    articles = await getArticles(filter, page, query);
  } catch (error) {
    // 목록만 실패하면 카테고리 줄과 검색창은 남긴다.
    console.error("뉴스 목록 조회 실패", error);
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p role="alert" className="text-danger">
          뉴스를 불러오지 못했어요.
        </p>
        <RetryButton />
      </div>
    );
  }
  if (articles.length === 0) {
    return <EmptyState filter={filter} query={query} />;
  }

  const now = new Date();
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => (
        <ArticleCard key={article.id} article={article} now={now} />
      ))}
    </div>
  );
}

function ArticleGridSkeleton() {
  return (
    <div
      role="status"
      aria-label="뉴스를 불러오는 중"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, i) => (
        <ArticleCardSkeleton key={i} />
      ))}
    </div>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <span className="text-lg font-semibold tracking-tight">
          AI 뉴스 수집기
        </span>
        <div className="flex items-center gap-3">
          <CollectButton />
          <UserButton />
          <ThemeToggle />
        </div>
        <CollectStatus />
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-subtle sm:px-6">
        AI 뉴스 수집기 · TechCrunch, The Verge의 RSS를 Claude로 번역·요약해요.
      </div>
    </footer>
  );
}

function EmptyState({
  filter,
  query,
}: {
  filter: CategoryFilter;
  query: string;
}) {
  if (query) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-muted">검색 결과가 없어요.</p>
        <Link
          href={categoryFilterHref(filter)}
          className="rounded text-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          검색 해제
        </Link>
      </div>
    );
  }

  const isFiltered = filter !== "all";
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <p className="text-muted">
        {isFiltered
          ? "이 카테고리에는 기사가 없어요."
          : "아직 가져온 뉴스가 없어요."}
      </p>
      {!isFiltered && <CollectButton />}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <span className="text-lg font-semibold tracking-tight">
            AI 뉴스 수집기
          </span>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <ArticleGridSkeleton />
      </main>
      <Footer />
    </>
  );
}
