export type StationStatus = "running" | "idle" | "fault";

export interface DynoEvent {
  kind: "dyno";
  serial: string;
  stationId: number;
  torqueNm: number;
  rpm: number;
  cycleTimeSec: number;
  passed: boolean;
  timestamp: string;
}

export interface PlcEvent {
  kind: "plc";
  serial: string;
  stationId: number;
  status: StationStatus;
  cycleTimeSec: number;
  yieldPct: number;
  temperatureC: number;
  timestamp: string;
}

export type ProductionEvent = DynoEvent | PlcEvent;

export const STATION_NAMES: Record<number, string> = {
  1: "Actuator Assembly",
  2: "Dyno Test Bench",
  3: "Vision Inspection",
  4: "Final QA",
};
