import "@/lib/manufacturing/init";
import { onProductionEvent, onProductionReset } from "@/lib/manufacturing/bus";
import { metricsStore } from "@/lib/manufacturing/metrics-store";
import type { ProductionEvent } from "@/lib/manufacturing/types";

export async function GET() {
  const encoder = new TextEncoder();
  let unsubscribeEvent: () => void;
  let unsubscribeReset: () => void;

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ type: "snapshot", ...metricsStore.snapshot() })}\n\n`
        )
      );

      unsubscribeEvent = onProductionEvent((event: ProductionEvent) => {
        try {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "event",
                event,
                stations: metricsStore.snapshot().stations,
              })}\n\n`
            )
          );
        } catch {
          unsubscribeEvent();
          unsubscribeReset();
        }
      });

      unsubscribeReset = onProductionReset(() => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "reset" })}\n\n`));
        } catch {
          unsubscribeEvent();
          unsubscribeReset();
        }
      });
    },
    cancel() {
      unsubscribeEvent?.();
      unsubscribeReset?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
