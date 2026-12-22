import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL이 설정되어 있지 않다. .env.local을 확인한다.");
}

// HTTP 방식 드라이버: 요청마다 연결을 맺지 않아 서버리스 환경에 맞다.
// 여러 쿼리를 원자적으로 실행해야 하면 db.batch()를 쓴다.
export const db = drizzle(neon(databaseUrl));
