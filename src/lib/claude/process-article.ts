import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import {
  buildArticleMessage,
  buildClassifyPrompt,
  buildSystemPrompt,
  type PromptArticle,
  type PromptCategory,
} from "./prompt";
import {
  type ArticleResult,
  articleOutputSchema,
  categoryOutputSchema,
  checkCategoryId,
  toArticleResult,
} from "./schema";

export const MODEL = "claude-haiku-5-5";
// 생각(thinking) 토큰도 여기에 포함되므로 답 길이보다 넉넉하게 둔다.
const MAX_TOKENS = 4000;

// 기사 1건당 호출 1번으로 번역·요약·분류를 함께 처리한다. 실패하면 예외를 던진다.
export async function processArticle(
  client: Anthropic,
  article: PromptArticle,
  categories: PromptCategory[],
): Promise<ArticleResult> {
  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: buildSystemPrompt(categories),
    messages: [{ role: "user", content: buildArticleMessage(article) }],
    output_config: {
      effort: "low",
      format: zodOutputFormat(articleOutputSchema),
    },
  });

  // refusal, max_tokens 등은 결과를 쓰지 않는다.
  if (response.stop_reason !== "end_turn" || !response.parsed_output) {
    throw new Error(`쓸 수 있는 응답이 없다: ${response.stop_reason}`);
  }

  return toArticleResult(
    response.parsed_output,
    new Set(categories.map((category) => category.id)),
  );
}

// 분류만 다시 한다. 번역·요약은 만들지 않는다.
export async function classifyArticle(
  client: Anthropic,
  article: PromptArticle,
  categories: PromptCategory[],
): Promise<number | null> {
  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: buildClassifyPrompt(categories),
    messages: [{ role: "user", content: buildArticleMessage(article) }],
    output_config: {
      effort: "low",
      format: zodOutputFormat(categoryOutputSchema),
    },
  });

  if (response.stop_reason !== "end_turn" || !response.parsed_output) {
    throw new Error(`쓸 수 있는 응답이 없다: ${response.stop_reason}`);
  }

  return checkCategoryId(
    response.parsed_output.categoryId,
    new Set(categories.map((category) => category.id)),
  );
}
