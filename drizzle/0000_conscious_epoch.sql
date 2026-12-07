CREATE TYPE "public"."activation_status" AS ENUM('active', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."plan" AS ENUM('day', 'week', 'month', 'lifetime');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('user', 'admin');--> statement-breakpoint
CREATE TABLE "activation_codes" (
	"id" serial PRIMARY KEY NOT NULL,
	"codeHash" varchar(64) NOT NULL,
	"codeSuffix" varchar(6) NOT NULL,
	"plan" "plan" NOT NULL,
	"durationDays" integer,
	"status" "activation_status" DEFAULT 'active' NOT NULL,
	"maxDevices" integer DEFAULT 1 NOT NULL,
	"note" varchar(255),
	"createdBy" integer,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"firstActivatedAt" timestamp with time zone,
	"expiresAt" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "activation_devices" (
	"id" serial PRIMARY KEY NOT NULL,
	"codeId" integer NOT NULL,
	"deviceHash" varchar(64) NOT NULL,
	"deviceLabel" varchar(120),
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"lastSeenAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "activation_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"tokenHash" varchar(64) NOT NULL,
	"codeId" integer NOT NULL,
	"deviceHash" varchar(64) NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"lastSeenAt" timestamp with time zone DEFAULT now() NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL,
	"revokedAt" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"openId" varchar(64) NOT NULL,
	"name" text,
	"email" varchar(320),
	"loginMethod" varchar(64),
	"role" "role" DEFAULT 'user' NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"lastSignedIn" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_openId_unique" UNIQUE("openId")
);
--> statement-breakpoint
ALTER TABLE "activation_codes" ADD CONSTRAINT "activation_codes_createdBy_users_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activation_devices" ADD CONSTRAINT "activation_devices_codeId_activation_codes_id_fk" FOREIGN KEY ("codeId") REFERENCES "public"."activation_codes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activation_sessions" ADD CONSTRAINT "activation_sessions_codeId_activation_codes_id_fk" FOREIGN KEY ("codeId") REFERENCES "public"."activation_codes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "activation_codes_code_hash_unique" ON "activation_codes" USING btree ("codeHash");--> statement-breakpoint
CREATE INDEX "activation_codes_created_at_idx" ON "activation_codes" USING btree ("createdAt");--> statement-breakpoint
CREATE INDEX "activation_codes_status_idx" ON "activation_codes" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "activation_devices_code_device_unique" ON "activation_devices" USING btree ("codeId","deviceHash");--> statement-breakpoint
CREATE INDEX "activation_devices_code_id_idx" ON "activation_devices" USING btree ("codeId");--> statement-breakpoint
CREATE UNIQUE INDEX "activation_sessions_token_hash_unique" ON "activation_sessions" USING btree ("tokenHash");--> statement-breakpoint
CREATE INDEX "activation_sessions_code_device_idx" ON "activation_sessions" USING btree ("codeId","deviceHash");--> statement-breakpoint
CREATE INDEX "activation_sessions_expiry_idx" ON "activation_sessions" USING btree ("expiresAt");