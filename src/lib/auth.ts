import { auth } from "@clerk/nextjs/server";
import { checkAccess } from "./access";

// 화면, Route Handler, Server Action은 데이터를 다루기 전에 이 함수로 확인한다.
export async function getAccess() {
  const { userId } = await auth();
  return {
    access: checkAccess(userId, process.env.ALLOWED_CLERK_USER_ID),
    userId,
  };
}

// Server Action은 직접 POST로도 호출된다. 거부해야 하면 이유를 돌려준다.
export async function denyReason(): Promise<string | null> {
  const { access } = await getAccess();
  if (access === "allowed") return null;
  return access === "signed-out"
    ? "로그인이 필요해요."
    : "이 계정은 사용할 수 없어요.";
}
