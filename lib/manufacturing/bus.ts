import { EventEmitter } from "node:events";
import type { ProductionEvent } from "./types";

export const PRODUCTION_EVENT = "production-event";
export const PRODUCTION_RESET = "production-reset";

declare global {
  var __productionEventBus: EventEmitter | undefined;
}

export const eventBus = globalThis.__productionEventBus ?? new EventEmitter();
eventBus.setMaxListeners(50);
globalThis.__productionEventBus = eventBus;

export function emitProductionEvent(event: ProductionEvent) {
  eventBus.emit(PRODUCTION_EVENT, event);
}

export function onProductionEvent(listener: (event: ProductionEvent) => void) {
  eventBus.on(PRODUCTION_EVENT, listener);
  return () => eventBus.off(PRODUCTION_EVENT, listener);
}

export function emitProductionReset() {
  eventBus.emit(PRODUCTION_RESET);
}

export function onProductionReset(listener: () => void) {
  eventBus.on(PRODUCTION_RESET, listener);
  return () => eventBus.off(PRODUCTION_RESET, listener);
}
