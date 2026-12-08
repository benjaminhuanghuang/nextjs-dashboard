import { db } from "@/lib/db";
import { dynoEvents, plcEvents } from "@/lib/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { emitProductionReset } from "@/lib/manufacturing/bus";
import { metricsStore } from "@/lib/manufacturing/metrics-store";

type EventRow = {
  id: number;
  kind: "dyno" | "plc";
  serial: string;
  stationId: number;
  status: string | null;
  cycleTimeSec: number;
  yieldPct: number | null;
  torqueNm: number | null;
  rpm: number | null;
  passed: boolean | null;
  createdAt: Date;
};

async function queryDynoRows(stationId: number | null, serial: string | null, limit: number): Promise<EventRow[]> {
  const conditions = [];
  if (stationId != null) conditions.push(eq(dynoEvents.stationId, stationId));
  if (serial) conditions.push(eq(dynoEvents.serial, serial));

  const rows = await db
    .select()
    .from(dynoEvents)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(dynoEvents.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    kind: "dyno" as const,
    serial: row.serial,
    stationId: row.stationId,
    status: null,
    cycleTimeSec: row.cycleTimeSec,
    yieldPct: null,
    torqueNm: row.torqueNm,
    rpm: row.rpm,
    passed: row.passed,
    createdAt: row.createdAt,
  }));
}

async function queryPlcRows(
  stationId: number | null,
  status: string | null,
  serial: string | null,
  limit: number
): Promise<EventRow[]> {
  const conditions = [];
  if (stationId != null) conditions.push(eq(plcEvents.stationId, stationId));
  if (status) conditions.push(eq(plcEvents.status, status));
  if (serial) conditions.push(eq(plcEvents.serial, serial));

  const rows = await db
    .select()
    .from(plcEvents)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(plcEvents.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    kind: "plc" as const,
    serial: row.serial,
    stationId: row.stationId,
    status: row.status,
    cycleTimeSec: row.cycleTimeSec,
    yieldPct: row.yieldPct,
    torqueNm: null,
    rpm: null,
    passed: null,
    createdAt: row.createdAt,
  }));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const stationIdParam = url.searchParams.get("stationId");
  const stationId = stationIdParam ? Number(stationIdParam) : null;
  const kind = url.searchParams.get("kind");
  const status = url.searchParams.get("status");
  const serial = url.searchParams.get("serial");
  const limitParam = Number(url.searchParams.get("limit") ?? "100");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 500) : 100;

  // Dyno events carry no status, so a status filter can only ever match PLC rows.
  const wantDyno = kind !== "plc" && !status;
  const wantPlc = kind !== "dyno";

  const [dynoRows, plcRows] = await Promise.all([
    wantDyno ? queryDynoRows(stationId, serial, limit) : Promise.resolve([]),
    wantPlc ? queryPlcRows(stationId, status, serial, limit) : Promise.resolve([]),
  ]);

  const events = [...dynoRows, ...plcRows]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);

  return Response.json({ events });
}

export async function DELETE() {
  const [deletedDyno, deletedPlc] = await Promise.all([
    db.delete(dynoEvents).returning({ id: dynoEvents.id }),
    db.delete(plcEvents).returning({ id: plcEvents.id }),
  ]);
  metricsStore.reset();
  emitProductionReset();
  return Response.json({ ok: true, deleted: deletedDyno.length + deletedPlc.length });
}
