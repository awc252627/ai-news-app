export const NAME_MAX = 20;
export const DESCRIPTION_MAX = 300;

// 필터 칩의 고정 항목과 헷갈리는 이름은 쓰지 않는다.
const RESERVED_NAMES = ["전체", "미분류"];

export type CategoryInput = { name: string; description: string };

export type ParsedCategory =
  | { ok: true; value: CategoryInput }
  | { ok: false; error: string };

// Server Action의 인자는 클라이언트가 보낸 값이라 형식부터 확인한다.
export function parseCategoryInput(input: unknown): ParsedCategory {
  const { name, description } = (input ?? {}) as Partial<CategoryInput>;
  if (typeof name !== "string" || typeof description !== "string") {
    return { ok: false, error: "잘못된 요청이에요." };
  }

  const value = { name: name.trim(), description: description.trim() };
  if (!value.name) return { ok: false, error: "이름을 입력해 주세요." };
  if (value.name.length > NAME_MAX) {
    return { ok: false, error: `이름은 ${NAME_MAX}자까지 쓸 수 있어요.` };
  }
  if (RESERVED_NAMES.includes(value.name)) {
    return { ok: false, error: `'${value.name}'은(는) 쓸 수 없는 이름이에요.` };
  }
  if (!value.description) return { ok: false, error: "설명을 입력해 주세요." };
  if (value.description.length > DESCRIPTION_MAX) {
    return { ok: false, error: `설명은 ${DESCRIPTION_MAX}자까지 쓸 수 있어요.` };
  }
  return { ok: true, value };
}
