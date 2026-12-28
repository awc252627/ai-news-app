# UI 가이드: AI 뉴스 수집기

앱 이름은 **AI 뉴스 수집기**다. 이 문서는 화면을 만들 때 따르는 스타일 기준이다. 기능 요구사항은 `PRD.md`를 따른다.

- 스타일링은 Tailwind CSS 4 유틸리티 클래스로 한다. 별도 CSS 파일에 컴포넌트 스타일을 쓰지 않는다.
- 색·글꼴 같은 공통 값은 `src/app/globals.css`의 `@theme`에 토큰으로 정의하고, 컴포넌트에서는 토큰 이름(`bg-surface`, `text-muted` 등)으로 쓴다.
- 현재 앱 코드는 아직 없다. 아래 내용은 구현 5~6단계(카드 목록·필터, 카테고리 관리)의 기준이다.

## 1. 디자인 원칙

1. **읽기가 먼저다.** 한국어 제목과 요약이 가장 눈에 띄어야 한다. 장식은 최소로 한다.
2. **한 화면에 한 가지 강조.** 가장 강한 색(액센트)은 '뉴스 가져오기' 버튼과 선택된 카테고리에만 쓴다.
3. **여백으로 구분한다.** 테두리와 그림자를 겹쳐 쓰지 않는다. 카드는 얇은 테두리만 쓰고, 그림자는 마우스를 올렸을 때만 준다.
4. **상태는 말로도 알린다.** 색만으로 상태를 전달하지 않는다(저장됨, 실패 등은 글자나 아이콘을 함께 쓴다).

## 2. 디자인 토큰

`globals.css`의 `@theme`에 아래 값을 정의한다. 다크 모드는 `<html class="dark">`일 때(`:root.dark`) 같은 이름의 변수 값만 바꾼다. Tailwind의 `dark:` 변형도 `@custom-variant`로 같은 클래스를 따른다. 클래스는 헤더 오른쪽 끝의 토글 버튼(`src/components/theme-toggle.tsx`)이 바꾸고 선택은 `localStorage`에 남긴다. 저장된 선택이 없으면 처음에는 시스템 설정을 따른다.

### 색

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| `background` | `#fafaf9` | `#0c0a09` | 페이지 배경 |
| `surface` | `#ffffff` | `#1c1917` | 카드, 헤더, 입력창 |
| `foreground` | `#1c1917` | `#fafaf9` | 본문, 제목 |
| `muted` | `#57534e` | `#d6d3d1` | 요약, 보조 텍스트 |
| `subtle` | `#78716c` | `#a8a29e` | 출처, 날짜, 플레이스홀더 |
| `border` | `#e7e5e4` | `#292524` | 카드·칩·입력창 테두리 |
| `accent` | `#4f46e5` | `#818cf8` | 주요 버튼, 선택된 카테고리, 포커스 링 |
| `accent-foreground` | `#ffffff` | `#1e1b4b` | 액센트 배경 위의 글자 |
| `success` | `#15803d` | `#4ade80` | '저장됨' |
| `danger` | `#b91c1c` | `#f87171` | 실패, 삭제 |

- 본문 글자와 배경의 대비는 4.5:1 이상을 유지한다. `subtle`은 게시일·플레이스홀더 같은 보조 정보에만 쓴다.
- 중립색은 Tailwind의 `stone` 계열을 기준으로 하고, 액센트는 `indigo` 계열이다.

### 글꼴

- 한글이 깨끗하게 나오도록 한글 글꼴을 앞에 둔다. 현재 `body`에 `Arial`이 지정되어 있는데, 구현할 때 아래 스택으로 바꾼다.

```css
--font-sans: "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont,
  "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif;
```

- `Geist`는 한글 글리프가 없으므로 영문·숫자 보조용으로만 남기거나 제거한다.
- 본문 `line-height`는 한글 가독성을 위해 넉넉하게 둔다(`leading-relaxed`, 1.625).
- 한국어 제목과 요약에는 `break-keep`을 써서 단어 중간에서 줄이 바뀌지 않게 한다.

### 글자 크기

