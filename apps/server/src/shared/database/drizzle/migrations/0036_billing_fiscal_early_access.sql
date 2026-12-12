CREATE TYPE "public"."billing_access_status" AS ENUM('trial', 'initial-payment-pending', 'active', 'grace-period', 'cancellation-scheduled', 'blocked', 'deletion-scheduled', 'deleted', 'pending');--> statement-breakpoint
CREATE TYPE "public"."billing_fiscal_monthly_sales_range" AS ENUM('up-to-500', '501-to-1000', '1001-to-3000', 'over-3000');--> statement-breakpoint
CREATE TYPE "public"."billing_fiscal_nfce_issuance" AS ENUM('other-system', 'manual', 'not-yet-needed', 'unsure');--> statement-breakpoint
CREATE TABLE "billing_fiscal_early_access_requests" (
	"id" uuid PRIMARY KEY NOT NULL,
	"establishment_id" uuid NOT NULL,
	"requested_by_user_id" uuid NOT NULL,
	"requested_by_name" text NOT NULL,
	"nfce_issuance" "billing_fiscal_nfce_issuance" NOT NULL,
	"monthly_sales_range" "billing_fiscal_monthly_sales_range" NOT NULL,
	"whatsapp" text,
	"comment" text,
	"access_status" "billing_access_status" NOT NULL,
	"requested_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "billing_fiscal_early_access_requests_establishment_unique" ON "billing_fiscal_early_access_requests" USING btree ("establishment_id");