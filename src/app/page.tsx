import { UserButton } from "@clerk/nextjs";
import { Suspense } from "react";
import { ForbiddenNotice } from "@/components/forbidden-notice";
import { SignInGate } from "@/components/sign-in-gate";
import { ThemeToggle } from "@/components/theme-toggle";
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

  if (access === "forbidden") return <ForbiddenNotice userId={userId} />;

  return (
    <>
      <header className="flex items-center justify-between p-4">
        <h1 className="text-xl font-semibold">AI 뉴스</h1>
        <div className="flex items-center gap-3">
          <UserButton />
          <ThemeToggle />
        </div>
      </header>
      <main className="flex-1 p-4">아직 가져온 뉴스가 없습니다.</main>
    </>
  );
}
