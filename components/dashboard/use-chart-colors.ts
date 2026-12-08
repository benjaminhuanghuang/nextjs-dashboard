"use client";

import { useTheme } from "next-themes";
import {
  CHART_CHROME_DARK,
  CHART_CHROME_LIGHT,
  SERIES_COLORS_DARK,
  SERIES_COLORS_LIGHT,
} from "@/lib/manufacturing/colors";

export function useChartColors() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return {
    series: isDark ? SERIES_COLORS_DARK : SERIES_COLORS_LIGHT,
    chrome: isDark ? CHART_CHROME_DARK : CHART_CHROME_LIGHT,
  };
}
