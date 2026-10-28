import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "categories" ALTER COLUMN "color" SET DEFAULT '#f1f9f1';
  ALTER TABLE "banners" ALTER COLUMN "bg_color" SET DEFAULT '#3f8a44';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "categories" ALTER COLUMN "color" SET DEFAULT '#e9f7ef';
  ALTER TABLE "banners" ALTER COLUMN "bg_color" SET DEFAULT '#2f7d4c';`)
}
