import type { FeedSource } from "./types";

export type FeedConfig = {
  source: FeedSource;
  label: string;
  url: string;
  // TechCrunch는 RSS 2.0, The Verge는 Atom이다.
  format: "rss" | "atom";
};

export const FEEDS: FeedConfig[] = [
  {
    source: "techcrunch",
    label: "TechCrunch",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
    format: "rss",
  },
  {
    source: "theverge",
    label: "The Verge",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
    format: "atom",
  },
];
