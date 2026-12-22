"use client";

import { useState, useTransition } from "react";
import { saveToNotionAction } from "@/app/dashboard/notion-actions";
import { dialogButton } from "./dialog";

// ui.md 4장 '저장 상태': 저장 전 → 저장 중 → 저장됨, 실패하면 이유를 보여 준다.
export function SaveButton({
  articleId,
  title,
  savedUrl,
  isReady,
}: {
  articleId: number;
  title: string;
  savedUrl: string | null;
  // 번역·요약이 끝난 기사만 저장할 수 있다.
  isReady: boolean;
}) {
  const [isSaving, startSaving] = useTransition();
  const [newUrl, setNewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const url = savedUrl ?? newUrl;

  function save() {
    setError(null);
    startSaving(async () => {
      try {
        const result = await saveToNotionAction(articleId);
        if (result.ok) setNewUrl(result.url);
        else setError(result.error);
      } catch (cause) {
        console.error(cause);
        setError("서버와 연결하지 못했어요. 다시 시도해 주세요.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        {url ? (
          <>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`노션에서 열기: ${title}`}
              className="rounded text-sm text-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              노션에서 열기 ↗
            </a>
            <button
              type="button"
              disabled
              className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-success"
            >
              ✓ 저장됨
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={save}
            disabled={isSaving || !isReady}
            title={isReady ? undefined : "번역·요약이 끝나면 저장할 수 있어요."}
            className={`${dialogButton.secondary} gap-2`}
          >
            {isSaving && (
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
            )}
            {isSaving ? "저장 중…" : "뉴스 저장"}
          </button>
        )}
      </div>
      {error && !url && (
        <p role="alert" className="text-right text-xs break-keep text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
