"use client";

import { SignInButton, useClerk } from "@clerk/nextjs";
import { useEffect } from "react";
import { ThemeToggle } from "./theme-toggle";

// 접속하면 로그인 모달을 바로 연다. 모달을 닫으면 버튼으로 다시 열 수 있다.
export function SignInGate() {
  const clerk = useClerk();

  useEffect(() => {
    if (clerk.loaded && !clerk.isSignedIn) clerk.openSignIn();
  }, [clerk, clerk.loaded]);

  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-6 p-8">
      <div className="absolute top-3 right-4">
        <ThemeToggle />
      </div>
      <h1 className="text-2xl font-semibold">AI 뉴스</h1>
      <p>로그인해야 이용할 수 있습니다.</p>
      <SignInButton mode="modal">
        <button className="cursor-pointer rounded-full bg-foreground px-6 py-3 font-medium text-background">
          로그인
        </button>
      </SignInButton>
    </main>
  );
}
