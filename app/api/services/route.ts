import { connection } from "next/server";
import "@/lib/manufacturing/init";
import { dynoService } from "@/lib/manufacturing/dyno-service";
import { plcService } from "@/lib/manufacturing/plc-service";

export async function GET() {
  // Status is read straight out of in-memory state, not a DB/fetch call, so
  // Cache Components has nothing to flag it as dynamic on its own — force it
  // per the docs' better-sqlite3 pattern, or a stale build-time snapshot gets
  // served in production instead of the live toggle state.
  await connection();
  return Response.json({
    dyno: dynoService.status(),
    plc: plcService.status(),
  });
}
