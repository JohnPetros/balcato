CREATE TABLE "sale_packagings" (
	"id" uuid PRIMARY KEY NOT NULL,
	"establishment_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"brand_id" uuid,
	"name" text NOT NULL,
	"quantity" numeric(18, 3) NOT NULL,
	"price" numeric(18, 2) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "mrp_sale_packagings_quantity_positive" CHECK ("sale_packagings"."quantity" > 0),
	CONSTRAINT "mrp_sale_packagings_price_non_negative" CHECK ("sale_packagings"."price" >= 0),
	CONSTRAINT "mrp_sale_packagings_position_non_negative" CHECK ("sale_packagings"."position" >= 0)
);
--> statement-breakpoint
ALTER TABLE "discount_components" DROP CONSTRAINT "pdv_discount_components_kind_fields_valid";--> statement-breakpoint
ALTER TABLE "order_discount_components" DROP CONSTRAINT "pdv_order_discount_components_kind_fields_valid";--> statement-breakpoint
ALTER TABLE "discount_components" ADD COLUMN "sale_packaging_id" uuid;--> statement-breakpoint
ALTER TABLE "order_discount_components" ADD COLUMN "sale_packaging_id" uuid;--> statement-breakpoint
ALTER TABLE "order_lines" ADD COLUMN "sale_packaging_id" uuid;--> statement-breakpoint
ALTER TABLE "order_lines" ADD COLUMN "sale_packaging_name" text;--> statement-breakpoint
ALTER TABLE "order_lines" ADD COLUMN "sale_packaging_quantity" numeric(18, 3);--> statement-breakpoint
ALTER TABLE "sale_packagings" ADD CONSTRAINT "sale_packagings_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_packagings" ADD CONSTRAINT "sale_packagings_brand_id_product_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."product_brands"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mrp_sale_packagings_establishment_product_brand_position_idx" ON "sale_packagings" USING btree ("establishment_id","product_id","brand_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "mrp_sale_packagings_single_name_unique" ON "sale_packagings" USING btree ("establishment_id","product_id",lower(btrim("name"))) WHERE "sale_packagings"."brand_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "mrp_sale_packagings_brand_name_unique" ON "sale_packagings" USING btree ("establishment_id","product_id","brand_id",lower(btrim("name"))) WHERE "sale_packagings"."brand_id" is not null;--> statement-breakpoint
ALTER TABLE "discount_components" ADD CONSTRAINT "pdv_discount_components_kind_fields_valid" CHECK (("discount_components"."kind" = 'portion' and "discount_components"."size_id" is not null and "discount_components"."brand_id" is null and "discount_components"."sale_packaging_id" is null) or ("discount_components"."kind" = 'resale' and "discount_components"."size_id" is null));--> statement-breakpoint
ALTER TABLE "order_discount_components" ADD CONSTRAINT "pdv_order_discount_components_kind_fields_valid" CHECK (("order_discount_components"."kind" = 'portion' and "order_discount_components"."size_id" is not null and "order_discount_components"."brand_id" is null and "order_discount_components"."sale_packaging_id" is null) or ("order_discount_components"."kind" = 'resale' and "order_discount_components"."size_id" is null));--> statement-breakpoint
ALTER TABLE "order_lines" ADD CONSTRAINT "pdv_order_lines_sale_packaging_fields_valid" CHECK (("order_lines"."sale_packaging_id" is null and "order_lines"."sale_packaging_name" is null and "order_lines"."sale_packaging_quantity" is null) or ("order_lines"."kind" = 'resale' and "order_lines"."sale_packaging_id" is not null and "order_lines"."sale_packaging_name" is not null and "order_lines"."sale_packaging_quantity" is not null and "order_lines"."sale_packaging_quantity" > 0));--> statement-breakpoint
INSERT INTO "sale_packagings" ("id", "establishment_id", "product_id", "brand_id", "name", "quantity", "price", "is_active", "position", "created_at", "updated_at") SELECT gen_random_uuid(), "establishment_id", "product_id", "brand_id", 'Unidade', 1, "price", "is_active", 0, "created_at", "updated_at" FROM "resale_configurations";--> statement-breakpoint
UPDATE "discount_components" AS component SET "sale_packaging_id" = packaging."id" FROM "discounts" AS discount, "sale_packagings" AS packaging WHERE component."kind" = 'resale' AND discount."id" = component."discount_id" AND packaging."establishment_id" = discount."establishment_id" AND packaging."product_id" = component."product_id" AND packaging."brand_id" IS NOT DISTINCT FROM component."brand_id";--> statement-breakpoint
UPDATE "discounts" AS discount SET "status" = 'inactive' WHERE EXISTS (SELECT 1 FROM "discount_components" AS component WHERE component."discount_id" = discount."id" AND component."kind" = 'resale' AND component."sale_packaging_id" IS NULL);
