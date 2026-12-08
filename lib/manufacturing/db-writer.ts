import { db } from "@/lib/db";
import { productionEvents } from "@/lib/db/schema";
import { onProductionEvent } from "./bus";
import type { ProductionEvent } from "./types";

function toRow(event: ProductionEvent) {
  return {
    kind: event.kind,
    serial: event.serial,
    stationId: event.stationId,
    status: event.kind === "plc" ? event.status : null,
    cycleTimeSec: event.cycleTimeSec,
    yieldPct: event.kind === "plc" ? event.yieldPct : null,
    temperatureC: event.kind === "plc" ? event.temperatureC : null,
    torqueNm: event.kind === "dyno" ? event.torqueNm : null,
    rpm: event.kind === "dyno" ? event.rpm : null,
    passed: event.kind === "dyno" ? event.passed : null,
  };
}

declare global {
  var __dbWriterRegistered: boolean | undefined;
}

if (!globalThis.__dbWriterRegistered) {
  onProductionEvent((event) => {
    db.insert(productionEvents)
      .values(toRow(event))
      .catch((error) => {
        console.error("Failed to persist production event", error);
      });
  });
  globalThis.__dbWriterRegistered = true;
}
