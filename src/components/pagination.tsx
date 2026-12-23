import Link from "next/link";
import type { CategoryFilter } from "@/lib/category-filter";
import { dashboardHref, pageItems } from "@/lib/pagination";

const itemBase =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const itemIdle =
  "border-border bg-surface text-muted hover:border-stone-300 hover:text-foreground dark:hover:border-stone-600";
const itemCurrent = "border-accent bg-accent text-accent-foreground";
const itemDisabled =
  "cursor-not-allowed border-border bg-surface text-subtle opacity-50";

// 페이지가 하나뿐이면 아무것도 그리지 않는다.
export function Pagination({
  filter,
  page,
  totalPages,
  query,
}: {
  filter: CategoryFilter;
  page: number;
  totalPages: number;
  query: string;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="페이지 이동"
      className="mt-8 flex flex-wrap items-center justify-center gap-2"
    >
      {page > 1 ? (
        <Link
          href={dashboardHref(filter, page - 1, query)}
          className={`${itemBase} ${itemIdle}`}
        >
          이전
        </Link>
      ) : (
        <span aria-disabled="true" className={`${itemBase} ${itemDisabled}`}>
          이전
        </span>
      )}

      {pageItems(page, totalPages).map((item, i) =>
        item === "ellipsis" ? (
          <span key={`e${i}`} aria-hidden="true" className="px-1 text-subtle">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={dashboardHref(filter, item, query)}
            aria-label={`${item}페이지`}
            aria-current={item === page ? "page" : undefined}
            className={`${itemBase} ${item === page ? itemCurrent : itemIdle}`}
          >
            {item}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link
          href={dashboardHref(filter, page + 1, query)}
          className={`${itemBase} ${itemIdle}`}
        >
          다음
        </Link>
      ) : (
        <span aria-disabled="true" className={`${itemBase} ${itemDisabled}`}>
          다음
        </span>
      )}
    </nav>
  );
}
