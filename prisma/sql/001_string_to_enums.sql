-- One-off migration: text columns -> PostgreSQL enums (keeps all existing data).
--
-- RUN THIS BEFORE `npx prisma db push` on a database that already has data.
-- (db push alone cannot cast text -> enum and would drop/recreate the columns, losing data.)
--
--   1. Back up the database (Neon: create a branch / snapshot first).
--   2. psql "$DATABASE_URL" -f prisma/sql/001_string_to_enums.sql
--   3. npx prisma db push      -> should report "already in sync" for these columns
--
-- The script aborts (nothing is changed) if any row holds a value outside the allowed list.
-- Fresh databases do not need it: db push creates the enums directly.

BEGIN;

-- Pre-flight: fail loudly on unexpected values.
DO $$
DECLARE bad text;
BEGIN
  SELECT string_agg(DISTINCT 'User.role=' || "role", ', ') INTO bad FROM "User" WHERE "role" NOT IN ('STUDENT','INSTRUCTOR','ADMIN');
  IF bad IS NOT NULL THEN RAISE EXCEPTION 'Invalid values: %', bad; END IF;
  SELECT string_agg(DISTINCT 'User.segment=' || "segment", ', ') INTO bad FROM "User" WHERE "segment" NOT IN ('UMUM','MAHASISWA','KORPORAT');
  IF bad IS NOT NULL THEN RAISE EXCEPTION 'Invalid values: %', bad; END IF;
  SELECT string_agg(DISTINCT 'Course.level=' || "level", ', ') INTO bad FROM "Course" WHERE "level" NOT IN ('PEMULA','MENENGAH','LANJUTAN');
  IF bad IS NOT NULL THEN RAISE EXCEPTION 'Invalid values: %', bad; END IF;
  SELECT string_agg(DISTINCT 'Course.audience=' || "audience", ', ') INTO bad FROM "Course" WHERE "audience" NOT IN ('UMUM','MAHASISWA','KORPORAT');
  IF bad IS NOT NULL THEN RAISE EXCEPTION 'Invalid values: %', bad; END IF;
  SELECT string_agg(DISTINCT 'Order.status=' || "status", ', ') INTO bad FROM "Order" WHERE "status" NOT IN ('PENDING','PAID','CANCELLED');
  IF bad IS NOT NULL THEN RAISE EXCEPTION 'Invalid values: %', bad; END IF;
  SELECT string_agg(DISTINCT 'Order.paymentMethod=' || "paymentMethod", ', ') INTO bad FROM "Order" WHERE "paymentMethod" NOT IN ('TRANSFER_MANUAL','DEMO_INSTANT','VOUCHER_100');
  IF bad IS NOT NULL THEN RAISE EXCEPTION 'Invalid values: %', bad; END IF;
  SELECT string_agg(DISTINCT 'Lesson.type=' || "type", ', ') INTO bad FROM "Lesson" WHERE "type" NOT IN ('VIDEO','PPT','ARTICLE','DOCUMENT');
  IF bad IS NOT NULL THEN RAISE EXCEPTION 'Invalid values: %', bad; END IF;
END $$;

CREATE TYPE "UserRole"      AS ENUM ('STUDENT','INSTRUCTOR','ADMIN');
CREATE TYPE "Segment"       AS ENUM ('UMUM','MAHASISWA','KORPORAT');
CREATE TYPE "CourseLevel"   AS ENUM ('PEMULA','MENENGAH','LANJUTAN');
CREATE TYPE "OrderStatus"   AS ENUM ('PENDING','PAID','CANCELLED');
CREATE TYPE "PaymentMethod" AS ENUM ('TRANSFER_MANUAL','DEMO_INSTANT','VOUCHER_100');
CREATE TYPE "LessonType"    AS ENUM ('VIDEO','PPT','ARTICLE','DOCUMENT');

-- Order matters: drop the old text default, change the type, set the typed default.
ALTER TABLE "User"   ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User"   ALTER COLUMN "role" TYPE "UserRole" USING "role"::"UserRole";
ALTER TABLE "User"   ALTER COLUMN "role" SET DEFAULT 'STUDENT';

ALTER TABLE "User"   ALTER COLUMN "segment" DROP DEFAULT;
ALTER TABLE "User"   ALTER COLUMN "segment" TYPE "Segment" USING "segment"::"Segment";
ALTER TABLE "User"   ALTER COLUMN "segment" SET DEFAULT 'UMUM';

ALTER TABLE "Course" ALTER COLUMN "level" DROP DEFAULT;
ALTER TABLE "Course" ALTER COLUMN "level" TYPE "CourseLevel" USING "level"::"CourseLevel";
ALTER TABLE "Course" ALTER COLUMN "level" SET DEFAULT 'PEMULA';

ALTER TABLE "Course" ALTER COLUMN "audience" DROP DEFAULT;
ALTER TABLE "Course" ALTER COLUMN "audience" TYPE "Segment" USING "audience"::"Segment";
ALTER TABLE "Course" ALTER COLUMN "audience" SET DEFAULT 'UMUM';

-- "Order" has an index on (status, createdAt); ALTER TYPE rebuilds it automatically.
ALTER TABLE "Order"  ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Order"  ALTER COLUMN "status" TYPE "OrderStatus" USING "status"::"OrderStatus";
ALTER TABLE "Order"  ALTER COLUMN "status" SET DEFAULT 'PENDING';

ALTER TABLE "Order"  ALTER COLUMN "paymentMethod" DROP DEFAULT;
ALTER TABLE "Order"  ALTER COLUMN "paymentMethod" TYPE "PaymentMethod" USING "paymentMethod"::"PaymentMethod";
ALTER TABLE "Order"  ALTER COLUMN "paymentMethod" SET DEFAULT 'TRANSFER_MANUAL';

ALTER TABLE "Lesson" ALTER COLUMN "type" DROP DEFAULT;
ALTER TABLE "Lesson" ALTER COLUMN "type" TYPE "LessonType" USING "type"::"LessonType";
ALTER TABLE "Lesson" ALTER COLUMN "type" SET DEFAULT 'VIDEO';

COMMIT;
