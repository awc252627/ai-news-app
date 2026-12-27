import { formatRelativeTime, sourceLabel } from "@/lib/format";
import type { DashboardArticle } from "@/lib/articles";
import { DeleteButton } from "./delete-button";
import { SaveButton } from "./save-button";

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
  // summaryKo는 한 줄에 한 문장이다. 문장마다 나눠 보여 줘야 훑어 읽기 쉽다.
  const summaryLines = article.summaryKo?.split("\n").filter(Boolean) ?? [];

  return (
    <article className="flex flex-col rounded-xl border border-border bg-surface p-6 transition duration-200 ease-out hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-lg hover:shadow-stone-900/5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:hover:border-stone-600 dark:hover:shadow-black/40">
      <div className="flex-1">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-baseline gap-2 text-xs">
            <span className="truncate font-semibold text-foreground">
              {sourceLabel(article.source)}
            </span>
            <time
              dateTime={date.toISOString()}
              className="shrink-0 text-subtle"
            >
              {formatRelativeTime(date, now)}
            </time>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-muted dark:bg-stone-800">
              {article.categoryName ?? "미분류"}
            </span>
            <DeleteButton articleId={article.id} title={title} />
          </div>
        </div>
        <h2 className="mt-4 line-clamp-3 text-[19px] leading-[1.45] font-bold tracking-[-0.01em] text-pretty break-keep">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="decoration-accent decoration-2 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {title}
          </a>
        </h2>
        {summaryLines.length > 0 && (
          <ul className="mt-4 space-y-2 text-[15px] leading-[1.7] break-keep text-muted">
            {summaryLines.map((line, index) => (
              <li
                key={index}
                className="relative pl-4 before:absolute before:top-[0.8em] before:left-0 before:h-px before:w-2 before:bg-subtle"
              >
                {line}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4">
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`원문 보기: ${title}`}
          className="inline-flex h-9 shrink-0 items-center rounded text-sm font-medium text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          원문 보기 ↗
        </a>
        <SaveButton
          articleId={article.id}
          title={title}
          savedUrl={article.notionPageUrl}
          isReady={article.status === "done"}
        />
      </div>
    </article>
  );
}

export function ArticleCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-border bg-surface p-6">
      <div className="h-3 w-1/2 rounded bg-stone-200 dark:bg-stone-800" />
      <div className="mt-4 h-5 w-5/6 rounded bg-stone-200 dark:bg-stone-800" />
      <div className="mt-4 h-3.5 w-full rounded bg-stone-200 dark:bg-stone-800" />
      <div className="mt-2 h-3.5 w-4/5 rounded bg-stone-200 dark:bg-stone-800" />
      <div className="mt-8 h-3 w-1/4 rounded bg-stone-200 dark:bg-stone-800" />
    </div>
  );
}
