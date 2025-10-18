-- CreateEnum
CREATE TYPE "public"."EventStatus" AS ENUM ('RECEIVED', 'PROCESSING', 'PROCESSED', 'FAILED');

-- CreateTable
CREATE TABLE "public"."webhook_events" (
    "id" TEXT NOT NULL,
    "delivery_id" TEXT,
    "event_type" TEXT NOT NULL,
    "repository_id" TEXT,
    "status" "public"."EventStatus" NOT NULL DEFAULT 'RECEIVED',
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "raw_payload" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."repositories" (
    "id" TEXT NOT NULL,
    "github_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "description" TEXT,
    "is_private" BOOLEAN NOT NULL DEFAULT false,
    "default_branch" TEXT,
    "string_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repositories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."users" (
    "id" TEXT NOT NULL,
    "github_id" INTEGER NOT NULL,
    "login" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "avatar_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_At" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."push_events" (
    "id" TEXT NOT NULL,
    "webhook_event_id" TEXT NOT NULL,
    "repository_id" TEXT NOT NULL,
    "pusher_id" TEXT,
    "ref" TEXT NOT NULL,
    "before_sha" TEXT NOT NULL,
    "after_sha" TEXT NOT NULL,
    "commit_counts" INTEGER NOT NULL,
    "is_forced" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "push_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."issue_events" (
    "id" TEXT NOT NULL,
    "webhook_event_id" TEXT NOT NULL,
    "repository_id" TEXT NOT NULL,
    "issue_number" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "state" TEXT,
    "creater_id" TEXT,
    "assignee_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issue_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."pull_request_events" (
    "id" TEXT NOT NULL,
    "webhook_event_id" TEXT NOT NULL,
    "repository_id" TEXT NOT NULL,
    "pr_number" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "state" TEXT,
    "is_merged" BOOLEAN NOT NULL DEFAULT false,
    "creator_at" TEXT,
    "base_branch" TEXT NOT NULL,
    "head_branch" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pull_request_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_delivery_id_key" ON "public"."webhook_events"("delivery_id");

-- CreateIndex
CREATE INDEX "webhook_events_event_type_received_at_idx" ON "public"."webhook_events"("event_type", "received_at");

-- CreateIndex
CREATE INDEX "webhook_events_repository_id_received_at_idx" ON "public"."webhook_events"("repository_id", "received_at");

-- CreateIndex
CREATE INDEX "webhook_events_status_idx" ON "public"."webhook_events"("status");

-- CreateIndex
CREATE UNIQUE INDEX "repositories_github_id_key" ON "public"."repositories"("github_id");

-- CreateIndex
CREATE UNIQUE INDEX "repositories_full_name_key" ON "public"."repositories"("full_name");

-- CreateIndex
CREATE INDEX "repositories_full_name_idx" ON "public"."repositories"("full_name");

-- CreateIndex
CREATE UNIQUE INDEX "users_github_id_key" ON "public"."users"("github_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_login_key" ON "public"."users"("login");

-- CreateIndex
CREATE INDEX "users_login_idx" ON "public"."users"("login");

-- CreateIndex
CREATE INDEX "push_events_repository_id_created_at_idx" ON "public"."push_events"("repository_id", "created_at");

-- CreateIndex
CREATE INDEX "push_events_pusher_id_idx" ON "public"."push_events"("pusher_id");

-- CreateIndex
CREATE INDEX "push_events_ref_idx" ON "public"."push_events"("ref");

-- CreateIndex
CREATE INDEX "issue_events_repository_id_created_at_idx" ON "public"."issue_events"("repository_id", "created_at");

-- CreateIndex
CREATE INDEX "issue_events_action_idx" ON "public"."issue_events"("action");

-- CreateIndex
CREATE INDEX "issue_events_state_idx" ON "public"."issue_events"("state");

-- CreateIndex
CREATE UNIQUE INDEX "issue_events_repository_id_issue_number_action_created_at_key" ON "public"."issue_events"("repository_id", "issue_number", "action", "created_at");

-- CreateIndex
CREATE INDEX "pull_request_events_repository_id_created_at_idx" ON "public"."pull_request_events"("repository_id", "created_at");

-- CreateIndex
CREATE INDEX "pull_request_events_action_idx" ON "public"."pull_request_events"("action");

-- CreateIndex
CREATE INDEX "pull_request_events_state_idx" ON "public"."pull_request_events"("state");

-- CreateIndex
CREATE UNIQUE INDEX "pull_request_events_repository_id_pr_number_action_created__key" ON "public"."pull_request_events"("repository_id", "pr_number", "action", "created_at");

-- AddForeignKey
ALTER TABLE "public"."webhook_events" ADD CONSTRAINT "webhook_events_repository_id_fkey" FOREIGN KEY ("repository_id") REFERENCES "public"."repositories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."repositories" ADD CONSTRAINT "repositories_string_id_fkey" FOREIGN KEY ("string_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."push_events" ADD CONSTRAINT "push_events_webhook_event_id_fkey" FOREIGN KEY ("webhook_event_id") REFERENCES "public"."webhook_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."push_events" ADD CONSTRAINT "push_events_repository_id_fkey" FOREIGN KEY ("repository_id") REFERENCES "public"."repositories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."push_events" ADD CONSTRAINT "push_events_pusher_id_fkey" FOREIGN KEY ("pusher_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."issue_events" ADD CONSTRAINT "issue_events_webhook_event_id_fkey" FOREIGN KEY ("webhook_event_id") REFERENCES "public"."webhook_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."issue_events" ADD CONSTRAINT "issue_events_repository_id_fkey" FOREIGN KEY ("repository_id") REFERENCES "public"."repositories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."issue_events" ADD CONSTRAINT "issue_events_creater_id_fkey" FOREIGN KEY ("creater_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."issue_events" ADD CONSTRAINT "issue_events_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."pull_request_events" ADD CONSTRAINT "pull_request_events_webhook_event_id_fkey" FOREIGN KEY ("webhook_event_id") REFERENCES "public"."webhook_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."pull_request_events" ADD CONSTRAINT "pull_request_events_repository_id_fkey" FOREIGN KEY ("repository_id") REFERENCES "public"."repositories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."pull_request_events" ADD CONSTRAINT "pull_request_events_creator_at_fkey" FOREIGN KEY ("creator_at") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