| 용도 | 클래스 |
|---|---|
| 앱 이름 | `text-lg font-semibold tracking-tight` |
| 카드 제목 | `text-[19px] leading-[1.45] font-bold tracking-[-0.01em]` |
| 카드 요약 | `text-[15px] leading-[1.7] text-muted` |
| 카테고리 칩, 버튼 | `text-sm font-medium` |
| 출처 / 날짜 | `text-xs font-semibold text-foreground` / `text-xs text-subtle` |

### 모서리와 간격

- 카드 `rounded-xl`, 버튼 `rounded-lg`, 칩 `rounded-full`.
- 간격은 4의 배수(`gap-2`, `gap-4`, `p-5`, `p-6`)만 쓴다.
- 카드 안쪽 여백은 `p-6`, 카드 사이 간격은 `gap-4`.

## 3. 화면 구조

메인 화면(대시보드)은 위에서 아래로 세 영역이다.

```
┌──────────────────────────────────────────────────┐
│ AI 뉴스 수집기              [뉴스 가져오기] [설정] [계정] │  ← 헤더
├──────────────────────────────────────────────────┤
│ (수집 진행 상황 / 실패 알림 — 필요할 때만)               │
│                                                  │
│ [전체] [모델·연구] [제품·서비스] … [미분류] [＋ 카테고리 추가] │  ← 카테고리 줄
│                                                  │
│ ┌────────┐ ┌────────┐ ┌────────┐                 │
│ │  카드   │ │  카드   │ │  카드   │                 │  ← 뉴스 카드 목록
│ └────────┘ └────────┘ └────────┘                 │
└──────────────────────────────────────────────────┘
```

- 콘텐츠 폭은 `mx-auto max-w-6xl px-4 sm:px-6`으로 제한한다.
- 페이지 배경은 `bg-background`, 헤더는 `bg-surface`에 아래쪽 테두리만 둔다.

### 3.1 헤더

- `sticky top-0 z-10 border-b border-border bg-surface/90 backdrop-blur`.
- 높이 `h-14`, 좌우 양끝 정렬(`flex items-center justify-between`).
- 왼쪽: 앱 이름 **AI 뉴스 수집기**.
- 오른쪽: '뉴스 가져오기'(주요 버튼) → '설정'(보조 버튼) → Clerk `UserButton`.
- 모바일(`sm` 미만)에서는 '설정'을 아이콘만 표시한다.

### 3.2 수집 상태 줄

- 평소에는 렌더링하지 않는다. 수집 중이거나 끝난 직후에만 카테고리 줄 위에 나타난다.
- 진행 중: `rounded-lg border border-border bg-surface px-4 py-3 text-sm`, 스피너와 "3 / 12건 처리 중".
- 완료: "새 기사 12건을 가져왔어요." 실패가 있으면 `text-danger`로 "2건 실패, 다음에 다시 시도해요."를 덧붙인다.
- 상태 문구는 `role="status"`로 두어 스크린 리더가 읽게 한다.

### 전체 뉴스 수 배지

본문 맨 위(카테고리 줄 위)에 "총 20개의 뉴스"를 표시한다. 검색·카테고리 선택과 상관없이 전체 건수다. 모양은 카드의 카테고리 배지와 같고, 아래 간격은 `mb-4`.

### 3.3 카테고리 줄

카드 목록 바로 위에 둔다. 필터와 카테고리 추가를 한 줄에 묶는다.

- 순서: **전체** → 각 카테고리 → **미분류** → **＋ 카테고리 추가**(맨 끝).
- 컨테이너: `flex flex-wrap items-center gap-2`. 모바일에서 칩이 많으면 줄바꿈하지 않고 `overflow-x-auto flex-nowrap`으로 가로 스크롤해도 된다(둘 중 하나로 통일).
- 카테고리 줄과 카드 목록 사이 간격은 `mb-6`.

**카테고리 칩**

| 상태 | 클래스 |
|---|---|
| 기본 | `rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium text-muted hover:border-stone-300 hover:text-foreground` |
| 선택됨 | `rounded-full border border-accent bg-accent px-3.5 py-1.5 text-sm font-medium text-accent-foreground` |

