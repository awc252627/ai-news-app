import Link from "next/link";
import { AddCategoryButton, EditCategoryButton } from "./category-manager";
import { ReclassifyButton } from "./collect-button";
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
  query,
}: {
  data: Pick<DashboardData, "categories" | "allTotal" | "uncategorizedTotal">;
  selected: CategoryFilter;
  query: string;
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
        const category = data.categories.find((c) => c.id === item.filter);
        return (
          <span key={item.filter} className="inline-flex items-center">
            <Link
              href={categoryFilterHref(item.filter, query)}
              aria-current={isSelected ? "true" : undefined}
              className={`${chipBase} ${isSelected ? chipSelected : chipIdle}`}
            >
              {item.label}
              <span className="text-xs opacity-70">{item.total}</span>
            </Link>
            {category && (
              <EditCategoryButton category={category} isSelected={isSelected} />
            )}
          </span>
        );
      })}
      <AddCategoryButton />
      <ReclassifyButton />
    </div>
  );
}
