CREATE TABLE "admins" (
	"user_id" text PRIMARY KEY,
	"email" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shipments" (
	"id" serial PRIMARY KEY,
	"tracking_number" text NOT NULL UNIQUE,
	"scope" text NOT NULL,
	"service" text DEFAULT 'Standard' NOT NULL,
	"country" text,
	"sender_name" text NOT NULL,
	"sender_phone" text DEFAULT '' NOT NULL,
	"sender_email" text DEFAULT '' NOT NULL,
	"sender_address" text DEFAULT '' NOT NULL,
	"recipient_name" text NOT NULL,
	"recipient_phone" text DEFAULT '' NOT NULL,
	"recipient_email" text DEFAULT '' NOT NULL,
	"recipient_address" text DEFAULT '' NOT NULL,
	"package_description" text NOT NULL,
	"package_type" text DEFAULT 'Parcel' NOT NULL,
	"weight_kg" real DEFAULT 0 NOT NULL,
	"pieces" integer DEFAULT 1 NOT NULL,
	"dimensions" text DEFAULT '' NOT NULL,
	"declared_value" text DEFAULT '' NOT NULL,
	"origin" text NOT NULL,
	"destination" text NOT NULL,
	"checkpoints" jsonb NOT NULL,
	"anchor_stage" integer DEFAULT 0 NOT NULL,
	"anchor_at" timestamp with time zone DEFAULT now() NOT NULL,
	"on_hold" boolean DEFAULT false NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
