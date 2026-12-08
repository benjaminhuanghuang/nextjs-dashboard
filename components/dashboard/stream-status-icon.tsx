"use client";

import { Wifi, WifiOff } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function StreamStatusIcon({ connected }: { connected: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger>
        {connected ? (
          <Wifi className="size-4 text-[#0aac23]" />
        ) : (
          <WifiOff className="size-4 text-[#dc3c3d]" />
        )}
      </TooltipTrigger>
      <TooltipContent>
        {connected ? "Connected (SSE)" : "Connecting…"}
      </TooltipContent>
    </Tooltip>
  );
}
