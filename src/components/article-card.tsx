import { formatRelativeTime, sourceLabel } from "@/lib/format";
import type { DashboardArticle } from "@/lib/articles";

// ui.md 4장: 메타 줄 → 제목 → 요약 → 하단 동작
export function ArticleCard({
  article,
  now,
}: {
  article: DashboardArticle;
  now: Date;
}) {
  const title = article.titleKo ?? article.titleOriginal;
  const date = article.publishedAt ?? article.createdAt;

  return (
    <article className="flex flex-col rounded-xl border border-border bg-surface p-5 transition-shadow hover:shadow-sm motion-reduce:transition-none">
      <div className="flex-1">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-xs text-subtle">
            {sourceLabel(article.source)} ·{" "}
            <time dateTime={date.toISOString()}>
              {formatRelativeTime(date, now)}
            </time>
          </p>
          <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-muted dark:bg-stone-800">
            {article.categoryName ?? "미분류"}
          </span>
        </div>
        <h2 className="mt-3 line-clamp-3 text-lg leading-snug font-semibold break-keep">
          {title}
        </h2>
        {article.summaryKo && (
          <p className="mt-2 text-[15px] leading-relaxed break-keep whitespace-pre-line text-muted">
            {article.summaryKo}
          </p>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`원문 보기: ${title}`}
          className="rounded text-sm text-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          원문 보기 ↗
        </a>
        {article.notionPageUrl && (
          <span className="flex items-center gap-2 text-sm">
            <span className="font-medium text-success">✓ 저장됨</span>
            <a
              href={article.notionPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded text-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              노션에서 열기 ↗
            </a>
          </span>
        )}
      </div>
    </article>
  );
}

export function ArticleCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-border bg-surface p-5">
      <div className="h-3 w-1/2 rounded bg-stone-200 dark:bg-stone-800" />
      <div className="mt-4 h-5 w-5/6 rounded bg-stone-200 dark:bg-stone-800" />
      <div className="mt-4 h-3.5 w-full rounded bg-stone-200 dark:bg-stone-800" />
      <div className="mt-2 h-3.5 w-4/5 rounded bg-stone-200 dark:bg-stone-800" />
      <div className="mt-8 h-3 w-1/4 rounded bg-stone-200 dark:bg-stone-800" />
    </div>
  );
}
