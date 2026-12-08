import "@/lib/manufacturing/init";
import { emitProductionEvent } from "@/lib/manufacturing/bus";
import type { DynoEvent } from "@/lib/manufacturing/types";

interface DynoPayload {
  serial: string;
  stationId: number;
  torqueNm: number;
  rpm: number;
  cycleTimeSec: number;
  passed: boolean;
}

function isDynoPayload(body: unknown): body is DynoPayload {
  if (typeof body !== "object" || body === null) return false;
  const b = body as Record<string, unknown>;
  return (
    typeof b.serial === "string" &&
    typeof b.stationId === "number" &&
    typeof b.torqueNm === "number" &&
    typeof b.rpm === "number" &&
    typeof b.cycleTimeSec === "number" &&
    typeof b.passed === "boolean"
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }

  if (!isDynoPayload(body)) {
    return Response.json({ error: "missing or invalid fields" }, { status: 400 });
  }

  const event: DynoEvent = {
    kind: "dyno",
    ...body,
    timestamp: new Date().toISOString(),
  };

  emitProductionEvent(event);
  return Response.json({ ok: true });
}
