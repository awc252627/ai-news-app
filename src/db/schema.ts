import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

export const articleStatus = pgEnum("article_status", [
  "pending",
  "done",
  "failed",
]);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  // Claude의 분류 기준으로 프롬프트에 들어간다.
  description: text("description").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const articles = pgTable(
  "articles",
  {
    id: serial("id").primaryKey(),
    source: text("source").notNull(), // "techcrunch" | "theverge"
    guid: text("guid").notNull(),
    url: text("url").notNull(),
    titleOriginal: text("title_original").notNull(),
    excerpt: text("excerpt"),
    author: text("author"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    titleKo: text("title_ko"),
    summaryKo: text("summary_ko"),
    // 카테고리를 삭제하면 null(미분류)이 된다.
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    status: articleStatus("status").notNull().default("pending"),
    notionPageId: text("notion_page_id"),
    notionPageUrl: text("notion_page_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("articles_source_guid_unique").on(t.source, t.guid),
    index("articles_published_at_idx").on(t.publishedAt.desc()),
    index("articles_category_id_idx").on(t.categoryId),
    index("articles_status_idx").on(t.status),
  ],
);

// 사용자 1명 → 항상 id = 1인 행 하나만 둔다.
export const notionConnection = pgTable(
  "notion_connection",
  {
    id: integer("id").primaryKey().default(1),
    clientId: text("client_id").notNull(),
    clientSecretEncrypted: text("client_secret_encrypted"),
    redirectUri: text("redirect_uri").notNull(),
    accessTokenEncrypted: text("access_token_encrypted"),
    refreshTokenEncrypted: text("refresh_token_encrypted"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    // OAuth 진행 중에만 값이 있고, 연결이 끝나면 비운다.
    codeVerifierEncrypted: text("code_verifier_encrypted"),
    oauthState: text("oauth_state"),
    parentId: text("parent_id"),
    parentType: text("parent_type"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [check("notion_connection_single_row", sql`${t.id} = 1`)],
);

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
export type NotionConnection = typeof notionConnection.$inferSelect;
export type NewNotionConnection = typeof notionConnection.$inferInsert;
