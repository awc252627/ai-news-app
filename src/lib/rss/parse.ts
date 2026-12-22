import { XMLParser } from "fast-xml-parser";
import type { FeedSource, ParsedItem } from "./types";

const EXCERPT_MAX_LENGTH = 500;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  // guid 같은 값이 숫자로 바뀌지 않게 항상 문자열로 둔다.
  parseTagValue: false,
  isArray: (name) => ["item", "entry", "link"].includes(name),
});

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
};

function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body.startsWith("#")) {
      const code =
        body[1] === "x" || body[1] === "X"
          ? Number.parseInt(body.slice(2), 16)
          : Number.parseInt(body.slice(1), 10);
      try {
        return String.fromCodePoint(code);
      } catch {
        return match;
      }
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

// 태그를 걷어 내고 엔티티를 풀어 한 줄 텍스트로 만든다.
export function cleanText(value: string): string {
  return decodeEntities(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max - 1).trimEnd()}…`;
}

// `<title type="html">`처럼 속성이 붙으면 값이 객체({ "#text": ... })로 온다.
function textOf(node: unknown): string | null {
  if (typeof node === "string") return node.trim() || null;
  if (node && typeof node === "object" && "#text" in node) {
    return textOf((node as { "#text": unknown })["#text"]);
  }
  return null;
}

function parseDate(value: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function toItem(
  source: FeedSource,
  fields: {
    guid: string | null;
    url: string | null;
    title: string | null;
    excerpt: string | null;
    author: string | null;
    publishedAt: string | null;
  },
): ParsedItem | null {
  const title = fields.title ? cleanText(fields.title) : "";
  // 필수 값이 없거나 http(s)가 아닌 링크는 저장하지 않는다.
  if (!fields.guid || !fields.url || !title || !isHttpUrl(fields.url)) {
    return null;
  }
  const excerpt = fields.excerpt ? cleanText(fields.excerpt) : "";
  const author = fields.author ? cleanText(fields.author) : "";
  return {
    source,
    guid: fields.guid,
    url: fields.url,
    titleOriginal: title,
    excerpt: excerpt ? truncate(excerpt, EXCERPT_MAX_LENGTH) : null,
    author: author || null,
    publishedAt: parseDate(fields.publishedAt),
  };
}

type RawItem = Record<string, unknown>;

// RSS 2.0 (TechCrunch): channel > item
export function parseRss(xml: string, source: FeedSource): ParsedItem[] {
  const doc = parser.parse(xml) as {
    rss?: { channel?: { item?: RawItem[] } };
  };
  const items = doc.rss?.channel?.item;
  if (!items) throw new Error("RSS 형식이 아니다 (rss > channel > item 없음)");

  return items.flatMap((item) => {
    const link = (item.link as unknown[] | undefined)?.map(textOf)[0] ?? null;
    const parsed = toItem(source, {
      guid: textOf(item.guid) ?? link,
      url: link,
      title: textOf(item.title),
      excerpt: textOf(item.description),
      author: textOf(item["dc:creator"]),
      publishedAt: textOf(item.pubDate),
    });
    return parsed ? [parsed] : [];
  });
}

// Atom (The Verge): feed > entry
export function parseAtom(xml: string, source: FeedSource): ParsedItem[] {
  const doc = parser.parse(xml) as { feed?: { entry?: RawItem[] } };
  const entries = doc.feed?.entry;
  if (!entries) throw new Error("Atom 형식이 아니다 (feed > entry 없음)");

  return entries.flatMap((entry) => {
    const links = (entry.link ?? []) as Array<Record<string, string>>;
    // rel이 없으면 alternate로 본다(Atom 규칙).
    const href =
      links.find((l) => (l["@_rel"] ?? "alternate") === "alternate")?.[
        "@_href"
      ] ?? null;
    const author = (entry.author as { name?: unknown } | undefined)?.name;
    const parsed = toItem(source, {
      guid: textOf(entry.id),
      url: href,
      title: textOf(entry.title),
      // summary는 짧게 잘려 있다. 원문 페이지는 읽지 않는다(PRD 6.3).
      excerpt: textOf(entry.summary),
      author: textOf(author),
      // updated는 수정 시각이라 오래된 기사가 새 기사로 보일 수 있어 쓰지 않는다.
      publishedAt: textOf(entry.published),
    });
    return parsed ? [parsed] : [];
  });
}
