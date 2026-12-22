import { buildProperties, type NotionArticle, parseDatabaseId, PROPERTY } from "./page";

const API = "https://api.notion.com/v1";
const VERSION = "2026-03-11";
const TIMEOUT_MS = 15_000;

// 메시지를 화면에 그대로 보여 줘도 되는 오류.
export class NotionError extends Error {}

export type NotionPage = { id: string; url: string };

function describe(status: number): string {
  if (status === 401) return "노션 토큰이 올바르지 않아요. NOTION_TOKEN을 확인해 주세요.";
  if (status === 403) return "노션 연결에 권한이 없어요. 읽기·삽입 권한을 확인해 주세요.";
  if (status === 404) return "노션 데이터베이스를 찾지 못했어요. ID와 연결 추가를 확인해 주세요.";
  if (status === 429) return "노션 요청이 많아요. 잠시 후 다시 시도해 주세요.";
  if (status === 400) return "노션이 요청을 거절했어요. 데이터베이스 속성을 확인해 주세요.";
  return "노션에 저장하지 못했어요. 다시 시도해 주세요.";
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const token = process.env.NOTION_TOKEN;
  if (!token) throw new NotionError("NOTION_TOKEN이 설정되어 있지 않아요.");

  const response = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": VERSION,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    console.error("노션 API 오류", response.status, await response.text());
    throw new NotionError(describe(response.status));
  }
  return response.json() as Promise<T>;
}

// 페이지는 데이터베이스 안의 데이터 소스에 만든다. 첫 번째 데이터 소스를 쓴다.
async function getDataSourceId(): Promise<string> {
  const databaseId = parseDatabaseId(process.env.NOTION_DATABASE_ID ?? "");
  if (!databaseId) throw new NotionError("NOTION_DATABASE_ID를 확인해 주세요.");

  const database = await request<{ data_sources: { id: string }[] }>(
    `/databases/${databaseId}`,
  );
  const id = database.data_sources[0]?.id;
  if (!id) throw new NotionError("노션 데이터베이스에 데이터 소스가 없어요.");
  return id;
}

// 같은 원문 URL의 페이지가 이미 있으면 그대로 쓴다. 페이지를 만든 뒤 DB 기록에
// 실패한 경우에도 다시 눌렀을 때 중복이 생기지 않는다.
export async function findOrCreatePage(article: NotionArticle): Promise<NotionPage> {
  const dataSourceId = await getDataSourceId();

  const found = await request<{ results: NotionPage[] }>(
    `/data_sources/${dataSourceId}/query`,
    {
      filter: { property: PROPERTY.url, url: { equals: article.url } },
      page_size: 1,
    },
  );
  if (found.results[0]) return found.results[0];

  return request<NotionPage>("/pages", {
    parent: { type: "data_source_id", data_source_id: dataSourceId },
    properties: buildProperties(article),
  });
}