- 선택된 칩에는 `aria-pressed="true"`를 단다. 칩 안에 기사 수를 작게(`text-xs opacity-70`) 보여 줘도 된다.
- 칩을 길게 누르거나 칩 옆 `⋯` 메뉴로 수정·삭제에 들어간다(PRD 6.5). 삭제 전에는 "이 카테고리의 기사는 미분류가 돼요."를 확인창에 적는다.

**＋ 카테고리 추가 버튼**

- 항상 줄의 맨 끝에 둔다.
- 칩과 구분되도록 점선 테두리를 쓴다: `rounded-full border border-dashed border-stone-300 px-3.5 py-1.5 text-sm font-medium text-subtle hover:border-accent hover:text-accent`.
- 누르면 이름과 설명(분류 기준)을 입력하는 작은 다이얼로그를 연다. 설명 입력칸 아래에 "Claude가 기사를 분류할 때 이 설명을 기준으로 삼아요."라고 안내한다.

### 3.4 뉴스 카드 목록

- **검색 줄**: 카테고리 줄과 카드 그리드 사이에 `mb-6`으로 둔다. 입력창(`h-9 flex-1`)과 '검색' 보조 버튼을 한 줄에 놓고, 버튼 클릭과 `Enter`로 검색한다. 검색 중에는 아래에 "‘검색어’ 검색 결과 · 검색 해제"를 보여 준다. 결과가 없으면 "검색 결과가 없어요."와 '검색 해제' 링크를 놓는다.
- 그리드: `grid gap-4 sm:grid-cols-2 lg:grid-cols-3`. 카드는 최신순.
- 기사별 이미지가 없으므로(PRD 4장) 이미지 영역은 두지 않는다. 글자만으로 완결된 카드로 만든다.
- 목록이 비어 있으면 아래 '빈 상태'를 보여 준다.

## 4. 뉴스 카드

구조는 위에서 아래로: 메타 줄 → 제목 → 요약 → 하단 동작.

```
TechCrunch · 2시간 전           [모델·연구] ✕
OpenAI, 새 추론 모델 공개
요약 1~3줄 …
─────────────────────────────────
원문 보기 ↗                   [뉴스 저장]
```

- 컨테이너: `flex flex-col rounded-xl border border-border bg-surface p-6`.
- **hover**: 2px 떠오르고(`-translate-y-0.5`) 테두리가 진해지며 옅은 그림자가 생긴다. `motion-reduce`에서는 움직이지 않는다.
- **메타 줄**: 왼쪽에 출처(진하게)와 게시일(옅게)을 간격으로 구분해, 오른쪽에 카테고리 배지와 삭제(✕) 버튼. 게시일은 상대 시간("2시간 전")을 쓰고 `<time dateTime>`에 정확한 값을 넣는다.
- **삭제 버튼**: 카드 오른쪽 상단의 아이콘 버튼(`size-9`, `text-subtle hover:text-danger`, `aria-label` 필수). 확인창 없이 바로 삭제하고, 삭제 중에는 스피너, 실패하면 버튼 아래에 `text-xs text-danger`로 이유를 보여 준다.
- **카테고리 배지**: `rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-muted`(다크에서는 `dark:bg-stone-800`). 미분류는 같은 모양에 글자만 "미분류".
- **제목**: 한국어 제목, `mt-4` + 2장의 카드 제목 스타일 + `break-keep`. 3줄까지(`line-clamp-3`). 원문을 새 탭으로 여는 링크이며 hover 때 액센트 밑줄을 보여 준다.
- **요약**: `mt-4`. 문장(저장된 한 줄)마다 짧은 선 머리표를 단 목록으로 보여 준다(`space-y-2`). 최대 3문장이므로 자르지 않는다.
- **하단 동작**: `mt-auto flex items-center justify-between border-t border-border pt-4`. 요약 길이가 달라도 하단이 카드 아래에 붙도록 카드 본문에 `flex-1`을 둔다.
  - 왼쪽: '원문 보기 ↗' 링크(`text-sm font-medium text-muted hover:text-foreground`), `target="_blank" rel="noopener noreferrer"`.
  - 오른쪽: '뉴스 저장' 버튼(보조 버튼).

