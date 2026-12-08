"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Gauge,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { STATION_NAMES, type ProductionEvent } from "@/lib/manufacturing/types";
import type { StationLiveState } from "@/lib/manufacturing/metrics-store";
import { STATUS_COLORS } from "@/lib/manufacturing/colors";
import { useChartColors } from "@/components/dashboard/use-chart-colors";

const HISTORY_LENGTH = 30;
const EVENT_LOG_LIMIT = 30;
const SERIALS_TRACKED_LIMIT = 200;

type SnapshotMessage = {
  type: "snapshot";
  stations: StationLiveState[];
  recentEvents: ProductionEvent[];
};
type EventMessage = {
  type: "event";
  event: ProductionEvent;
  stations: StationLiveState[];
};
type ResetMessage = { type: "reset" };
type StreamMessage = SnapshotMessage | EventMessage | ResetMessage;

interface ChartPoint {
  seq: number;
  [stationName: string]: number;
}

function StatusBadge({ status }: { status: StationLiveState["status"] }) {
  if (status === "running") {
    return (
      <Badge className="gap-1 text-white" style={{ backgroundColor: STATUS_COLORS.running }}>
        <CheckCircle2 className="size-3.5" /> Running
      </Badge>
    );
  }
  if (status === "idle") {
    return (
      <Badge className="gap-1 text-[#0b0b0b]" style={{ backgroundColor: STATUS_COLORS.idle }}>
        <CircleDot className="size-3.5" /> Idle
      </Badge>
    );
  }
  return (
    <Badge className="gap-1 text-white" style={{ backgroundColor: STATUS_COLORS.fault }}>
      <AlertOctagon className="size-3.5" /> Fault
    </Badge>
  );
}

function PassBadge({ passed }: { passed?: boolean }) {
  if (passed) {
    return (
      <Badge className="gap-1 text-white" style={{ backgroundColor: STATUS_COLORS.running }}>
        <CheckCircle2 className="size-3.5" /> Pass
      </Badge>
    );
  }
  return (
    <Badge className="gap-1 text-white" style={{ backgroundColor: STATUS_COLORS.fault }}>
      <AlertOctagon className="size-3.5" /> Fail
    </Badge>
  );
}

function EventIcon({ event }: { event: ProductionEvent }) {
  if (event.kind === "dyno") {
    return event.passed ? (
      <CheckCircle2 className="size-4 shrink-0 text-[#0aac23]" />
    ) : (
      <AlertOctagon className="size-4 shrink-0 text-[#dc3c3d]" />
    );
  }
  if (event.status === "fault") {
    return <AlertOctagon className="size-4 shrink-0 text-[#dc3c3d]" />;
  }
  if (event.status === "idle") {
    return <AlertTriangle className="size-4 shrink-0 text-[#fbb315]" />;
  }
  return <CheckCircle2 className="size-4 shrink-0 text-[#0aac23]" />;
}

function describeEvent(event: ProductionEvent): string {
  const name = STATION_NAMES[event.stationId] ?? `Station ${event.stationId}`;
  if (event.kind === "dyno") {
    return `${name} tested ${event.serial} — ${event.torqueNm} Nm @ ${event.rpm} rpm (${event.passed ? "pass" : "fail"})`;
  }
  return `${name} (${event.serial}) — ${event.status}, yield ${event.yieldPct}%`;
}

