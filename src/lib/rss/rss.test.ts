import { describe, expect, it } from "vitest";
import { collectFeeds } from "./collect-feeds";
import type { FeedConfig } from "./feeds";
import { cleanText, parseAtom, parseRss } from "./parse";
import type { ParsedItem } from "./types";
import { filterRecent } from "./window";

// 실제 응답(2026-12-22)에서 발췌한 최소 XML
const RSS_XML = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>AI News</title>
  <atom:link href="https://techcrunch.com/feed/" rel="self" type="application/rss+xml" />
  <link>https://techcrunch.com/category/artificial-intelligence/</link>
  <item>
    <title>Microsoft CEO blasts AI labs &amp; their "crisis"</title>
    <link>https://techcrunch.com/2026/12/21/microsoft-ceo/</link>
    <dc:creator><![CDATA[Julie Bort]]></dc:creator>
    <pubDate>Mon, 21 Dec 2026 21:55:48 +0000</pubDate>
    <guid isPermaLink="false">https://techcrunch.com/?p=3201977</guid>
    <description><![CDATA[In an essay on Sunday, Nadella <b>admonished</b> the labs&#8230; it&#8217;s fine.]]></description>
  </item>
  <item>
    <title>No date item</title>
    <link>https://techcrunch.com/2026/12/21/no-date/</link>
    <guid isPermaLink="false">https://techcrunch.com/?p=1</guid>
  </item>
  <item>
    <title>Bad link</title>
    <link>javascript:alert(1)</link>
    <pubDate>Mon, 21 Dec 2026 20:00:00 +0000</pubDate>
    <guid isPermaLink="false">https://techcrunch.com/?p=2</guid>
  </item>
</channel>
</rss>`;

const ATOM_XML = `<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en-US">
  <title type="text">AI | The Verge</title>
  <link rel="alternate" type="text/html" href="https://www.theverge.com/ai-artificial-intelligence" />
  <id>https://www.theverge.com/rss/ai-artificial-intelligence/index.xml</id>
  <entry>
    <author><name>Lauren Feiner</name></author>
    <title type="html"><![CDATA[Nvidia scandal propels Congress to crack down on chip exports]]></title>
    <link rel="alternate" type="text/html" href="https://www.theverge.com/policy/1060680/congress-chip-export-controls-nvidia" />
    <id>https://www.theverge.com/?p=1060680</id>
    <updated>2026-12-21T18:05:26-05:00</updated>
    <published>2026-12-21T18:05:26-05:00</published>
    <summary type="html"><![CDATA[Congress has sent three chip export control bills to Trump's desk in the wake of a scandal at Nvidia. The House voted 331-0 on Monday to send a package that includes the Chip [&#8230;]]]></summary>
    <content type="html"><![CDATA[<figure><img src="x.jpg"/></figure><p>Full body</p>]]></content>
  </entry>
  <entry>
    <title type="html"><![CDATA[Entry without published]]></title>
    <link rel="alternate" type="text/html" href="https://www.theverge.com/x/1" />
    <id>https://www.theverge.com/?p=1</id>
    <updated>2026-12-21T18:05:26-05:00</updated>
  </entry>
</feed>`;

describe("cleanText", () => {
  it("태그를 걷어 내고 엔티티를 푼다", () => {
    expect(cleanText("<p>A &amp; B&#8230; it&#8217;s &#x41;</p>")).toBe(
      "A & B… it’s A",
    );
  });

  it("알 수 없는 엔티티와 잘못된 코드 포인트는 그대로 둔다", () => {
    expect(cleanText("&unknown; &#99999999;")).toBe("&unknown; &#99999999;");
  });
});

describe("parseRss (TechCrunch)", () => {
  const items = parseRss(RSS_XML, "techcrunch");

  it("필드를 정규화한다", () => {
    expect(items[0]).toEqual({
      source: "techcrunch",
      guid: "https://techcrunch.com/?p=3201977",
      url: "https://techcrunch.com/2026/12/21/microsoft-ceo/",
      titleOriginal: 'Microsoft CEO blasts AI labs & their "crisis"',
      excerpt: "In an essay on Sunday, Nadella admonished the labs… it’s fine.",
      author: "Julie Bort",
      publishedAt: new Date("2026-12-21T21:55:48Z"),
    });
  });

  it("날짜가 없으면 publishedAt은 null", () => {
    expect(items[1].publishedAt).toBeNull();
    expect(items[1].excerpt).toBeNull();
  });

  it("http(s)가 아닌 링크는 버린다", () => {
    expect(items.map((i) => i.titleOriginal)).not.toContain("Bad link");
    expect(items).toHaveLength(2);
  });

  it("RSS가 아니면 오류", () => {
    expect(() => parseRss("<html><body>blocked</body></html>", "techcrunch")).toThrow();
  });
});

describe("parseAtom (The Verge)", () => {
  const items = parseAtom(ATOM_XML, "theverge");

  it("필드를 정규화한다", () => {
    expect(items[0]).toMatchObject({
      source: "theverge",
      guid: "https://www.theverge.com/?p=1060680",
      url: "https://www.theverge.com/policy/1060680/congress-chip-export-controls-nvidia",
      titleOriginal:
        "Nvidia scandal propels Congress to crack down on chip exports",
      author: "Lauren Feiner",
      publishedAt: new Date("2026-12-21T23:05:26Z"),
    });
    expect(items[0].excerpt).toContain("The House voted 331-0 on Monday");
    expect(items[0].excerpt).toContain("[…]");
  });

  it("published가 없으면 updated로 대신하지 않는다", () => {
    expect(items[1].publishedAt).toBeNull();
  });

  it("피드 자체의 link는 항목으로 취급하지 않는다", () => {
    expect(items).toHaveLength(2);
  });
});

describe("filterRecent", () => {
  const now = new Date("2026-12-22T12:00:00Z");
  const item = (publishedAt: Date | null): ParsedItem => ({
    source: "techcrunch",
    guid: "g",
    url: "https://example.com",
    titleOriginal: "t",
    excerpt: null,
    author: null,
    publishedAt,
  });
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600_000);

  it("24시간 안은 통과, 밖은 제외", () => {
    const result = filterRecent(
      [item(hoursAgo(23.98)), item(hoursAgo(24)), item(hoursAgo(24.02))],
      now,
    );
    expect(result).toHaveLength(2);
  });

  it("날짜가 없으면 제외", () => {
    expect(filterRecent([item(null)], now)).toHaveLength(0);
  });

  it("조금 미래(시계 오차)는 허용하고 멀리 미래는 제외", () => {
    const soon = new Date(now.getTime() + 60_000);
    const far = new Date(now.getTime() + 3600_000);
    expect(filterRecent([item(soon), item(far)], now)).toHaveLength(1);
  });
});

describe("collectFeeds", () => {
  const now = new Date("2026-12-22T00:00:00Z");
  const feeds: FeedConfig[] = [
    { source: "techcrunch", label: "TechCrunch", url: "https://tc.test/feed", format: "rss" },
    { source: "theverge", label: "The Verge", url: "https://verge.test/feed", format: "atom" },
  ];

  it("한쪽이 실패해도 다른 쪽 결과를 유지한다", async () => {
    const fakeFetch = async (url: string) =>
      url.startsWith("https://tc.test")
        ? new Response("blocked", { status: 403 })
        : new Response(ATOM_XML, { status: 200 });

    const [tc, verge] = await collectFeeds(now, fakeFetch, feeds);

    expect(tc.error).toBe("HTTP 403");
    expect(tc.items).toHaveLength(0);
    expect(verge.error).toBeUndefined();
    expect(verge.items).toHaveLength(1);
    expect(verge.skipped).toBe(1); // 날짜 없는 항목
  });

  it("파싱 실패도 해당 피드의 오류로만 남는다", async () => {
    const fakeFetch = async (url: string) =>
      url.startsWith("https://tc.test")
        ? new Response("<html>nope</html>", { status: 200 })
        : new Response(ATOM_XML, { status: 200 });

    const [tc, verge] = await collectFeeds(now, fakeFetch, feeds);

    expect(tc.error).toBeTruthy();
    expect(verge.items).toHaveLength(1);
  });

  it("요청에 User-Agent를 보낸다", async () => {
    const seen: Array<string | undefined> = [];
    const fakeFetch = async (_url: string, init?: RequestInit) => {
      seen.push((init?.headers as Record<string, string>)?.["User-Agent"]);
      return new Response(RSS_XML);
    };
    await collectFeeds(now, fakeFetch, [feeds[0]]);
    expect(seen[0]).toContain("ai-news-collector");
  });
});
