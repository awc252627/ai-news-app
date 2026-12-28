# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 현재 상태

개인용 AI 뉴스 수집 앱(RSS 수집 → Claude로 번역·요약·분류 → 노션 저장). 요구사항과 설계의 기준은 `PRD.md`(한국어)이며, 코드를 쓰기 전에 읽는다.

화면(UI)을 만들거나 고칠 때는 `ui.md`(Tailwind 기반 스타일 가이드: 디자인 토큰, 대시보드 구조, 카테고리 줄, 뉴스 카드)를 먼저 읽고 따른다.

PRD 9장의 구현 순서(로그인·접근 제한, DB 스키마와 기본 카테고리, RSS 수집, Claude 번역·요약·분류, 카드 목록·필터, 카테고리 관리·재분류, 노션 저장)는 코드로 구현되어 있다. PRD 10장의 완료 기준은 아직 체크되지 않았다.

- 주 화면은 `/dashboard`다. 루트(`/`, `src/app/page.tsx`)는 `/dashboard`로 리다이렉트한다.
- 데이터 변경은 Route Handler 없이 Server Action(`src/app/dashboard/*actions.ts`)으로 한다.
- UI 컴포넌트는 `src/components/`, DB 스키마는 `src/db/`, 로직은 `src/lib/`(`rss/`, `claude/`, `categories/`, `notion/`)에 있다.

## 명령어

```bash
npm run dev          # 개발 서버 (localhost:3000)
npm run build
npm run lint
npm run typecheck
npm test             # vitest run
npx vitest run src/path/to/file.test.ts   # 테스트 파일 하나
npx vitest run -t "테스트 이름"            # 이름으로 하나
npm run db:generate  # src/db/schema.ts → drizzle/ 마이그레이션 생성
npm run db:migrate   # DATABASE_URL에 적용
```

- 테스트는 `src/**/*.test.ts`만 수집하고 Node 환경에서 실행한다(`.tsx`와 DOM 테스트는 설정되어 있지 않다).
- 환경 변수 목록은 `.env.example`, 실제 값은 `.env.local`.

## Claude Code 명령

`.claude/commands/`에 있다.

- `/news-workflow [브랜치 이름]`: 새 기능 개발 흐름. main 확인 → 브랜치 생성 → 기술 스택·컨벤션 안내 → '완료'/'done' 입력 시 변경 파일 표시와 커밋 메시지 제안 → 병합 → 작업 요약. 커밋과 병합은 확인을 받은 뒤 하고, push는 요청할 때만 한다.
- `/new-branch <브랜치 이름>`: main으로 이동해 브랜치만 만든다.

## 아키텍처 (PRD 기준 설계)

- **수집 흐름:** '뉴스 가져오기' 버튼 → 두 RSS 피드를 각각 독립적으로 처리(한쪽 실패 허용) → `(source, guid)`로 중복 제거 → 새 기사만 Claude 호출 → `articles`에 상태와 함께 저장. 실패한 기사는 다음 실행 때 다시 시도한다. 자동·예약 수집은 없다.
- **Claude 호출:** 기사당 1회로 번역·요약·분류를 함께 처리한다. 모델은 `claude-haiku-5-5`, `effort: "low"`, `messages.parse` + `zodOutputFormat`. 요약 줄 수와 카테고리 ID는 서버에서 다시 검증하고, `stop_reason`이 `refusal`/`max_tokens`이면 실패로 처리한다. 요약 재료는 RSS 내용뿐이며 원문 페이지는 읽지 않는다.
- **카테고리:** DB의 `categories.description`이 분류 기준으로 프롬프트에 들어간다. 삭제하면 기사는 `categoryId = null`(미분류). 변경은 새 기사에만 적용되고, 기존 기사는 '전체 재분류'에서 재요약 없이 분류만 다시 한다.
- **노션 저장:** 앱 서버가 `NOTION_TOKEN`으로 Notion REST API를 직접 호출한다(MCP와 Claude를 쓰지 않음). 코드는 `src/lib/notion/`. 데이터베이스 속성 이름은 `page.ts`의 `PROPERTY`와 같아야 한다. 원문 URL 조회와 `notionPageUrl`로 중복 저장을 막는다. `notion_connection` 테이블은 쓰지 않는다.
- **접근 제한:** Clerk 로그인에 더해 `ALLOWED_CLERK_USER_ID`와 일치하는 계정만 모든 화면과 API를 통과시킨다.
- **피드 형식:** TechCrunch는 RSS 2.0, The Verge는 Atom이다(`src/lib/rss/feeds.ts`, PRD 4장).

## 이 Next.js 설정에서 주의할 점

- `next.config.ts`에 `cacheComponents: true`가 켜져 있다. 인증 정보나 DB처럼 요청 시점에 읽는 데이터는 `<Suspense>` 안에 두어야 하며, 아니면 빌드가 실패한다. `dynamic`, `revalidate` 같은 라우트 세그먼트 설정 대신 `use cache`를 쓴다. 관련 문서: `node_modules/next/dist/docs/app/getting-started/caching.md`, `app/guides/authentication-with-cache-components.md`.
- Middleware는 `proxy.ts`로 이름이 바뀌었다(이 프로젝트에서는 `src/proxy.ts`). Proxy의 검사만으로 접근 제한을 끝내지 말고 Route Handler와 Server Action에서도 확인한다.
- Tailwind CSS 4는 PostCSS가 아니라 `next.config.ts`의 Turbopack 로더(`@tailwindcss/turbopack`)로 처리한다.
