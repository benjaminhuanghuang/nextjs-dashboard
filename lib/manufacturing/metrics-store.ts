import { onProductionEvent } from "./bus";
import { STATION_NAMES, type ProductionEvent } from "./types";

export interface StationLiveState {
  stationId: number;
  name: string;
  kind: "dyno" | "plc";
  lastSerial: string;
  updatedAt: string;
  status?: "running" | "idle" | "fault";
  cycleTimeSec?: number;
  yieldPct?: number;
  temperatureC?: number;
  torqueNm?: number;
  rpm?: number;
  passed?: boolean;
}

const RECENT_EVENTS_LIMIT = 50;

class MetricsStore {
  stations = new Map<number, StationLiveState>();
  recentEvents: ProductionEvent[] = [];

  constructor() {
    onProductionEvent((event) => this.ingest(event));
  }

  private ingest(event: ProductionEvent) {
    const base = {
      stationId: event.stationId,
      name: STATION_NAMES[event.stationId] ?? `Station ${event.stationId}`,
      kind: event.kind,
      lastSerial: event.serial,
      updatedAt: event.timestamp,
    };

    if (event.kind === "plc") {
      this.stations.set(event.stationId, {
        ...base,
        status: event.status,
        cycleTimeSec: event.cycleTimeSec,
        yieldPct: event.yieldPct,
        temperatureC: event.temperatureC,
      });
    } else {
      this.stations.set(event.stationId, {
        ...base,
        torqueNm: event.torqueNm,
        rpm: event.rpm,
        cycleTimeSec: event.cycleTimeSec,
        passed: event.passed,
      });
    }

    this.recentEvents = [event, ...this.recentEvents].slice(0, RECENT_EVENTS_LIMIT);
  }

  snapshot() {
    return {
      stations: Array.from(this.stations.values()).sort(
        (a, b) => a.stationId - b.stationId
      ),
      recentEvents: this.recentEvents,
    };
  }

  reset() {
    this.stations.clear();
    this.recentEvents = [];
  }
}

declare global {
  var __metricsStore: MetricsStore | undefined;
}

export const metricsStore = globalThis.__metricsStore ?? new MetricsStore();
globalThis.__metricsStore = metricsStore;
