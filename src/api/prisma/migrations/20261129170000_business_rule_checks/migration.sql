-- Business rules from docs/data-model.md, enforced by the database as well as the API.
-- Prisma's schema language cannot express CHECK constraints, so they exist only in this migration.
ALTER TABLE "alarms"
  ADD CONSTRAINT "alarms_weekdays_mask_check" CHECK ("weekdays_mask" BETWEEN 1 AND 127),
  ADD CONSTRAINT "alarms_alarm_time_check" CHECK ("alarm_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  ADD CONSTRAINT "alarms_escalation_minutes_check" CHECK ("escalation_minutes" BETWEEN 1 AND 120);

ALTER TABLE "buddy_links"
  ADD CONSTRAINT "buddy_links_not_self_check" CHECK ("requester_id" <> "buddy_id");

ALTER TABLE "wake_events"
  ADD CONSTRAINT "wake_events_outcome_check" CHECK (NOT ("mission_completed" AND "escalated"));
