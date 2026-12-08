import "@/lib/manufacturing/init";
import { onProductionEvent } from "@/lib/manufacturing/bus";
import { metricsStore } from "@/lib/manufacturing/metrics-store";
import type { ProductionEvent } from "@/lib/manufacturing/types";

export async function GET() {
  const encoder = new TextEncoder();
  let unsubscribe: () => void;

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ type: "snapshot", ...metricsStore.snapshot() })}\n\n`
        )
      );

      unsubscribe = onProductionEvent((event: ProductionEvent) => {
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
          unsubscribe();
        }
      });
    },
    cancel() {
      unsubscribe?.();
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
