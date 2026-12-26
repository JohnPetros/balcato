CREATE TYPE "public"."analytics_period" AS ENUM('today', 'last-7-days', 'last-30-days', 'last-90-days');--> statement-breakpoint
CREATE TYPE "public"."analytics_reconciliation_failure_kind" AS ENUM('summary', 'evolution', 'channels');--> statement-breakpoint
CREATE TABLE "analytics_reconciliation_failures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"establishment_id" uuid NOT NULL,
	"period" "analytics_period" NOT NULL,
	"local_date" date NOT NULL,
	"period_start_at" timestamp with time zone NOT NULL,
	"period_end_at" timestamp with time zone NOT NULL,
	"kind" "analytics_reconciliation_failure_kind" NOT NULL,
	"expected_net_sales_cents" bigint NOT NULL,
	"actual_net_sales_cents" bigint NOT NULL,
	"expected_valid_orders" integer NOT NULL,
	"actual_valid_orders" integer NOT NULL,
	"occurrences" integer DEFAULT 1 NOT NULL,
	"first_detected_at" timestamp with time zone NOT NULL,
	"last_detected_at" timestamp with time zone NOT NULL,
	CONSTRAINT "analytics_reconciliation_failures_occurrences_positive" CHECK ("analytics_reconciliation_failures"."occurrences" > 0),
	CONSTRAINT "analytics_reconciliation_failures_detection_order" CHECK ("analytics_reconciliation_failures"."last_detected_at" >= "analytics_reconciliation_failures"."first_detected_at")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "analytics_reconciliation_failures_detection_unique" ON "analytics_reconciliation_failures" USING btree ("establishment_id","period","local_date","kind");