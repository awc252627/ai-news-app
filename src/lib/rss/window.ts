import type { ParsedItem } from "./types";

export const WINDOW_HOURS = 24;

// 게시일이 [now - 24시간, now] 안인 기사만 남긴다.
// 날짜가 없는 기사는 기준을 지킬 수 없어 제외한다. 시계 오차를 감안해 미래 5분까지는 허용한다.
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

export function filterRecent(
  items: ParsedItem[],
  now: Date,
  hours = WINDOW_HOURS,
): ParsedItem[] {
  const from = now.getTime() - hours * 60 * 60 * 1000;
  const until = now.getTime() + FUTURE_TOLERANCE_MS;
  return items.filter((item) => {
    if (!item.publishedAt) return false;
    const time = item.publishedAt.getTime();
    return time >= from && time <= until;
  });
}
