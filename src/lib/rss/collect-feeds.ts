import { type FetchLike, fetchFeedText } from "./fetch-feed";
import { type FeedConfig, FEEDS } from "./feeds";
import { parseAtom, parseRss } from "./parse";
import type { FeedSource, ParsedItem } from "./types";
import { filterRecent } from "./window";

export type FeedResult = {
  source: FeedSource;
  label: string;
  fetched: number; // 파싱에 성공한 항목 수
  items: ParsedItem[]; // 24시간 안에 게시된 항목
  skipped: number; // 날짜가 없거나 24시간 밖이라 제외한 수
  error?: string;
};

async function collectFeed(
  feed: FeedConfig,
  now: Date,
  fetchImpl: FetchLike,
): Promise<FeedResult> {
  try {
    const xml = await fetchFeedText(feed.url, fetchImpl);
    const parsed =
      feed.format === "atom"
        ? parseAtom(xml, feed.source)
        : parseRss(xml, feed.source);
    const items = filterRecent(parsed, now);
    return {
      source: feed.source,
      label: feed.label,
      fetched: parsed.length,
      items,
      skipped: parsed.length - items.length,
    };
  } catch (error) {
    // 한쪽 피드가 실패해도 다른 쪽은 계속 처리한다(PRD 6.2).
    return {
      source: feed.source,
      label: feed.label,
      fetched: 0,
      items: [],
      skipped: 0,
      error: error instanceof Error ? error.message : "알 수 없는 오류",
    };
  }
}

// 모든 피드를 동시에 읽는다. 각 피드의 실패는 해당 결과의 error에만 담긴다.
export function collectFeeds(
  now: Date,
  fetchImpl: FetchLike = fetch,
  feeds: FeedConfig[] = FEEDS,
): Promise<FeedResult[]> {
  return Promise.all(feeds.map((feed) => collectFeed(feed, now, fetchImpl)));
}
