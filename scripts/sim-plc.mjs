const INGEST_URL = process.env.INGEST_URL ?? "http://localhost:3000/api/ingest/plc";
const TICK_MS = 2500;

const STATIONS = [
  { stationId: 1, name: "Actuator Assembly", baselineCycle: 21 },
  { stationId: 3, name: "Vision Inspection", baselineCycle: 12 },
  { stationId: 4, name: "Final QA", baselineCycle: 18 },
];

// Same bucketing trick as sim-dyno.mjs, so both scripts refer to one "unit"
// moving through the line without any direct coordination between processes.
function serialForNow() {
  return `UNIT-${Math.floor(Date.now() / TICK_MS)}`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

const state = new Map(
  STATIONS.map((s) => [
    s.stationId,
    { cycleTimeSec: s.baselineCycle, yieldPct: 97, temperatureC: 38, faultTicksRemaining: 0 },
  ])
);

async function tickStation(station) {
  const s = state.get(station.stationId);
  let status = "running";

  if (s.faultTicksRemaining > 0) {
    s.faultTicksRemaining -= 1;
    status = s.faultTicksRemaining > 0 ? "fault" : "running";
  } else if (Math.random() < 0.02) {
    status = "fault";
    s.faultTicksRemaining = 2 + Math.floor(Math.random() * 3);
  } else if (Math.random() < 0.08) {
    status = "idle";
  }

  s.cycleTimeSec = clamp(
    s.cycleTimeSec + (Math.random() - 0.5) * 2,
    station.baselineCycle * 0.85,
    station.baselineCycle * 1.4
  );
  s.yieldPct = clamp(
    s.yieldPct + (Math.random() - 0.5) * 1.5 - (status === "fault" ? 6 : 0),
    82,
    99.5
  );
  s.temperatureC = clamp(s.temperatureC + (Math.random() - 0.5) * 1.2, 32, 52);

  const body = {
    serial: serialForNow(),
    stationId: station.stationId,
    status,
    cycleTimeSec: Math.round(s.cycleTimeSec * 10) / 10,
    yieldPct: Math.round(s.yieldPct * 10) / 10,
    temperatureC: Math.round(s.temperatureC * 10) / 10,
  };

  try {
    const res = await fetch(INGEST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      console.error(`[sim-plc] ingest rejected for ${station.name}: ${res.status}`);
    }
  } catch (error) {
    console.error(`[sim-plc] ingest error for ${station.name}`, error.message);
  }
}

console.log(`[sim-plc] posting to ${INGEST_URL} every ${TICK_MS}ms for ${STATIONS.length} stations`);
function tickAll() {
  STATIONS.forEach(tickStation);
}
tickAll();
setInterval(tickAll, TICK_MS);
