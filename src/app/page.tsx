import { SignOutButton, UserButton } from "@clerk/nextjs";
import { Suspense } from "react";
import { SignInGate } from "@/components/sign-in-gate";
import { getAccess } from "@/lib/auth";

export default function Home() {
  return (
    <Suspense fallback={<p className="p-8 text-center">확인하는 중…</p>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const { access, userId } = await getAccess();

  if (access === "signed-out") return <SignInGate />;

  if (access === "forbidden") {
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

  return (
    <>
      <header className="flex items-center justify-between p-4">
        <h1 className="text-xl font-semibold">AI 뉴스</h1>
        <UserButton />
      </header>
      <main className="flex-1 p-4">아직 가져온 뉴스가 없습니다.</main>
    </>
  );
}
