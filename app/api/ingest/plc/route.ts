import "@/lib/manufacturing/init";
import { emitProductionEvent } from "@/lib/manufacturing/bus";
import type { PlcEvent, StationStatus } from "@/lib/manufacturing/types";

const VALID_STATUSES: StationStatus[] = ["running", "idle", "fault"];

interface PlcPayload {
  serial: string;
  stationId: number;
  status: StationStatus;
  cycleTimeSec: number;
  yieldPct: number;
  temperatureC: number;
}

function isPlcPayload(body: unknown): body is PlcPayload {
  if (typeof body !== "object" || body === null) return false;
  const b = body as Record<string, unknown>;
  return (
    typeof b.serial === "string" &&
    typeof b.stationId === "number" &&
    typeof b.status === "string" &&
    VALID_STATUSES.includes(b.status as StationStatus) &&
    typeof b.cycleTimeSec === "number" &&
    typeof b.yieldPct === "number" &&
    typeof b.temperatureC === "number"
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }

  if (!isPlcPayload(body)) {
    return Response.json({ error: "missing or invalid fields" }, { status: 400 });
  }

  const event: PlcEvent = {
    kind: "plc",
    ...body,
    timestamp: new Date().toISOString(),
  };

  emitProductionEvent(event);
  return Response.json({ ok: true });
}
