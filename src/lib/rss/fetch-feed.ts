const FETCH_TIMEOUT_MS = 10_000;

// TechCrunch는 기본 User-Agent(curl 등)를 Cloudflare로 막는다(403). 앱 이름을 밝힌다.
const USER_AGENT = "ai-news-collector/0.1 (RSS reader)";

export type FetchLike = (
  input: string,
  init?: RequestInit,
) => Promise<Response>;

export async function fetchFeedText(
  url: string,
  fetchImpl: FetchLike = fetch,
): Promise<string> {
  const res = await fetchImpl(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/rss+xml, application/atom+xml, application/xml",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    // 수집은 버튼을 누를 때마다 최신 피드를 읽어야 한다.
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}
