import { ClearDataButton } from "@/components/dashboard/clear-data-button";
import { ServiceToggles } from "@/components/dashboard/service-toggles";

export default function DataSourcePage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Data Source</h1>
        <p className="text-sm text-muted-foreground">
          These switches start and stop in-process simulators that emit onto
          the shared event bus (<code>lib/manufacturing/bus.ts</code>) — the
          same bus the REST ingest endpoints publish to. Each simulator is
          also runnable as a standalone process over HTTP:{" "}
          <code>pnpm sim:dyno</code> / <code>pnpm sim:plc</code>.
        </p>
      </div>

      <ServiceToggles />
      <ClearDataButton />
    </div>
  );
}
