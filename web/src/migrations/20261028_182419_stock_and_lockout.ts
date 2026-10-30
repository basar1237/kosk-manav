import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ADD COLUMN "stock_deducted" boolean DEFAULT false;
  ALTER TABLE "products" ADD COLUMN "stock_qty" numeric;
  ALTER TABLE "products" ADD COLUMN "low_stock_threshold" numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" DROP COLUMN "stock_deducted";
  ALTER TABLE "products" DROP COLUMN "stock_qty";
  ALTER TABLE "products" DROP COLUMN "low_stock_threshold";`)
}
