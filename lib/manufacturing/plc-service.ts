import { emitProductionEvent } from "./bus";
import { createService } from "./service-runner";
import type { PlcEvent, StationStatus } from "./types";

const TICK_MS = 2500;

const STATIONS = [
  { stationId: 1, baselineCycle: 21 },
  { stationId: 3, baselineCycle: 12 },
  { stationId: 4, baselineCycle: 18 },
];

// Same bucketing trick as dyno-service.ts, so both services refer to one
// "unit" moving through the line without directly coordinating.
function serialForNow() {
  return `UNIT-${Math.floor(Date.now() / TICK_MS)}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

const state = new Map(
  STATIONS.map((s) => [
    s.stationId,
    { cycleTimeSec: s.baselineCycle, yieldPct: 97, temperatureC: 38, faultTicksRemaining: 0 },
  ])
);

function tickStation(station: (typeof STATIONS)[number]) {
  const s = state.get(station.stationId)!;
  let status: StationStatus = "running";

  if (s.faultTicksRemaining > 0) {
    s.faultTicksRemaining -= 1;
    status = s.faultTicksRemaining > 0 ? "fault" : "running";
  } else if (Math.random() < 0.02) {
    status = "fault";
    s.faultTicksRemaining = 2 + Math.floor(Math.random() * 3);
  } else if (Math.random() < 0.08) {
    status = "idle";
  }

  s.cycleTimeSec = clamp(
    s.cycleTimeSec + (Math.random() - 0.5) * 2,
    station.baselineCycle * 0.85,
    station.baselineCycle * 1.4
  );
  s.yieldPct = clamp(
    s.yieldPct + (Math.random() - 0.5) * 1.5 - (status === "fault" ? 6 : 0),
    82,
    99.5
  );
  s.temperatureC = clamp(s.temperatureC + (Math.random() - 0.5) * 1.2, 32, 52);

  const event: PlcEvent = {
    kind: "plc",
    serial: serialForNow(),
    stationId: station.stationId,
    status,
    cycleTimeSec: Math.round(s.cycleTimeSec * 10) / 10,
    yieldPct: Math.round(s.yieldPct * 10) / 10,
    temperatureC: Math.round(s.temperatureC * 10) / 10,
    timestamp: new Date().toISOString(),
  };
  emitProductionEvent(event);
}

function tick() {
  STATIONS.forEach(tickStation);
}

export const plcService = createService("plc", tick, TICK_MS);
