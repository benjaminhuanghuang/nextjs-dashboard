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

export const dynoEvents = pgTable(
  "dyno_events",
  {
    id: serial("id").primaryKey(),
    serial: text("serial").notNull(),
    stationId: integer("station_id").notNull(),
    torqueNm: real("torque_nm").notNull(),
    rpm: real("rpm").notNull(),
    cycleTimeSec: real("cycle_time_sec").notNull(),
    passed: boolean("passed").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("dyno_events_serial_idx").on(table.serial)]
);

export const plcEvents = pgTable(
  "plc_events",
  {
    id: serial("id").primaryKey(),
    serial: text("serial").notNull(),
    stationId: integer("station_id").notNull(),
    status: text("status").notNull(),
    cycleTimeSec: real("cycle_time_sec").notNull(),
    yieldPct: real("yield_pct").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("plc_events_serial_idx").on(table.serial)]
);
