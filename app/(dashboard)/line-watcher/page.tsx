import { Badge } from "@/components/ui/badge";
import { LiveDashboard } from "@/components/dashboard/live-dashboard";

export default function LineWatcherPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">Line Watcher</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Live view over Server-Sent Events. Turn simulators on from{" "}
          <span className="font-medium">Data Source</span> to generate traffic —
          readings flow through an in-process event bus, out to this page, and
          into Postgres in parallel.
        </p>
      </div>
      <LiveDashboard />
    </div>
  );
}
