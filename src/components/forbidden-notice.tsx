import { SignOutButton } from "@clerk/nextjs";

// 로그인은 했지만 ALLOWED_CLERK_USER_ID와 다른 계정일 때 보여 준다.
export function ForbiddenNotice({ userId }: { userId: string | null }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold">접근할 수 없는 계정입니다</h1>
      <p>
        본인 계정이라면 아래 ID를 <code>.env.local</code>의{" "}
        <code>ALLOWED_CLERK_USER_ID</code>에 넣고 개발 서버를 다시 시작하세요.
      </p>
      <code className="select-all">{userId}</code>
      <SignOutButton>
        <button className="cursor-pointer underline">로그아웃</button>
      </SignOutButton>
    </main>
  );
}
