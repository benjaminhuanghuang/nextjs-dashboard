# Dashboard

## Features

- Event driven architecture
- Realtime manufacturing metrics
- REST API

## Tech stacks

- Next.js 16 + React 19 + Tailwind CSS 4 + Shadcn/UI + Recharts
- PostgreSQL(Neon) + Drizzle

## Engineering

- husky + lint-staged + gitleaks

## Architecture

```mermaid
flowchart TD
    subgraph Producers["Producers (either path, or both)"]
        DynoService["Dyno service (in-process)<br/>lib/manufacturing/dyno-service.ts"]
        PlcService["PLC service (in-process)<br/>lib/manufacturing/plc-service.ts"]
        DynoScript["scripts/sim-dyno.mjs<br/>(standalone process)"]
        PlcScript["scripts/sim-plc.mjs<br/>(standalone process)"]
    end

    DataSource["Data Source page<br/>toggle switches"] -- "POST start/stop" --> DynoService
    DataSource -- "POST start/stop" --> PlcService

    DynoScript -- "POST" --> IngestDyno["/api/ingest/dyno"]
    PlcScript -- "POST" --> IngestPlc["/api/ingest/plc"]

    DynoService --> Bus
    PlcService --> Bus
    IngestDyno --> Bus
    IngestPlc --> Bus

    Bus["Event bus<br/>demo: node:events EventEmitter<br/>prod: Kafka / Redpanda"]

    Bus --> Metrics["Metrics store<br/>demo: in-memory Map<br/>prod: Redis (hash + Pub/Sub)"]
    Bus --> DBWriter["DB writer<br/>inserts every event"]

    Metrics --> SSE["SSE stream<br/>GET /api/stream"]
    SSE --> LineWatcher["Line Watcher page<br/>EventSource in browser"]

    DBWriter --> Neon[("demo: Postgres (Neon)<br/>dyno_events + plc_events<br/>prod split:<br/>MySQL → stations/serials/work-orders<br/>ClickHouse → event telemetry")]
    Neon --> EventsAPI["GET /api/events"]
    Neon --> UnitsAPI["GET /api/units/:serial"]
    EventsAPI --> History["History Data page"]
    UnitsAPI --> History
```

- **Producers** — either the in-process services (toggled from the Data Source page) or the standalone `pnpm sim:dyno` / `sim:plc` scripts (POSTing over REST). Both feed the same event bus. In a real plant the Dyno bench / PLCs would speak **OPC-UA, Modbus, or MQTT** rather than raw HTTP, with a gateway translating into the bus.
- **Event bus** — this demo uses a single in-process `EventEmitter`, which only works within one Node process. At industrial scale (many lines, many consumers, needs replay/audit) this becomes **Kafka or Redpanda**: durable, partitioned by station/line, survives consumer restarts, and lets the DB writer and SSE fan-out scale independently instead of sharing one process.
- **Metrics store** — here it's a plain `Map` in memory, which breaks the moment ingest and the dashboard aren't the same server instance. The production equivalent is **Redis**: a hash per station for "latest state" (sub-ms reads) plus Pub/Sub (or Streams) so any number of dashboard-serving instances can fan out live updates.
- **MySQL vs ClickHouse** — `dyno_events` and `plc_events` here are really two different workloads mashed into one Postgres instance:
  - **MySQL** (or Postgres) for low-volume, relational, transactional data: station/line configuration, unit serial master records, work orders, user accounts — things with foreign keys that need ACID writes.
  - **ClickHouse** for the high-volume, append-only telemetry itself (what `dyno_events` / `plc_events` actually store): a columnar OLAP store built for billions of rows and fast `GROUP BY station/time-bucket` aggregation, which is exactly the access pattern the History Data page's filters and bar chart use.
- **Metrics store / SSE** power the live Line Watcher view; **DB writer / Neon** power the History Data page.

## Web URL

<https://nextjs-dashboard-phi-amber-bx0h44syeb.vercel.app/>
