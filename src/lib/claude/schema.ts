import { z } from "zod";

// Claude가 지켜야 하는 응답 형식. 줄 수와 카테고리 ID는 형식만으로 강제할 수 없어
// toArticleResult에서 다시 검증한다.
export const articleOutputSchema = z.object({
  titleKo: z.string(),
  summaryLines: z.array(z.string()),
  categoryId: z.number().int().nullable(),
});

// 전체 재분류는 번역·요약 없이 분류만 받는다.
export const categoryOutputSchema = articleOutputSchema.pick({ categoryId: true });

export function checkCategoryId(
  categoryId: number | null,
  categoryIds: ReadonlySet<number>,
): number | null {
  if (categoryId !== null && !categoryIds.has(categoryId)) {
    throw new Error(`목록에 없는 카테고리 ID다: ${categoryId}`);
  }
  return categoryId;
}

export type ArticleOutput = z.infer<typeof articleOutputSchema>;

export type ArticleResult = {
  titleKo: string;
  summaryKo: string; // 줄바꿈으로 구분한 1~3줄
  categoryId: number | null;
};

export function toArticleResult(
  output: ArticleOutput,
  categoryIds: ReadonlySet<number>,
): ArticleResult {
  const titleKo = output.titleKo.trim();
  if (!titleKo) throw new Error("번역한 제목이 비어 있다.");

  const lines = output.summaryLines
    .flatMap((line) => line.split("\n"))
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 1 || lines.length > 3) {
    throw new Error(`요약이 ${lines.length}줄이다.`);
  }

  return {
    titleKo,
    summaryKo: lines.join("\n"),
    categoryId: checkCategoryId(output.categoryId, categoryIds),
  };
}
