-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('member', 'admin');

-- CreateEnum
CREATE TYPE "MissionType" AS ENUM ('math', 'qr', 'squat', 'pushup');

-- CreateEnum
CREATE TYPE "BuddyStatus" AS ENUM ('pending', 'accepted');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'member',
    "push_token" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alarms" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "alarm_time" VARCHAR(5) NOT NULL,
    "weekdays_mask" SMALLINT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "escalation_minutes" INTEGER NOT NULL DEFAULT 10,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "alarms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "missions" (
    "id" UUID NOT NULL,
    "type" "MissionType" NOT NULL,
    "title" TEXT NOT NULL,
    "config" JSONB NOT NULL DEFAULT '{}',
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "missions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alarm_missions" (
    "alarm_id" UUID NOT NULL,
    "mission_id" UUID NOT NULL,

    CONSTRAINT "alarm_missions_pkey" PRIMARY KEY ("alarm_id","mission_id")
);

-- CreateTable
CREATE TABLE "wake_events" (
    "id" UUID NOT NULL,
    "alarm_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "rang_at" TIMESTAMP(3) NOT NULL,
    "dismissed_at" TIMESTAMP(3),
    "mission_completed" BOOLEAN NOT NULL DEFAULT false,
    "escalated" BOOLEAN NOT NULL DEFAULT false,
    "notification_status" TEXT,
    "synced_at" TIMESTAMP(3),

    CONSTRAINT "wake_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "buddy_links" (
    "id" UUID NOT NULL,
    "requester_id" UUID NOT NULL,
    "buddy_id" UUID NOT NULL,
    "status" "BuddyStatus" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "buddy_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "alarms_user_id_idx" ON "alarms"("user_id");

-- CreateIndex
CREATE INDEX "wake_events_user_id_idx" ON "wake_events"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "buddy_links_requester_id_buddy_id_key" ON "buddy_links"("requester_id", "buddy_id");

-- AddForeignKey
ALTER TABLE "alarms" ADD CONSTRAINT "alarms_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alarm_missions" ADD CONSTRAINT "alarm_missions_alarm_id_fkey" FOREIGN KEY ("alarm_id") REFERENCES "alarms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alarm_missions" ADD CONSTRAINT "alarm_missions_mission_id_fkey" FOREIGN KEY ("mission_id") REFERENCES "missions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wake_events" ADD CONSTRAINT "wake_events_alarm_id_fkey" FOREIGN KEY ("alarm_id") REFERENCES "alarms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wake_events" ADD CONSTRAINT "wake_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buddy_links" ADD CONSTRAINT "buddy_links_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buddy_links" ADD CONSTRAINT "buddy_links_buddy_id_fkey" FOREIGN KEY ("buddy_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

