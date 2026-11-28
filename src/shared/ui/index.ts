/**
 * Reusable dashboard UI: one look for every role's dashboard (Branch Manager, Telecaller, ...).
 * Everything uses theme colors (light + dark) and works the same on Android and iOS.
 *
 *  Layout / cards
 *   - SurfaceCard    standard card shell (border, shadow, corners)
 *   - SectionCard    SurfaceCard + header (icon badge, title, subtitle, right slot)
 *   - KpiCard        compact KPI card for a grid (2 per row on phones, 3 on tablets)
 *   - StatCard       icon + label + value + caption
 *   - MetricTile     small metric inside a section (icon + LABEL, value, caption, extra content)
 *   - HeroStatCard   the one highlighted number of a section (gradient)
 *  Pieces
 *   - Pill / LinkPill / DateBadge
 *   - SectionLabel   group label; with `collapsible` it is a show / hide control (dropdown arrow)
 *   - useSessionToggle  remembers a section's open / closed state while the app runs
 *   - ProgressBar / SplitBar / SegmentedBar / RingGauge
 *  Helpers
 *   - tint (getTint, cardShadow), useGridColumns
 */
export { cardShadow, getTint } from './tint';
export type { Tint, TintColors } from './tint';
export { default as SurfaceCard } from './SurfaceCard';
export { default as SectionCard } from './SectionCard';
export { default as KpiCard } from './KpiCard';
export type { KpiCardProps } from './KpiCard';
export { default as StatCard } from './StatCard';
export type { StatCardProps } from './StatCard';
export { default as MetricTile } from './MetricTile';
export { default as HeroStatCard } from './HeroStatCard';
export { default as Pill, getPillColors } from './Pill';
export type { PillTone } from './Pill';
export { default as LinkPill } from './LinkPill';
export { default as SectionLabel } from './SectionLabel';
export { default as DateBadge } from './DateBadge';
export { ProgressBar, SplitBar, SegmentedBar } from './bars';
export type { SplitSegment } from './bars';
export { default as RingGauge } from './RingGauge';
export {
  useSessionToggle,
  getSessionToggle,
  setSessionToggle,
  resetSessionToggles,
} from './sessionToggle';
export { useGridColumns, WIDE_SCREEN_WIDTH } from './useGridColumns';
