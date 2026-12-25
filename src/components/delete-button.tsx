"use client";

import { useState, useTransition } from "react";
import { deleteArticleAction } from "@/app/dashboard/article-actions";

// 카드 오른쪽 상단의 X 버튼. 삭제에 성공하면 화면이 갱신되며 카드가 사라진다.
export function DeleteButton({
  articleId,
  title,
}: {
  articleId: number;
  title: string;
}) {
  const [isDeleting, startDeleting] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function remove() {
    setError(null);
    startDeleting(async () => {
      try {
        const result = await deleteArticleAction(articleId);
        if (!result.ok) setError(result.error);
      } catch (cause) {
        console.error(cause);
        setError("서버와 연결하지 못했어요. 다시 시도해 주세요.");
      }
    });
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={remove}
        disabled={isDeleting}
        aria-label={`뉴스 삭제: ${title}`}
        title="삭제"
        className="-my-2 -mr-2 flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-stone-100 hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 dark:hover:bg-stone-800"
      >
        {isDeleting ? (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        )}
      </button>
      {error && (
        <p
          role="alert"
          className="absolute top-full right-0 z-1 mt-2 w-max max-w-56 rounded-lg border border-border bg-surface px-3 py-2 text-right text-xs break-keep text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}
