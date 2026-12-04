/**
 * The card style helpers now live in shared/ui/tint.ts (reused by every dashboard).
 * Re-exported here so existing imports keep working.
 */
export { cardShadow, getTint } from '../../../../shared/ui/tint';
export type { Tint, TintColors } from '../../../../shared/ui/tint';
