# AI 뉴스 수집기

해외 AI 뉴스를 필요할 때 RSS로 가져와, Claude가 한국어로 번역·요약·분류한 카드로 보여 주고, 남길 뉴스를 노션에 저장하는 개인용 웹 앱입니다.

## 주요 기능

- **뉴스 가져오기:** 버튼을 누르면 지난 24시간 안에 게시된 기사를 수집합니다. 자동·예약 수집은 없습니다.
- **번역·요약·분류:** 한국어 제목과 1~3줄 요약을 만들고 카테고리를 하나 붙입니다. 요약은 RSS에 담긴 내용만 쓰며 원문 페이지는 읽지 않습니다.
- **카테고리 관리:** 카테고리를 추가·수정·삭제할 수 있고, 설명이 Claude의 분류 기준이 됩니다. 변경 내용은 새 기사에 적용되며, 기존 기사는 '전체 재분류'를 눌러야 다시 분류됩니다.
- **노션 저장:** 카드의 '뉴스 저장' 버튼으로 저장합니다. 원문 URL이 같은 페이지는 다시 만들지 않습니다.
- **접근 제한:** 지정한 Clerk 계정 하나만 사용할 수 있습니다.

## 뉴스 소스

| 출처 | 형식 |
|---|---|
| [TechCrunch AI](https://techcrunch.com/category/artificial-intelligence/feed/) | RSS 2.0 |
| [The Verge AI](https://www.theverge.com/rss/ai-artificial-intelligence/index.xml) | Atom |

한쪽 피드가 실패해도 다른 쪽은 처리합니다. 번역·요약에 실패한 기사는 다음 수집 때 다시 시도합니다.

## 기술 스택

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Clerk · Neon (Postgres) · Drizzle ORM · Claude API (`claude-haiku-5-5`) · Notion REST API · Vitest

## 시작하기

### 1. 준비물

- Node.js 22.12 이상
- [Clerk](https://clerk.com) 애플리케이션 키
- [Neon](https://neon.com) 데이터베이스 연결 문자열
- [Claude API](https://platform.claude.com) 키
- 노션 내부 연결의 API 토큰과 저장할 데이터베이스

### 2. 노션 데이터베이스 만들기

아래 속성을 **이름과 유형 그대로** 만듭니다.

| 속성 이름 | 유형 |
|---|---|
| 제목 | 제목 |
| 요약 | 텍스트 |
| 카테고리 | 선택 |
| 출처 | 선택 |
| 게시일 | 날짜 |
| 원문 URL | URL |

그런 다음 데이터베이스에 내부 연결을 추가합니다. 연결에는 콘텐츠 읽기와 삽입 권한이 필요합니다. 속성 이름을 바꾸려면 [src/lib/notion/page.ts](src/lib/notion/page.ts)의 `PROPERTY`도 함께 바꿔야 합니다.

### 3. 설치와 환경 변수

```bash
npm install
cp .env.example .env.local
```

`.env.local`에 값을 채웁니다.

| 변수 | 설명 |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk 공개 키 |
| `CLERK_SECRET_KEY` | Clerk 비밀 키 |
| `ALLOWED_CLERK_USER_ID` | 접근을 허용할 본인 계정의 사용자 ID |
| `DATABASE_URL` | Neon 연결 문자열 |
| `ANTHROPIC_API_KEY` | Claude API 키 |
| `NOTION_TOKEN` | 노션 내부 연결의 API 토큰 |
| `NOTION_DATABASE_ID` | 저장할 데이터베이스의 ID 또는 링크 |

`.env.example`의 `APP_URL`은 현재 코드에서 쓰지 않습니다.

### 4. 데이터베이스 준비

```bash
npm run db:migrate
```

테이블을 만들고 기본 카테고리(모델·연구, 제품·서비스, 기업·투자, 정책·규제, 반도체·인프라, 기타)를 등록합니다.

### 5. 실행

```bash
npm run dev
```

<http://localhost:3000/dashboard>를 엽니다.

`ALLOWED_CLERK_USER_ID`를 아직 모른다면 비워 둔 채 로그인하세요. 차단 안내 화면에 내 사용자 ID가 표시됩니다. 그 값을 `.env.local`에 넣고 개발 서버를 다시 시작하면 됩니다.

## 사용 방법

1. '뉴스 가져오기'를 누릅니다.
2. 번역·요약이 끝난 카드를 카테고리별로 골라 봅니다.
3. 남길 뉴스에서 '뉴스 저장'을 누릅니다. 저장한 카드에는 노션 링크가 표시됩니다.

## 명령어

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm start` | 빌드한 앱 실행 |
| `npm run lint` | ESLint 검사 |
| `npm run typecheck` | 타입 검사 |
| `npm test` | 테스트 실행 |
| `npm run db:generate` | 스키마에서 마이그레이션 생성 |
| `npm run db:migrate` | 마이그레이션 적용 |

## 프로젝트 구조

```
src/
├── app/            화면과 Server Action
├── components/     UI 컴포넌트
├── db/             Drizzle 스키마와 DB 연결
├── lib/
│   ├── rss/        피드 수집과 파싱
│   ├── claude/     번역·요약·분류
│   ├── categories/ 카테고리 저장과 검증
│   └── notion/     노션 저장
└── proxy.ts        API 접근 제한
drizzle/            마이그레이션
```

## 제한 사항

- 사용자 1명을 전제로 하며, 배포 설정은 다루지 않았습니다. 로컬 실행을 기준으로 합니다.
- TechCrunch는 발췌문이 짧아 요약이 간단할 수 있습니다.
- 루트 경로(`/`)는 아직 임시 화면입니다. `/dashboard`를 사용하세요.

## 문서

- [PRD.md](PRD.md): 요구사항과 설계
- [ui.md](ui.md): UI 스타일 가이드

## 사용한 플러그인

- Frontend Design: UI 디자인 품질 향상
- commit-commands: 깃 워크플로 자동화
