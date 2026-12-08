import { db } from "@/lib/db";
import { dynoEvents, plcEvents } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/units/[serial]">
) {
  const { serial } = await ctx.params;

  const [dynoRows, plcRows] = await Promise.all([
    db.select().from(dynoEvents).where(eq(dynoEvents.serial, serial)),
    db.select().from(plcEvents).where(eq(plcEvents.serial, serial)),
  ]);

  const events = [
    ...dynoRows.map((row) => ({ ...row, kind: "dyno" as const })),
    ...plcRows.map((row) => ({ ...row, kind: "plc" as const })),
  ].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  return Response.json({ serial, events });
}
