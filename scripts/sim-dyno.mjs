const INGEST_URL = process.env.INGEST_URL ?? "http://localhost:3000/api/ingest/dyno";
const STATION_ID = 2;
const TICK_MS = 2500;

// Buckets by wall-clock time so this independent process and sim-plc.mjs
// stamp events for the "same" unit without any shared state between them.
function serialForNow() {
  return `UNIT-${Math.floor(Date.now() / TICK_MS)}`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

let torque = 48;

async function tick() {
  torque = clamp(torque + (Math.random() - 0.5) * 2, 38, 60);
  const torqueNm = Math.round((torque + (Math.random() - 0.5) * 4) * 10) / 10;
  const rpm = Math.round(1200 + (Math.random() - 0.5) * 150);
  const cycleTimeSec = Math.round((34 + (Math.random() - 0.5) * 4) * 10) / 10;
  const passed = torqueNm > 40 && torqueNm < 58 && Math.random() > 0.05;

  const body = {
    serial: serialForNow(),
    stationId: STATION_ID,
    torqueNm,
    rpm,
    cycleTimeSec,
    passed,
  };

  try {
    const res = await fetch(INGEST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      console.error(`[sim-dyno] ingest rejected: ${res.status}`);
    }
  } catch (error) {
    console.error("[sim-dyno] ingest error", error.message);
  }
}

console.log(`[sim-dyno] posting to ${INGEST_URL} every ${TICK_MS}ms`);
tick();
setInterval(tick, TICK_MS);
