"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { dialogButton } from "./dialog";

// 서버에서 화면을 다시 읽는다. 읽는 동안은 비활성화해 두 번 누르는 것을 막는다.
export function RetryButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      disabled={isPending}
      className={dialogButton.secondary}
    >
      {isPending ? "다시 읽는 중…" : "다시 시도"}
    </button>
  );
}
