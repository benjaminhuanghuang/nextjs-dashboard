import {
  boolean,
  index,
  integer,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Readings from the Dyno Test Bench (station 2): one row per test cycle.
export const dynoEvents = pgTable(
  "dyno_events",
  {
    id: serial("id").primaryKey(),
    // Simulated unit id (e.g. UNIT-123456), shared with plc_events for the
    // same unit so the two tables can be joined by time-bucket.
    serial: text("serial").notNull(),
    // Always 2 (Dyno Test Bench) — see STATION_NAMES in lib/manufacturing/types.ts.
    stationId: integer("station_id").notNull(),
    // Measured torque, in newton-meters.
    torqueNm: real("torque_nm").notNull(),
    // Measured rotational speed, in RPM.
    rpm: real("rpm").notNull(),
    // How long this test cycle took, in seconds.
    cycleTimeSec: real("cycle_time_sec").notNull(),
    // Whether torque/rpm fell within the acceptable range.
    passed: boolean("passed").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("dyno_events_serial_idx").on(table.serial)]
);

// Readings from the PLC-driven stations (1: Actuator Assembly, 3: Vision
// Inspection, 4: Final QA): one row per station per tick.
export const plcEvents = pgTable(
  "plc_events",
  {
    id: serial("id").primaryKey(),
    // Simulated unit id (e.g. UNIT-123456), shared with dyno_events for the
    // same unit so the two tables can be joined by time-bucket.
    serial: text("serial").notNull(),
    // 1, 3, or 4 — see STATION_NAMES in lib/manufacturing/types.ts.
    stationId: integer("station_id").notNull(),
    // Station state: "running" | "idle" | "fault".
    status: text("status").notNull(),
    // How long this station's cycle took, in seconds.
    cycleTimeSec: real("cycle_time_sec").notNull(),
    // Rolling yield for this station, as a percentage (0-100).
    yieldPct: real("yield_pct").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("plc_events_serial_idx").on(table.serial)]
);
