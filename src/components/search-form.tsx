import Form from "next/form";
import Link from "next/link";
import {
  categoryFilterHref,
  UNCATEGORIZED_PARAM,
  type CategoryFilter,
} from "@/lib/category-filter";
import { SEARCH_MAX } from "@/lib/search";

// ui.md 3.4: 버튼 클릭과 Enter 모두 폼 제출로 처리한다. 선택한 카테고리는 유지하고 1페이지로 간다.
export function SearchForm({
  filter,
  query,
}: {
  filter: CategoryFilter;
  query: string;
}) {
  return (
    <div className="mb-6">
      <Form action="/dashboard" role="search" className="flex gap-2">
        {filter !== "all" && (
          <input
            type="hidden"
            name="category"
            value={filter === "uncategorized" ? UNCATEGORIZED_PARAM : filter}
          />
        )}
        {/* key: 검색을 해제하거나 뒤로 가면 입력칸도 URL에 맞춘다. */}
        <input
          key={query}
          type="search"
          name="q"
          defaultValue={query}
          maxLength={SEARCH_MAX}
          aria-label="뉴스 검색어"
          placeholder="제목이나 요약에서 검색"
          className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-sm placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-accent"
        />
        <button
          type="submit"
          className="inline-flex h-9 shrink-0 items-center rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-foreground hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-stone-800"
        >
          검색
        </button>
      </Form>
      {query && (
        <p role="status" className="mt-2 text-sm break-all text-muted">
          ‘{query}’ 검색 결과 ·{" "}
          <Link
            href={categoryFilterHref(filter)}
            className="rounded text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            검색 해제
          </Link>
        </p>
      )}
    </div>
  );
}
