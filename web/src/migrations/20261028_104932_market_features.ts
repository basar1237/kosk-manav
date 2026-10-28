import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_substitution_pref" AS ENUM('call', 'similar', 'remove');
  CREATE TYPE "public"."enum_orders_delivery_type" AS ENUM('now', 'scheduled');
  CREATE TYPE "public"."enum_orders_issue_type" AS ENUM('missing', 'spoiled', 'wrong', 'late', 'other');
  CREATE TYPE "public"."enum_site_settings_opening_hours_day" AS ENUM('0', '1', '2', '3', '4', '5', '6');
  CREATE TABLE "customers_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"products_id" integer
  );
  
  CREATE TABLE "site_settings_opening_hours" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"day" "enum_site_settings_opening_hours_day" NOT NULL,
  	"open" varchar DEFAULT '07:00' NOT NULL,
  	"close" varchar DEFAULT '01:00' NOT NULL
  );
  
  CREATE TABLE "site_settings_slots" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"start" varchar NOT NULL,
  	"end" varchar NOT NULL,
  	"capacity" numeric DEFAULT 10 NOT NULL
  );
  
  CREATE TABLE "company_info" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"legal_name" varchar,
  	"tax_office" varchar,
  	"tax_no" varchar,
  	"mersis_no" varchar,
  	"kep_address" varchar,
  	"address" varchar,
  	"etbis_qr_image_id" integer,
  	"etbis_url" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "categories" ALTER COLUMN "color" SET DEFAULT '#edfaf0';
  ALTER TABLE "banners" ALTER COLUMN "bg_color" SET DEFAULT '#1f7f39';
  ALTER TABLE "orders_items" ADD COLUMN "is_weighed" boolean;
  ALTER TABLE "orders_items" ADD COLUMN "delivered_qty" numeric;
  ALTER TABLE "orders_items" ADD COLUMN "removed" boolean;
  ALTER TABLE "orders" ADD COLUMN "substitution_pref" "enum_orders_substitution_pref" DEFAULT 'call';
  ALTER TABLE "orders" ADD COLUMN "lat" numeric;
  ALTER TABLE "orders" ADD COLUMN "lng" numeric;
  ALTER TABLE "orders" ADD COLUMN "delivery_type" "enum_orders_delivery_type" DEFAULT 'now';
  ALTER TABLE "orders" ADD COLUMN "slot_date" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "slot_label" varchar;
  ALTER TABLE "orders" ADD COLUMN "contactless" boolean DEFAULT false;
  ALTER TABLE "orders" ADD COLUMN "dont_ring_bell" boolean DEFAULT false;
  ALTER TABLE "orders" ADD COLUMN "final_total" numeric;
  ALTER TABLE "orders" ADD COLUMN "cash_change_for" numeric;
  ALTER TABLE "orders" ADD COLUMN "rating" numeric;
  ALTER TABLE "orders" ADD COLUMN "issue_type" "enum_orders_issue_type";
  ALTER TABLE "orders" ADD COLUMN "rated_at" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "rating_comment" varchar;
  ALTER TABLE "orders" ADD COLUMN "issue_note" varchar;
  ALTER TABLE "orders" ADD COLUMN "contract_accepted_at" timestamp(3) with time zone;
  ALTER TABLE "products" ADD COLUMN "is_weighed" boolean;
  ALTER TABLE "products" ADD COLUMN "approx_note" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "same_day_cutoff_minutes" numeric DEFAULT 60;
  ALTER TABLE "customers_rels" ADD CONSTRAINT "customers_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "customers_rels" ADD CONSTRAINT "customers_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_opening_hours" ADD CONSTRAINT "site_settings_opening_hours_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_slots" ADD CONSTRAINT "site_settings_slots_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "company_info" ADD CONSTRAINT "company_info_etbis_qr_image_id_media_id_fk" FOREIGN KEY ("etbis_qr_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "customers_rels_order_idx" ON "customers_rels" USING btree ("order");
  CREATE INDEX "customers_rels_parent_idx" ON "customers_rels" USING btree ("parent_id");
  CREATE INDEX "customers_rels_path_idx" ON "customers_rels" USING btree ("path");
  CREATE INDEX "customers_rels_products_id_idx" ON "customers_rels" USING btree ("products_id");
  CREATE INDEX "site_settings_opening_hours_order_idx" ON "site_settings_opening_hours" USING btree ("_order");
  CREATE INDEX "site_settings_opening_hours_parent_id_idx" ON "site_settings_opening_hours" USING btree ("_parent_id");
  CREATE INDEX "site_settings_slots_order_idx" ON "site_settings_slots" USING btree ("_order");
  CREATE INDEX "site_settings_slots_parent_id_idx" ON "site_settings_slots" USING btree ("_parent_id");
  CREATE INDEX "company_info_etbis_qr_image_idx" ON "company_info" USING btree ("etbis_qr_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "customers_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_opening_hours" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_slots" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "company_info" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "customers_rels" CASCADE;
  DROP TABLE "site_settings_opening_hours" CASCADE;
  DROP TABLE "site_settings_slots" CASCADE;
  DROP TABLE "company_info" CASCADE;
  ALTER TABLE "categories" ALTER COLUMN "color" SET DEFAULT '#f1f9f1';
  ALTER TABLE "banners" ALTER COLUMN "bg_color" SET DEFAULT '#3f8a44';
  ALTER TABLE "orders_items" DROP COLUMN "is_weighed";
  ALTER TABLE "orders_items" DROP COLUMN "delivered_qty";
  ALTER TABLE "orders_items" DROP COLUMN "removed";
  ALTER TABLE "orders" DROP COLUMN "substitution_pref";
  ALTER TABLE "orders" DROP COLUMN "lat";
  ALTER TABLE "orders" DROP COLUMN "lng";
  ALTER TABLE "orders" DROP COLUMN "delivery_type";
  ALTER TABLE "orders" DROP COLUMN "slot_date";
  ALTER TABLE "orders" DROP COLUMN "slot_label";
  ALTER TABLE "orders" DROP COLUMN "contactless";
  ALTER TABLE "orders" DROP COLUMN "dont_ring_bell";
  ALTER TABLE "orders" DROP COLUMN "final_total";
  ALTER TABLE "orders" DROP COLUMN "cash_change_for";
  ALTER TABLE "orders" DROP COLUMN "rating";
  ALTER TABLE "orders" DROP COLUMN "issue_type";
  ALTER TABLE "orders" DROP COLUMN "rated_at";
  ALTER TABLE "orders" DROP COLUMN "rating_comment";
  ALTER TABLE "orders" DROP COLUMN "issue_note";
  ALTER TABLE "orders" DROP COLUMN "contract_accepted_at";
  ALTER TABLE "products" DROP COLUMN "is_weighed";
  ALTER TABLE "products" DROP COLUMN "approx_note";
  ALTER TABLE "site_settings" DROP COLUMN "same_day_cutoff_minutes";
  DROP TYPE "public"."enum_orders_substitution_pref";
  DROP TYPE "public"."enum_orders_delivery_type";
  DROP TYPE "public"."enum_orders_issue_type";
  DROP TYPE "public"."enum_site_settings_opening_hours_day";`)
}
