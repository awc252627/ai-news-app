import Link from "next/link";
import { categoryFilterHref, type CategoryFilter } from "@/lib/category-filter";
import type { DashboardData } from "@/lib/articles";

const chipBase =
  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const chipIdle =
  "border-border bg-surface text-muted hover:border-stone-300 hover:text-foreground dark:hover:border-stone-600";
const chipSelected = "border-accent bg-accent text-accent-foreground";

// ui.md 3.3: 전체 → 각 카테고리 → 미분류 → ＋ 카테고리 추가(맨 끝)
export function CategoryBar({
  data,
  selected,
}: {
  data: Pick<DashboardData, "categories" | "allTotal" | "uncategorizedTotal">;
  selected: CategoryFilter;
}) {
  const items: { filter: CategoryFilter; label: string; total: number }[] = [
    { filter: "all", label: "전체", total: data.allTotal },
    ...data.categories.map((category) => ({
      filter: category.id as CategoryFilter,
      label: category.name,
      total: category.total,
    })),
    {
      filter: "uncategorized",
      label: "미분류",
      total: data.uncategorizedTotal,
    },
  ];

  return (
    <div
      role="group"
      aria-label="카테고리 필터"
      className="mb-6 flex flex-wrap items-center gap-2"
    >
      {items.map((item) => {
        const isSelected = item.filter === selected;
        return (
          <Link
            key={item.filter}
            href={categoryFilterHref(item.filter)}
            aria-current={isSelected ? "true" : undefined}
            className={`${chipBase} ${isSelected ? chipSelected : chipIdle}`}
          >
            {item.label}
            <span className="text-xs opacity-70">{item.total}</span>
          </Link>
        );
      })}
      {/* 카테고리 관리(추가·수정·삭제)는 구현 6단계에서 연결한다. */}
      <button
        type="button"
        disabled
        title="카테고리 관리는 아직 준비 중입니다"
        className="rounded-full border border-dashed border-stone-300 px-3.5 py-1.5 text-sm font-medium text-subtle disabled:cursor-not-allowed disabled:opacity-60 dark:border-stone-600"
      >
        ＋ 카테고리 추가
      </button>
    </div>
  );
}
