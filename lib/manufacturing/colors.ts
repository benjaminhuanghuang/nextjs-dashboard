// Validated via the dataviz skill's palette validator (adjacent-pairs CVD +
// contrast checks pass for both the light and dark steps of this ordering).
export const SERIES_COLORS_LIGHT: Record<number, string> = {
  1: "#257de0",
  2: "#f47230",
  3: "#00b894",
  4: "#f2a600",
};

export const SERIES_COLORS_DARK: Record<number, string> = {
  1: "#338ced",
  2: "#e76624",
  3: "#00a888",
  4: "#d28e05",
};

// Status colors are fixed across modes (both clear 3:1 on their respective
// surfaces), so there's only one set.
export const STATUS_COLORS = {
  running: "#0aac23",
  idle: "#fbb315",
  fault: "#dc3c3d",
} as const;

export const CHART_CHROME_LIGHT = {
  grid: "#e7e7e7",
  axis: "#c2c2c2",
  ink: "#666666",
};

export const CHART_CHROME_DARK = {
  grid: "#303030",
  axis: "#474747",
  ink: "#9c9c9c",
};
