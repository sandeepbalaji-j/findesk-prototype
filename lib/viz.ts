/**
 * Chart foundations (9 Nov 2026). Every Recharts chart reads its colours,
 * marks and axes from here, so charts look like one system. The colours are
 * CSS variables defined in styles/system.css ("Data visualisation"), with
 * light and dark steps validated for colour-blind separation.
 *
 * Rules:
 *  - Series take VIZ.series in order: blue, teal, violet, orange, magenta.
 *    Never cycle; a sixth series folds into "Other" (VIZ.neutral).
 *  - VIZ.neutral is for comparison (last period, an estimate), never a
 *    series of its own.
 *  - Status colours are never series colours.
 *  - One y-axis per chart. Bars: 4px rounded data end, 2px gap. Lines: 2px.
 */
export const VIZ = {
  series: [
    "var(--viz-1)",
    "var(--viz-2)",
    "var(--viz-3)",
    "var(--viz-4)",
    "var(--viz-5)",
  ],
  neutral: "var(--viz-neutral)",
  grid: "var(--viz-grid)",
  axis: "var(--viz-axis)",
  label: "var(--viz-label)",
} as const;

/** Recessive axes: no axis line or ticks on Y, a hairline baseline on X. */
export const X_AXIS = {
  tickLine: false,
  axisLine: { stroke: VIZ.axis },
  tick: { fill: VIZ.label }, // size: system.css (caption role)
  tickMargin: 8,
} as const;
export const Y_AXIS = {
  tickLine: false,
  axisLine: false,
  tick: { fill: VIZ.label }, // size: system.css (caption role)
  width: 48,
} as const;
export const GRID = { stroke: VIZ.grid, vertical: false } as const;

export const BAR = {
  radius: [4, 4, 0, 0] as [number, number, number, number],
  maxBarSize: 40,
  isAnimationActive: false,
};
/** Gap between bars in a group, and between groups. */
export const BAR_GROUP = { barGap: 2, barCategoryGap: "24%" } as const;
export const LINE = {
  strokeWidth: 2,
  dot: false,
  activeDot: { r: 4, strokeWidth: 2, stroke: "var(--pi-surface-panel)" },
  isAnimationActive: false,
} as const;

export const LEGEND = {
  iconType: "square" as const,
  iconSize: 8,
  wrapperStyle: { paddingTop: 8 },
};
export const TOOLTIP = {
  cursor: { fill: "var(--pi-fill)" },
  contentStyle: {
    borderRadius: 8,
    border: "1px solid var(--pi-line-2)",
    background: "var(--pi-surface-panel)",
    boxShadow: "var(--elevation-2)",
    padding: "8px 12px",
  },
  labelStyle: { color: "var(--pi-ink)", fontWeight: 600 },
  itemStyle: { color: "var(--pi-body)" },
};

/**
 * Indian compact money for axes: ₹ with K, L or Cr. Zero reads "0", and a
 * small value keeps a sensible unit instead of "0L".
 */
export const compactRupees = (n: number) => {
  const a = Math.abs(n);
  const sign = n < 0 ? "−" : "";
  const fix = (v: number) => Number(v.toFixed(v < 10 ? 1 : 0)).toString();
  if (a === 0) return "0";
  if (a >= 1e7) return `${sign}${fix(a / 1e7)}Cr`;
  if (a >= 1e5) return `${sign}${fix(a / 1e5)}L`;
  if (a >= 1e3) return `${sign}${fix(a / 1e3)}K`;
  return `${sign}${Math.round(a)}`;
};
