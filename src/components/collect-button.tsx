"use client";

import { useState, useTransition } from "react";
import { collectNewsAction, type CollectResult } from "@/app/dashboard/actions";

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}

// ui.md 5장 '주요' 버튼. 가져오는 동안은 비활성화해 두 번 누르는 것을 막는다.
export function CollectButton() {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<CollectResult | null>(null);

  function collect() {
    setResult(null);
    startTransition(async () => {
      setResult(await collectNewsAction());
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={collect}
        disabled={isPending}
        className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
      >
        {isPending && <Spinner />}
        {isPending ? "가져오는 중…" : "뉴스 가져오기"}
      </button>
      <CollectStatus
        isPending={isPending}
        result={result}
        onClose={() => setResult(null)}
      />
    </>
  );
}

// ui.md 3.2 수집 상태 줄. 헤더 아래에 고정해 보여 준다.
function CollectStatus({
  isPending,
  result,
  onClose,
}: {
  isPending: boolean;
  result: CollectResult | null;
  onClose: () => void;
}) {
  if (!isPending && !result) return null;

  return (
    <div className="absolute inset-x-4 top-full mx-auto mt-2 flex max-w-md items-start justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm shadow-sm">
      <div role="status" className="min-w-0 flex-1">
        {isPending ? (
          <span className="flex items-center gap-2">
            <Spinner /> 지난 24시간 뉴스를 가져오고 있어요…
          </span>
        ) : result?.ok ? (
          <SummaryText summary={result.summary} />
        ) : (
          <span className="text-danger">{result?.error}</span>
        )}
      </div>
      {!isPending && (
        <button
          type="button"
          onClick={onClose}
          aria-label="알림 닫기"
          className="shrink-0 rounded text-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          ✕
        </button>
      )}
    </div>
  );
}

function SummaryText({
  summary,
}: {
  summary: Extract<CollectResult, { ok: true }>["summary"];
}) {
  const failed = summary.perSource.filter((s) => s.error);
  return (
    <div className="space-y-1">
      <p>
        {summary.totalInserted > 0
          ? `새 기사 ${summary.totalInserted}건을 가져왔어요.`
          : "새로 가져올 기사가 없어요."}
      </p>
      {failed.map((s) => (
        <p key={s.source} className="text-danger">
          {s.label} 실패: {s.error}. 다음에 다시 시도해요.
        </p>
      ))}
    </div>
  );
}
