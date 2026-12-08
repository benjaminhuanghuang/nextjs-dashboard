"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts";
import { RefreshCw, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STATION_NAMES } from "@/lib/manufacturing/types";
import { useChartColors } from "@/components/dashboard/use-chart-colors";

interface EventRow {
  id: number;
  kind: string;
  serial: string;
  stationId: number;
  status: string | null;
  cycleTimeSec: number | null;
  yieldPct: number | null;
  temperatureC: number | null;
  torqueNm: number | null;
  rpm: number | null;
  passed: boolean | null;
  createdAt: string;
}

const STATION_OPTIONS = Object.entries(STATION_NAMES);

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function describeRow(row: EventRow): string {
  if (row.kind === "dyno") {
    return `${row.torqueNm} Nm @ ${row.rpm} rpm (${row.passed ? "pass" : "fail"})`;
  }
  return `${row.status}, yield ${row.yieldPct}%, ${row.temperatureC}°C`;
}

export function HistoryBrowser() {
  const [stationId, setStationId] = useState("all");
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [serial, setSerial] = useState("");
  const [rows, setRows] = useState<EventRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { series: seriesColors, chrome } = useChartColors();

  // setRows/setError run inside the .then()/.catch() continuations (separate
  // closures from fetchEvents' own body) rather than synchronously at the top
  // of this function, so the effect below only ever subscribes to the fetch's
  // eventual result instead of calling setState directly in the effect body.
  const fetchEvents = useCallback(() => {
    const params = new URLSearchParams();
    if (stationId !== "all") params.set("stationId", stationId);
    if (kind !== "all") params.set("kind", kind);
    if (status !== "all") params.set("status", status);
    if (serial.trim()) params.set("serial", serial.trim());
    params.set("limit", "200");

    fetch(`/api/events?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) {
          setError(`Request failed (${res.status})`);
          setRows([]);
          return;
        }
        const data: { events: EventRow[] } = await res.json();
        setError(null);
        setRows(data.events);
      })
      .catch(() => {
        setError("Network error");
        setRows([]);
      });
  }, [stationId, kind, status, serial]);

  useEffect(() => {
    fetchEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stationId, kind, status]);

  const data = rows ?? [];
  const avgCycle = average(
    data.map((r) => r.cycleTimeSec).filter((v): v is number => v != null)
  );
  const dynoRows = data.filter((r) => r.kind === "dyno");
  const passRate =
    dynoRows.length > 0
      ? (dynoRows.filter((r) => r.passed).length / dynoRows.length) * 100
      : null;
  const faultCount = data.filter((r) => r.status === "fault").length;

  const stationCounts = STATION_OPTIONS.map(([id, name]) => ({
    stationId: Number(id),
    name,
    count: data.filter((r) => r.stationId === Number(id)).length,
  }));

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filters</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Station</span>
            <Select value={stationId} onValueChange={(value) => setStationId(value ?? "all")}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All stations</SelectItem>
                {STATION_OPTIONS.map(([id, name]) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Kind</span>
            <Select value={kind} onValueChange={(value) => setKind(value ?? "all")}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All kinds</SelectItem>
                <SelectItem value="dyno">Dyno</SelectItem>
                <SelectItem value="plc">PLC</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Status</span>
            <Select value={status} onValueChange={(value) => setStatus(value ?? "all")}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any status</SelectItem>
                <SelectItem value="running">Running</SelectItem>
                <SelectItem value="idle">Idle</SelectItem>
                <SelectItem value="fault">Fault</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              fetchEvents();
            }}
          >
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Serial</span>
              <Input
                value={serial}
                onChange={(e) => setSerial(e.target.value)}
                placeholder="UNIT-704311"
                className="w-40"
              />
            </div>
            <Button type="submit" variant="secondary">
              <Search className="size-4" />
            </Button>
          </form>

          <Button type="button" variant="outline" onClick={() => fetchEvents()}>
            <RefreshCw className="size-4" /> Refresh
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Events
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">{data.length}</p>
            <p className="text-sm text-muted-foreground">matching filters</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Avg Cycle Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">
              {avgCycle != null ? `${avgCycle.toFixed(1)}s` : "—"}
            </p>
            <p className="text-sm text-muted-foreground">across result set</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Dyno Pass Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">
              {passRate != null ? `${passRate.toFixed(0)}%` : "—"}
            </p>
            <p className="text-sm text-muted-foreground">{dynoRows.length} dyno tests</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Faults
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">{faultCount}</p>
            <p className="text-sm text-muted-foreground">PLC fault readings</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Events by station</CardTitle>
        </CardHeader>
        <CardContent className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stationCounts}>
              <CartesianGrid stroke={chrome.grid} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: chrome.ink }} />
              <YAxis tick={{ fontSize: 12, fill: chrome.ink }} allowDecimals={false} />
              <Tooltip />
              <Bar
                dataKey="count"
                radius={[4, 4, 0, 0]}
                shape={(props: BarShapeProps) => {
                  const payload = props.payload as { stationId: number };
                  return <Rectangle {...props} fill={seriesColors[payload.stationId]} />;
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Events ({data.length})</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {error && <p className="text-sm text-[#dc3c3d]">{error}</p>}
          {!error && data.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {rows === null ? "Loading…" : "No events match these filters."}
            </p>
          )}
          {!error && data.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-1 pr-4">Time</th>
                  <th className="py-1 pr-4">Serial</th>
                  <th className="py-1 pr-4">Station</th>
                  <th className="py-1 pr-4">Kind</th>
                  <th className="py-1 pr-4">Detail</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row) => (
                  <tr key={row.id} className="border-b last:border-0">
                    <td className="py-1 pr-4 tabular-nums">
                      {new Date(row.createdAt).toLocaleString()}
                    </td>
                    <td className="py-1 pr-4">
                      <Badge variant="secondary">{row.serial}</Badge>
                    </td>
                    <td className="py-1 pr-4">
                      {STATION_NAMES[row.stationId] ?? `Station ${row.stationId}`}
                    </td>
                    <td className="py-1 pr-4">{row.kind}</td>
                    <td className="py-1 pr-4">{describeRow(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
