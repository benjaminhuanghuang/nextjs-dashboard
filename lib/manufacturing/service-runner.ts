export type ServiceStatus = "stopped" | "running";

interface ServiceState {
  timer: ReturnType<typeof setInterval> | null;
  status: ServiceStatus;
}

declare global {
  var __manufacturingServices: Record<string, ServiceState> | undefined;
}

const registry = globalThis.__manufacturingServices ?? {};
globalThis.__manufacturingServices = registry;

export interface Service {
  name: string;
  start(): void;
  stop(): void;
  status(): ServiceStatus;
}

// Runs tick() on an interval, in-process. Backed by a globalThis registry so
// start/stop state survives Next.js dev's module hot-reload, the same way
// lib/manufacturing/bus.ts keeps its EventEmitter alive across reloads.
export function createService(name: string, tick: () => void, intervalMs: number): Service {
  if (!registry[name]) {
    registry[name] = { timer: null, status: "stopped" };
  }
  const state = registry[name];

  return {
    name,
    start() {
      if (state.timer) return;
      tick();
      state.timer = setInterval(tick, intervalMs);
      state.status = "running";
    },
    stop() {
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
      }
      state.status = "stopped";
    },
    status() {
      return state.status;
    },
  };
}
