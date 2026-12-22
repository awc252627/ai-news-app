import { sourceLabel } from "@/lib/format";

// 노션 데이터베이스의 속성 이름. 데이터베이스에서 이름을 바꾸면 여기도 바꾼다.
export const PROPERTY = {
  title: "제목",
  summary: "요약",
  category: "카테고리",
  source: "출처",
  publishedAt: "게시일",
  url: "원문 URL",
} as const;

export type NotionArticle = {
  title: string;
  summary: string | null;
  categoryName: string | null;
  source: string;
  publishedAt: Date | null;
  url: string;
};

// 노션의 텍스트 한 덩어리는 2000자까지다.
const text = (content: string) => [{ text: { content: content.slice(0, 2000) } }];
// 선택(select) 옵션 이름에는 쉼표를 쓸 수 없다.
const option = (name: string) => ({ name: name.replaceAll(",", " ") });

export function buildProperties(article: NotionArticle) {
  return {
    [PROPERTY.title]: { title: text(article.title) },
    [PROPERTY.summary]: { rich_text: text(article.summary ?? "") },
    [PROPERTY.source]: { select: option(sourceLabel(article.source)) },
    [PROPERTY.url]: { url: article.url },
    // 미분류와 게시일 없음은 빈 칸으로 둔다.
    ...(article.categoryName && {
      [PROPERTY.category]: { select: option(article.categoryName) },
    }),
    ...(article.publishedAt && {
      [PROPERTY.publishedAt]: {
        date: { start: article.publishedAt.toISOString() },
      },
    }),
  };
}

// 32자리 ID, 하이픈이 있는 ID, 데이터베이스 링크를 모두 받는다.
export function parseDatabaseId(value: string): string | null {
  const path = value.trim().split("?")[0].replaceAll("-", "");
  return path.match(/[0-9a-f]{32}$/i)?.[0] ?? null;
}
