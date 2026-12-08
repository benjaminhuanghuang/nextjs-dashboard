"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Status = { kind: "idle" } | { kind: "success"; deleted: number } | { kind: "error"; message: string };

export function ClearDataButton() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function clearAll() {
    setPending(true);
    try {
      const res = await fetch("/api/events", { method: "DELETE" });
      if (!res.ok) {
        setStatus({ kind: "error", message: `Request failed (${res.status})` });
        return;
      }
      const data: { deleted: number } = await res.json();
      setStatus({ kind: "success", deleted: data.deleted });
    } catch {
      setStatus({ kind: "error", message: "Network error" });
    } finally {
      setPending(false);
      setOpen(false);
    }
  }

  return (
    <Card className="border-[#dc3c3d]/30">
      <CardHeader>
        <CardTitle className="text-base">Danger zone</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          Deletes every row in <code>dyno_events</code> and <code>plc_events</code>{" "}
          (Neon) and resets the live metrics store — Line Watcher and History
          Data both go back to empty. Does not stop the simulators above.
        </p>
        <AlertDialog open={open} onOpenChange={setOpen}>
          <AlertDialogTrigger
            render={<Button variant="destructive" className="w-fit" disabled={pending} />}
          >
            <Trash2 className="size-4" /> Clear all data
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Clear all production data?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently deletes every persisted event from Postgres
                and clears the live dashboard state. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={clearAll} disabled={pending}>
                {pending ? "Deleting…" : "Yes, delete everything"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {status.kind === "success" && (
          <p className="text-sm text-[#0aac23]">
            Cleared {status.deleted} event{status.deleted === 1 ? "" : "s"}.
          </p>
        )}
        {status.kind === "error" && (
          <p className="text-sm text-[#dc3c3d]">{status.message}</p>
        )}
      </CardContent>
    </Card>
  );
}
