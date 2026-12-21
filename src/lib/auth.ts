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
