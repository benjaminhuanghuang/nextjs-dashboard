CREATE TABLE "production_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"serial" text NOT NULL,
	"station_id" integer NOT NULL,
	"status" text,
	"cycle_time_sec" real,
	"yield_pct" real,
	"temperature_c" real,
	"torque_nm" real,
	"rpm" real,
	"passed" boolean,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "production_events_serial_idx" ON "production_events" USING btree ("serial");