CREATE TYPE "public"."article_status" AS ENUM('pending', 'done', 'failed');--> statement-breakpoint
CREATE TABLE "articles" (
	"id" serial PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"guid" text NOT NULL,
	"url" text NOT NULL,
	"title_original" text NOT NULL,
	"excerpt" text,
	"author" text,
	"published_at" timestamp with time zone,
	"title_ko" text,
	"summary_ko" text,
	"category_id" integer,
	"status" "article_status" DEFAULT 'pending' NOT NULL,
	"notion_page_id" text,
	"notion_page_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "articles_source_guid_unique" UNIQUE("source","guid")
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "notion_connection" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"client_id" text NOT NULL,
	"client_secret_encrypted" text,
	"redirect_uri" text NOT NULL,
	"access_token_encrypted" text,
	"refresh_token_encrypted" text,
	"access_token_expires_at" timestamp with time zone,
	"code_verifier_encrypted" text,
	"oauth_state" text,
	"parent_id" text,
	"parent_type" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notion_connection_single_row" CHECK ("notion_connection"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "articles" ADD CONSTRAINT "articles_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "articles_published_at_idx" ON "articles" USING btree ("published_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "articles_category_id_idx" ON "articles" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "articles_status_idx" ON "articles" USING btree ("status");--> statement-breakpoint
INSERT INTO "categories" ("name", "description") VALUES
  ('모델·연구', 'AI 모델 출시와 업데이트, 성능 비교, 벤치마크, 학술 연구와 논문, 새로운 학습·추론 기법에 관한 소식.'),
  ('제품·서비스', 'AI 기능이 들어간 앱·서비스·도구의 출시와 변경, 사용 사례, 소비자와 기업용 AI 제품 소식.'),
  ('기업·투자', 'AI 기업의 투자 유치, 인수합병, 기업 가치, 실적, 경영진 변화, 파트너십과 계약에 관한 소식.'),
  ('정책·규제', '정부의 AI 규제와 법안, 소송과 저작권 분쟁, 안전·윤리 논의, 국제 정책과 정치적 이슈.'),
  ('반도체·인프라', 'AI 칩, GPU, 데이터센터, 전력과 클라우드 인프라, 반도체 공급망과 수출 규제에 관한 소식.'),
  ('기타', '위의 다른 카테고리 어디에도 맞지 않는 AI 관련 소식에만 쓴다.')
ON CONFLICT ("name") DO NOTHING;
