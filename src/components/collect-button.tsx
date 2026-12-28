"use client";

import { createContext, type ReactNode, use, useRef, useState } from "react";
import {
  collectNewsAction,
  type CollectResult,
  processArticlesAction,
} from "@/app/dashboard/actions";
import {
  listReclassifyIdsAction,
  reclassifyArticlesAction,
} from "@/app/dashboard/category-actions";
import { BATCH_SIZE } from "@/lib/claude/constants";
import { Dialog, dialogButton } from "./dialog";

type Summary = Extract<CollectResult, { ok: true }>["summary"];

type CollectState = {
  isRunning: boolean;
  job: "collect" | "reclassify";
  summary: Summary | null;
  // 번역·요약 진행 상황
  total: number;
  done: number;
  failed: number;
  error: string | null;
};

const idle: CollectState = {
  isRunning: false,
  job: "collect",
  summary: null,
  total: 0,
  done: 0,
  failed: 0,
  error: null,
};

const CollectContext = createContext<{
  state: CollectState;
  collect: () => void;
  reclassify: () => void;
  close: () => void;
} | null>(null);

function useCollect() {
  const context = use(CollectContext);
  if (!context) throw new Error("CollectProvider 안에서만 쓸 수 있다.");
  return context;
}

// 버튼이 여러 곳에 있고 화면이 갱신되며 사라지기도 해서, 진행 상태는 여기 한 곳에 둔다.
export function CollectProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CollectState>(idle);
  const running = useRef(false);

  const update = (patch: Partial<CollectState>) =>
    setState((previous) => ({ ...previous, ...patch }));

  // 가져오기와 재분류는 한 번에 하나만 실행한다.
  // useTransition을 쓰지 않는다. 전체 과정을 하나의 transition으로 묶으면
  // 묶음마다 갱신되는 카드가 끝날 때까지 화면에 반영되지 않는다.
  async function run(job: CollectState["job"], work: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setState({ ...idle, job, isRunning: true });
    try {
      await work();
    } catch (error) {
      console.error(error);
      update({ error: "서버와 연결하지 못했어요. 다시 시도해 주세요." });
    } finally {
      running.current = false;
      update({ isRunning: false });
    }
  }

  async function inBatches(
    ids: number[],
    action: typeof processArticlesAction,
  ) {
    update({ total: ids.length });
    let done = 0;
    let failed = 0;
    for (let i = 0; i < ids.length; i += BATCH_SIZE) {
      const result = await action(ids.slice(i, i + BATCH_SIZE));
      if (!result.ok) return update({ error: result.error });
      done += result.outcome.done;
      failed += result.outcome.failed;
      update({ done, failed });
      if (result.outcome.fatalError) {
        return update({ error: result.outcome.fatalError });
      }
    }
  }

  const collect = () =>
    run("collect", async () => {
      const collected = await collectNewsAction();
      if (!collected.ok) return update({ error: collected.error });
      update({ summary: collected.summary });
      await inBatches(collected.summary.pendingIds, processArticlesAction);
    });

  const reclassify = () =>
    run("reclassify", async () => {
      const listed = await listReclassifyIdsAction();
      if (!listed.ok) return update({ error: listed.error });
      await inBatches(listed.ids, reclassifyArticlesAction);
    });

  return (
    <CollectContext
      value={{ state, collect, reclassify, close: () => setState(idle) }}
    >
      {children}
    </CollectContext>
  );
}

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
  const { state, collect } = useCollect();
  const isCollecting = state.isRunning && state.job === "collect";

  return (
    <button
      type="button"
      onClick={collect}
      disabled={state.isRunning}
      className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-indigo-600 dark:hover:bg-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
    >
      {isCollecting && <Spinner />}
      {isCollecting ? "가져오는 중…" : "뉴스 가져오기"}
    </button>
  );
}

// ui.md 3.2 수집 상태 줄. 헤더 아래에 고정해 보여 준다.
export function CollectStatus() {
  const { state, close } = useCollect();
  const { isRunning, job, summary, total, done, failed, error } = state;
  const isReclassify = job === "reclassify";
  // 재분류는 끝난 뒤에도 결과(0건 포함)를 알려 준다.
  if (!isRunning && !summary && !error && !isReclassify) return null;

  const failedFeeds = summary?.perSource.filter((s) => s.error) ?? [];

  return (
    <div className="absolute inset-x-4 top-full mx-auto mt-2 flex max-w-md items-start justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm shadow-sm">
      <div role="status" className="min-w-0 flex-1 space-y-1">
        {summary && (
          <p>
            {summary.totalInserted > 0
              ? `새 기사 ${summary.totalInserted}건을 가져왔어요.`
              : "새로 가져올 기사가 없어요."}
          </p>
        )}
        {failedFeeds.map((s) => (
          <p key={s.source} className="text-danger">
            {s.label} 실패: {s.error}. 다음에 다시 시도해요.
          </p>
        ))}
        {isRunning ? (
          <p className="flex items-center gap-2">
            <Spinner />
            {isReclassify
              ? `${done + failed} / ${total}건 다시 분류 중`
              : summary
                ? `${done + failed} / ${total}건 처리 중`
                : "지난 24시간 뉴스를 가져오고 있어요…"}
          </p>
        ) : isReclassify ? (
          !error && <p>{done}건을 다시 분류했어요.</p>
        ) : (
          total > 0 && <p>{done}건을 번역·요약했어요.</p>
        )}
        {failed > 0 && (
          <p className="text-danger">{failed}건 실패,{" "}
            {isReclassify ? "기존 분류를 유지했어요." : "다음에 다시 시도해요."}</p>
        )}
        {error && <p className="text-danger">{error}</p>}
      </div>
      {!isRunning && (
        <button
          type="button"
          onClick={close}
          aria-label="알림 닫기"
          className="shrink-0 rounded text-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          ✕
        </button>
      )}
    </div>
  );
}

// 기존 기사의 분류를 바꾸는 작업이라 확인을 받는다.
export function ReclassifyButton() {
  const { state, reclassify } = useCollect();
  const [isOpen, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={state.isRunning}
        className={`${dialogButton.secondary} ml-auto gap-2`}
      >
        {state.isRunning && state.job === "reclassify" && <Spinner />}
        전체 재분류
      </button>
      {isOpen && (
        <Dialog ref={dialog} title="전체 재분류" onClose={() => setOpen(false)}>
          <p className="mt-4 text-sm break-keep">
            저장된 모든 기사를 지금 카테고리 기준으로 다시 분류해요. 번역과 요약은
            그대로예요. 기사 수만큼 Claude를 호출해요.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => dialog.current?.close()}
              className={dialogButton.secondary}
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                dialog.current?.close();
                reclassify();
              }}
              className={dialogButton.primary}
            >
              다시 분류
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
