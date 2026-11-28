import { LeadSource } from './branchManager.types';

export interface LeadSourceRow {
  key: string;
  name: string;
  count: number;
  /** Share of all leads, one decimal (36 of 58 -> 62.1) */
  percent: number;
}

export interface LeadSourceSummary {
  total: number;
  /** Biggest first */
  rows: LeadSourceRow[];
}

const oneDecimal = (n: number) => Math.round(n * 10) / 10;

/** "62.1%" / "20%" */
export const formatPercent = (n: number) => `${oneDecimal(n)}%`;

/**
 * Lead sources, biggest first, with each source's share.
 * Total = the sum of the sources, so the donut and the list always agree.
 */
export const buildLeadSources = (sources: readonly LeadSource[] = []): LeadSourceSummary => {
  const valid = sources.filter(s => s.count > 0);
  const total = valid.reduce((sum, s) => sum + s.count, 0);
  const rows = [...valid]
    .sort((a, b) => b.count - a.count)
    .map(s => ({
      key: s.name.toLowerCase(),
      name: s.name,
      count: s.count,
      percent: total > 0 ? oneDecimal((s.count / total) * 100) : 0,
    }));
  return { total, rows };
};
