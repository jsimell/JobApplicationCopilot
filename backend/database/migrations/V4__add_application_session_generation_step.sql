ALTER TABLE "application_sessions"
  ADD COLUMN "current_step" integer NOT NULL DEFAULT 1
  CHECK ("current_step" IN (1, 2, 3));

ALTER TABLE "application_sessions"
  ADD COLUMN "plan_text" text;

ALTER TABLE "application_session_messages"
  ADD COLUMN "application_snapshot" text NOT NULL;
