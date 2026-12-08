import { emitProductionEvent } from "./bus";
import { createService } from "./service-runner";
import type { DynoEvent } from "./types";

const STATION_ID = 2;
const TICK_MS = 2500;

// Buckets by wall-clock time so this service and plc-service.ts line up
// readings under the same simulated unit serial without sharing state.
function serialForNow() {
  return `UNIT-${Math.floor(Date.now() / TICK_MS)}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

let torque = 48;

function tick() {
  torque = clamp(torque + (Math.random() - 0.5) * 2, 38, 60);
  const torqueNm = Math.round((torque + (Math.random() - 0.5) * 4) * 10) / 10;
  const rpm = Math.round(1200 + (Math.random() - 0.5) * 150);
  const cycleTimeSec = Math.round((34 + (Math.random() - 0.5) * 4) * 10) / 10;
  const passed = torqueNm > 40 && torqueNm < 58 && Math.random() > 0.05;

  const event: DynoEvent = {
    kind: "dyno",
    serial: serialForNow(),
    stationId: STATION_ID,
    torqueNm,
    rpm,
    cycleTimeSec,
    passed,
    timestamp: new Date().toISOString(),
  };
  emitProductionEvent(event);
}

export const dynoService = createService("dyno", tick, TICK_MS);
