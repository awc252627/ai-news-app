import { eq } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { findOrCreatePage, NotionError } from "./client";

// 여러 탭에서 동시에 눌러도 페이지를 한 번만 만든다(서버 프로세스 하나 기준).
const inFlight = new Map<number, Promise<string>>();

// 저장된 노션 페이지 주소를 돌려준다.
export function saveArticleToNotion(id: number): Promise<string> {
  const running = inFlight.get(id);
  if (running) return running;

  const task = save(id).finally(() => inFlight.delete(id));
  inFlight.set(id, task);
  return task;
}

async function save(id: number): Promise<string> {
  const [article] = await db
    .select({
      titleKo: articles.titleKo,
      titleOriginal: articles.titleOriginal,
      summaryKo: articles.summaryKo,
      categoryName: categories.name,
      source: articles.source,
      publishedAt: articles.publishedAt,
      url: articles.url,
      status: articles.status,
      notionPageUrl: articles.notionPageUrl,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(eq(articles.id, id));

  if (!article) throw new NotionError("기사를 찾지 못했어요.");
  if (article.notionPageUrl) return article.notionPageUrl;
  if (article.status !== "done") {
    throw new NotionError("번역·요약이 끝난 뒤에 저장할 수 있어요.");
  }

  const page = await findOrCreatePage({
    ...article,
    title: article.titleKo ?? article.titleOriginal,
    summary: article.summaryKo,
  });
  await db
    .update(articles)
    .set({ notionPageId: page.id, notionPageUrl: page.url })
    .where(eq(articles.id, id));
  return page.url;
}
