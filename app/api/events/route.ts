import { db } from "@/lib/db";
import { productionEvents } from "@/lib/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { emitProductionReset } from "@/lib/manufacturing/bus";
import { metricsStore } from "@/lib/manufacturing/metrics-store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const stationId = url.searchParams.get("stationId");
  const kind = url.searchParams.get("kind");
  const status = url.searchParams.get("status");
  const serial = url.searchParams.get("serial");
  const limitParam = Number(url.searchParams.get("limit") ?? "100");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 500) : 100;

  const conditions = [];
  if (stationId) conditions.push(eq(productionEvents.stationId, Number(stationId)));
  if (kind) conditions.push(eq(productionEvents.kind, kind));
  if (status) conditions.push(eq(productionEvents.status, status));
  if (serial) conditions.push(eq(productionEvents.serial, serial));

  const events = await db
    .select()
    .from(productionEvents)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(productionEvents.createdAt))
    .limit(limit);

  return Response.json({ events });
}

export async function DELETE() {
  const deleted = await db
    .delete(productionEvents)
    .returning({ id: productionEvents.id });
  metricsStore.reset();
  emitProductionReset();
  return Response.json({ ok: true, deleted: deleted.length });
}
