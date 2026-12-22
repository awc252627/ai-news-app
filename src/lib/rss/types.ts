export type FeedSource = "techcrunch" | "theverge";

// 피드마다 다른 구조를 같은 모양으로 맞춘 기사 한 건.
export type ParsedItem = {
  source: FeedSource;
  guid: string;
  url: string;
  titleOriginal: string;
  excerpt: string | null;
  author: string | null;
  // 날짜가 없거나 해석할 수 없으면 null. 수집 대상에서 제외된다.
  publishedAt: Date | null;
};
