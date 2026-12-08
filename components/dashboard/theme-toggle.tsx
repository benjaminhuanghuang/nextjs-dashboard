"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

const CYCLE: Array<"light" | "dark" | "system"> = ["light", "dark", "system"];
const ICON = { light: Sun, dark: Moon, system: Monitor } as const;

function subscribeNever() {
  return () => {};
}

// Server has no notion of the stored theme preference, so getServerSnapshot
// (and the first client render, to match it for hydration) reports
// unmounted; only the render after hydration flips to true.
function useHasMounted() {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useHasMounted();

  const current = (theme as (typeof CYCLE)[number] | undefined) ?? "system";
  const Icon = mounted ? ICON[current] : Monitor;

  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-8"
      title={`Theme: ${current}`}
      onClick={() => {
        const next = CYCLE[(CYCLE.indexOf(current) + 1) % CYCLE.length];
        setTheme(next);
      }}
    >
      <Icon className="size-4" />
    </Button>
  );
}
