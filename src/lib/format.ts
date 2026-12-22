const SOURCE_LABELS: Record<string, string> = {
  techcrunch: "TechCrunch",
  theverge: "The Verge",
};

export function sourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? source;
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const absoluteDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
});

// "2시간 전" 같은 상대 시간. 일주일이 넘으면 날짜로 표시한다.
export function formatRelativeTime(date: Date, now: Date): string {
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (seconds < MINUTE) return "방금 전"; // 시계 오차로 미래인 값도 여기로 온다.
  if (seconds < HOUR) return `${Math.floor(seconds / MINUTE)}분 전`;
  if (seconds < DAY) return `${Math.floor(seconds / HOUR)}시간 전`;
  if (seconds < 7 * DAY) return `${Math.floor(seconds / DAY)}일 전`;
  return absoluteDate.format(date);
}
