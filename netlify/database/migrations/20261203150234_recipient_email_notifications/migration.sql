ALTER TABLE "shipments" ADD COLUMN "email_notifications" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "last_notified_stage" integer DEFAULT -1 NOT NULL;