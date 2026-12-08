import { db } from "@/lib/db";
import { productionEvents } from "@/lib/db/schema";
import { asc, eq } from "drizzle-orm";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/units/[serial]">
) {
  const { serial } = await ctx.params;

  const events = await db
    .select()
    .from(productionEvents)
    .where(eq(productionEvents.serial, serial))
    .orderBy(asc(productionEvents.createdAt));

  return Response.json({ serial, events });
}
