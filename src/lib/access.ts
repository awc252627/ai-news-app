export type Access = "signed-out" | "forbidden" | "allowed";

// 허용 ID가 설정되지 않았으면 아무도 통과시키지 않는다.
export function checkAccess(
  userId: string | null | undefined,
  allowedUserId: string | undefined,
): Access {
  if (!userId) return "signed-out";
  return userId === allowedUserId ? "allowed" : "forbidden";
}
