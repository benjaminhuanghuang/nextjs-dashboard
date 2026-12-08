import { db } from "@/lib/db";
import { dynoEvents, plcEvents } from "@/lib/db/schema";
import { onProductionEvent } from "./bus";
import type { ProductionEvent } from "./types";

function insertEvent(event: ProductionEvent) {
  if (event.kind === "dyno") {
    return db.insert(dynoEvents).values({
      serial: event.serial,
      stationId: event.stationId,
      torqueNm: event.torqueNm,
      rpm: event.rpm,
      cycleTimeSec: event.cycleTimeSec,
      passed: event.passed,
    });
  }
  return db.insert(plcEvents).values({
    serial: event.serial,
    stationId: event.stationId,
    status: event.status,
    cycleTimeSec: event.cycleTimeSec,
    yieldPct: event.yieldPct,
  });
}

declare global {
  var __dbWriterRegistered: boolean | undefined;
}

if (!globalThis.__dbWriterRegistered) {
  onProductionEvent((event) => {
    insertEvent(event).catch((error) => {
      console.error("Failed to persist production event", error);
    });
  });
  globalThis.__dbWriterRegistered = true;
}
