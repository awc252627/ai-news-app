import { redirect } from "next/navigation";

// 주 화면은 /dashboard다. 로그인·접근 확인은 그 화면에서 한다.
export default function Home() {
  redirect("/dashboard");
}
