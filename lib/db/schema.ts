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

export const productionEvents = pgTable(
  "production_events",
  {
    id: serial("id").primaryKey(),
    kind: text("kind").notNull(),
    serial: text("serial").notNull(),
    stationId: integer("station_id").notNull(),
    status: text("status"),
    cycleTimeSec: real("cycle_time_sec"),
    yieldPct: real("yield_pct"),
    temperatureC: real("temperature_c"),
    torqueNm: real("torque_nm"),
    rpm: real("rpm"),
    passed: boolean("passed"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("production_events_serial_idx").on(table.serial)]
);
