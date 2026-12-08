import "@/lib/manufacturing/init";
import { dynoService } from "@/lib/manufacturing/dyno-service";
import { plcService } from "@/lib/manufacturing/plc-service";
import type { Service } from "@/lib/manufacturing/service-runner";

const SERVICES: Record<string, Service> = {
  dyno: dynoService,
  plc: plcService,
};

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/services/[name]">
) {
  const { name } = await ctx.params;
  const service = SERVICES[name];
  if (!service) {
    return Response.json({ error: "unknown service" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }

  const action = (body as { action?: string } | null)?.action;
  if (action !== "start" && action !== "stop") {
    return Response.json({ error: "action must be 'start' or 'stop'" }, { status: 400 });
  }

  service[action]();
  return Response.json({ name, status: service.status() });
}
