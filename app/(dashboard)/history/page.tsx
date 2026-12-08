import { HistoryBrowser } from "@/components/dashboard/history-browser";

export default function HistoryPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">History Data</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Browse, filter, and summarize everything the DB writer has
          persisted to Postgres (<code>GET /api/events</code>).
        </p>
      </div>

      <HistoryBrowser />
    </div>
  );
}