**저장 상태**

| 상태 | 표시 |
|---|---|
| 저장 전 | '뉴스 저장' 보조 버튼. 번역·요약 전 기사는 `disabled` |
| 저장 중 | 같은 버튼을 `disabled`로 두고 스피너와 "저장 중…" |
| 저장됨 | `disabled` 버튼 "✓ 저장됨"(`text-success`)과 노션 링크("노션에서 열기 ↗") |
| 실패 | 버튼은 그대로 두고 아래에 `text-xs text-danger`로 이유 |

## 5. 버튼

| 종류 | 용도 | 클래스 |
|---|---|---|
| 주요 | 뉴스 가져오기 | `inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-indigo-600 disabled:opacity-50` |
| 보조 | 뉴스 저장, 설정, 취소 | `inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-foreground hover:bg-stone-50 disabled:opacity-50` |
| 위험 | 카테고리 삭제 확정 | `inline-flex h-9 items-center rounded-lg bg-danger px-4 text-sm font-medium text-white hover:opacity-90` |

- 모든 버튼에 포커스 링: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`.
- 작업 중에는 `disabled`로 두고 스피너를 앞에 붙여 두 번 누르는 것을 막는다. 가져오기 중에는 '뉴스 가져오기'를 비활성화한다.
- 터치 대상이 너무 작아지지 않도록 모바일에서도 높이 `h-9`(36px) 이상을 유지한다.

## 6. 빈 상태와 로딩

- **처음 실행(기사 0건)**: 목록 자리에 가운데 정렬로 "아직 가져온 뉴스가 없어요."와 '뉴스 가져오기' 버튼을 놓는다.
- **선택한 카테고리에 기사가 없음**: "이 카테고리에는 기사가 없어요." 한 줄과 '전체 보기' 링크.
- **로딩**: 카드 모양의 스켈레톤(`animate-pulse`, `bg-stone-200 dark:bg-stone-800`)을 6개 보여 준다. 스켈레톤은 `<Suspense fallback>`에 둔다(`cacheComponents`가 켜져 있어 DB를 읽는 목록은 `<Suspense>` 안에 있어야 한다).
- **오류**: 빨간 배경을 크게 깔지 않고 `text-danger` 문구와 '다시 시도' 버튼으로 알린다.

## 7. 반응형

| 화면 | 카드 열 | 비고 |
|---|---|---|
| 모바일(기본) | 1열 | 카테고리 줄 가로 스크롤 또는 줄바꿈, '설정'은 아이콘만 |
| `sm` (640px~) | 2열 | |
| `lg` (1024px~) | 3열 | 콘텐츠 최대 폭 `max-w-6xl` |

- 모바일 우선으로 작성하고(`sm:`, `lg:`는 넓은 화면 확장용), 가로 스크롤이 페이지 전체에 생기지 않게 한다.

## 8. 접근성

- 카테고리 칩 묶음은 `role="group"`과 `aria-label="카테고리 필터"`를 단다.
- 아이콘만 있는 버튼에는 `aria-label`을 단다.
- 키보드로 모든 칩·버튼·링크에 접근할 수 있어야 하고, 포커스 링을 지우지 않는다.
- 다이얼로그는 열릴 때 첫 입력칸으로 포커스를 옮기고, `Esc`로 닫으며, 닫으면 연 버튼으로 포커스를 돌려준다.
- 움직임이 있는 요소(스피너 제외)에는 `motion-reduce:transition-none`을 쓴다.

## 9. 하지 않을 것

- 기사 이미지·썸네일 영역 (RSS에 이미지가 없다).
- 액센트 색을 장식용으로 여러 곳에 쓰기.
- 카드마다 다른 색을 주는 카테고리 색상 구분(칩 수가 늘면 산만해진다). 카테고리는 글자로 구분한다.
- 무한 스크롤, 자동 새로고침 (자동 수집이 없는 앱이다).
