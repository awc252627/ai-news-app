import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { checkAccess } from "@/lib/access";

export default clerkMiddleware(async (auth, request) => {
  const { pathname } = request.nextUrl;
  // 화면은 각 페이지가 로그인 모달이나 차단 안내를 그린다. API는 여기서 먼저 막는다.
  if (!/^\/(api|trpc)(\/|$)/.test(pathname)) return;

  const { userId } = await auth();
  const access = checkAccess(userId, process.env.ALLOWED_CLERK_USER_ID);
  if (access === "allowed") return;

  const status = access === "signed-out" ? 401 : 403;
  return NextResponse.json({ error: access }, { status });
});

export const config = {
  matcher: [
    // 정적 파일과 Next.js 내부 경로를 뺀 모든 요청
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/:path*",
  ],
};
