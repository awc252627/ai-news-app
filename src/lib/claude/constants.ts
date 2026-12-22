// 화면(클라이언트)과 서버가 함께 쓰는 값. 서버 전용 코드를 가져오지 않는다.

// Server Action 한 번에 처리하는 기사 수. 묶음 안의 기사는 동시에 호출한다.
export const BATCH_SIZE = 3;

// 클라이언트가 보낸 ID 묶음의 형식 확인.
export function isBatchOfIds(ids: unknown, max: number): ids is number[] {
  return (
    Array.isArray(ids) &&
    ids.length > 0 &&
    ids.length <= max &&
    ids.every((id) => Number.isSafeInteger(id) && id > 0)
  );
}
