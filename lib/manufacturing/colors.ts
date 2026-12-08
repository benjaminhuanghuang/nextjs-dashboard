// Validated via the dataviz skill's palette validator (adjacent-pairs CVD +
// contrast checks pass for both the light and dark steps of this ordering).
export const SERIES_COLORS: Record<number, string> = {
  1: "#257de0",
  2: "#f47230",
  3: "#00b894",
  4: "#f2a600",
};

export const STATUS_COLORS = {
  running: "#0aac23",
  idle: "#fbb315",
  fault: "#dc3c3d",
} as const;
