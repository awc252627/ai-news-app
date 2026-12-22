import Anthropic from "@anthropic-ai/sdk";

export type BatchOutcome = {
  done: number;
  failed: number;
  // 설정 문제라 계속해도 소용없는 오류. 있으면 호출한 쪽에서 전체를 중단한다.
  fatalError?: string;
};

function fatalMessage(error: unknown): string | null {
  if (
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError
  ) {
    return "Claude API 키를 확인해 주세요.";
  }
  if (error instanceof Anthropic.NotFoundError) {
    return "Claude 모델을 사용할 수 없어요.";
  }
  return null;
}

// 묶음 안의 기사를 동시에 처리한다. 한 건의 실패가 다른 건에 영향을 주지 않는다.
export async function runBatch<T extends { id: number }, R>(
  items: T[],
  handlers: {
    process: (item: T) => Promise<R>;
    saveDone: (id: number, result: R) => Promise<void>;
    saveFailed: (id: number) => Promise<void>;
  },
): Promise<BatchOutcome> {
  const outcome: BatchOutcome = { done: 0, failed: 0 };

  await Promise.all(
    items.map(async (item) => {
      try {
        await handlers.saveDone(item.id, await handlers.process(item));
        outcome.done += 1;
      } catch (error) {
        const fatal = fatalMessage(error);
        if (fatal) {
          // 기사 잘못이 아니므로 상태를 바꾸지 않는다.
          outcome.fatalError = fatal;
          return;
        }
        console.error(`기사 ${item.id} 처리 실패`, error);
        outcome.failed += 1;
        await handlers.saveFailed(item.id);
      }
    }),
  );

  return outcome;
}