export function LiveDashboard() {
  const [stations, setStations] = useState<StationLiveState[]>([]);
  const [events, setEvents] = useState<ProductionEvent[]>([]);
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [serialsSeen, setSerialsSeen] = useState<string[]>([]);
  const [connected, setConnected] = useState(false);
  const { series: seriesColors, chrome } = useChartColors();

  useEffect(() => {
    const source = new EventSource("/api/stream");

    source.onopen = () => setConnected(true);
    source.onerror = () => setConnected(false);

    source.onmessage = (raw) => {
      const message: StreamMessage = JSON.parse(raw.data);

      if (message.type === "snapshot") {
        setStations(message.stations);
        setEvents(message.recentEvents.slice(0, EVENT_LOG_LIMIT));
        const seedRow: ChartPoint = { seq: 0 };
        for (const station of message.stations) {
          if (station.cycleTimeSec != null) {
            seedRow[station.name] = station.cycleTimeSec;
          }
        }
        setChartData([seedRow]);
        setSerialsSeen(
          Array.from(new Set(message.recentEvents.map((e) => e.serial))).slice(
            0,
            SERIALS_TRACKED_LIMIT
          )
        );
        return;
      }

      if (message.type === "reset") {
        setStations([]);
        setEvents([]);
        setChartData([]);
        setSerialsSeen([]);
        return;
      }

      setStations(message.stations);
      setEvents((prev) => [message.event, ...prev].slice(0, EVENT_LOG_LIMIT));
      setSerialsSeen((prev) =>
        prev.includes(message.event.serial)
          ? prev
          : [message.event.serial, ...prev].slice(0, SERIALS_TRACKED_LIMIT)
      );

      const stationName = STATION_NAMES[message.event.stationId] ?? `Station ${message.event.stationId}`;
      setChartData((prev) => {
        const prevRow = prev.at(-1) ?? { seq: 0 };
        const nextRow: ChartPoint = { ...prevRow, seq: prevRow.seq + 1 };
        nextRow[stationName] = message.event.cycleTimeSec;
        const next = [...prev, nextRow];
        return next.length > HISTORY_LENGTH ? next.slice(-HISTORY_LENGTH) : next;
      });
    };

    return () => source.close();
  }, []);

  const plcStations = stations.filter((s) => s.kind === "plc");
  const avgYield =
    plcStations.length > 0
      ? plcStations.reduce((sum, s) => sum + (s.yieldPct ?? 0), 0) / plcStations.length
      : null;

  const dynoEvents = events.filter((e) => e.kind === "dyno");
  const passRate =
    dynoEvents.length > 0
      ? (dynoEvents.filter((e) => e.kind === "dyno" && e.passed).length / dynoEvents.length) * 100
      : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Units Tracked
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">{serialsSeen.length}</p>
            <p className="text-sm text-muted-foreground">distinct serials, this session</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Avg Yield (PLC)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">
              {avgYield != null ? `${avgYield.toFixed(1)}%` : "—"}
            </p>
            <p className="text-sm text-muted-foreground">Actuator / Vision / QA</p>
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
            <p className="text-sm text-muted-foreground">last {dynoEvents.length} tests</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Stream
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            {connected ? (
              <Wifi className="size-5 text-[#0aac23]" />
            ) : (
              <WifiOff className="size-5 text-[#dc3c3d]" />
            )}
            <p className="text-sm">{connected ? "Connected (SSE)" : "Connecting…"}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stations.map((station) => (
          <Card key={station.stationId}>
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <CardTitle className="text-base">{station.name}</CardTitle>
              {station.kind === "plc" ? (
                <StatusBadge status={station.status} />
              ) : (
                <PassBadge passed={station.passed} />
              )}
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <p className="text-muted-foreground">Cycle</p>
                <p
                  className="tabular-nums font-medium"
                  style={{ color: seriesColors[station.stationId] }}
                >
                  {station.cycleTimeSec}s
                </p>
              </div>
              {station.kind === "plc" ? (
                <>
                  <div>
                    <p className="text-muted-foreground">Yield</p>
                    <p className="tabular-nums font-medium">{station.yieldPct}%</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Temp</p>
                    <p className="tabular-nums font-medium">{station.temperatureC}°C</p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-muted-foreground">Torque</p>
                    <p className="tabular-nums font-medium">{station.torqueNm} Nm</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">RPM</p>
                    <p className="tabular-nums font-medium">{station.rpm}</p>
                  </div>
                </>
              )}
              <div className="col-span-3 flex items-center gap-1 pt-1 text-xs text-muted-foreground">
                <Gauge className="size-3" /> last unit: {station.lastSerial ?? "—"}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Cycle time trend</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid stroke={chrome.grid} vertical={false} />
                <XAxis dataKey="seq" tick={{ fontSize: 12, fill: chrome.ink }} />
                <YAxis
                  tick={{ fontSize: 12, fill: chrome.ink }}
                  label={{
                    value: "seconds",
                    angle: -90,
                    position: "insideLeft",
                    fill: chrome.ink,
                    fontSize: 12,
                  }}
                />
                <Tooltip />
                <Legend />
                {Object.entries(STATION_NAMES).map(([stationId, name]) => (
                  <Line
                    key={name}
                    type="monotone"
                    dataKey={name}
                    stroke={seriesColors[Number(stationId)]}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Event log</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex max-h-72 flex-col gap-3 overflow-y-auto">
              {events.length === 0 && (
                <li className="text-sm text-muted-foreground">No events yet.</li>
              )}
              {events.map((event) => (
                <li
                  key={`${event.stationId}-${event.timestamp}`}
                  className="flex items-start gap-2 text-sm"
                >
                  <EventIcon event={event} />
                  <div>
                    <p>{describeEvent(event)}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
