ALTER TYPE "public"."game_slug" ADD VALUE 'sabi';--> statement-breakpoint
CREATE TABLE "sabi_question" (
	"id" text PRIMARY KEY NOT NULL,
	"niche" text NOT NULL,
	"kind" text NOT NULL,
	"difficulty" smallint NOT NULL,
	"prompt" text NOT NULL,
	"answer" text NOT NULL,
	"aliases" text[] NOT NULL,
	"distractors" text[] NOT NULL,
	"meta" jsonb,
	"explanation" text,
	"source" text NOT NULL,
	"rand_key" double precision NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sabi_question_report" (
	"id" text PRIMARY KEY NOT NULL,
	"question_id" text NOT NULL,
	"prompt_snapshot" text NOT NULL,
	"reporter_id" text,
	"kind" text NOT NULL,
	"suggested_alias" text,
	"note" text,
	"status" text DEFAULT 'open' NOT NULL,
	"reviewed_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "sabi_question_report" ADD CONSTRAINT "sabi_question_report_reporter_id_user_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sabi_question_report" ADD CONSTRAINT "sabi_question_report_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sabi_q_niche_rand_idx" ON "sabi_question" USING btree ("active","niche","rand_key");--> statement-breakpoint
CREATE INDEX "sabi_q_rand_idx" ON "sabi_question" USING btree ("active","rand_key");--> statement-breakpoint
CREATE INDEX "sabi_q_kind_rand_idx" ON "sabi_question" USING btree ("active","kind","rand_key");--> statement-breakpoint
CREATE INDEX "sabi_qr_status_idx" ON "sabi_question_report" USING btree ("status","created_at");