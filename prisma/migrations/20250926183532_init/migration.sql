/*
  Warnings:

  - You are about to drop the column `creater_id` on the `issue_events` table. All the data in the column will be lost.
  - You are about to drop the column `creator_at` on the `pull_request_events` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."issue_events" DROP CONSTRAINT "issue_events_creater_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."pull_request_events" DROP CONSTRAINT "pull_request_events_creator_at_fkey";

-- AlterTable
ALTER TABLE "public"."issue_events" DROP COLUMN "creater_id",
ADD COLUMN     "creator_id" TEXT;

-- AlterTable
ALTER TABLE "public"."pull_request_events" DROP COLUMN "creator_at",
ADD COLUMN     "creator_id" TEXT;

-- AddForeignKey
ALTER TABLE "public"."issue_events" ADD CONSTRAINT "issue_events_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."pull_request_events" ADD CONSTRAINT "pull_request_events_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
