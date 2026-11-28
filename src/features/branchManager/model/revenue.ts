import { TelecallerMetric } from '../../telecaller/model/telecaller.types';
import { BranchRevenue } from './branchManager.types';
import { formatCurrency } from './branchManager.utils';

/** Shown when the API did not send the revenue numbers */
const NONE = '—';

const entries = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`;

/**
 * The four stat cards under the revenue chart: amount (or %) + a short caption
 * (entry count, or the net profit under the margin).
 * Without `revenue` every card shows "—" (nothing is made up).
 */
export const buildRevenueMetrics = (revenue?: BranchRevenue): TelecallerMetric[] => {
  const { totalIncome, totalExpense, profitMargin, toCollect } = revenue ?? {};
  const net = totalIncome && totalExpense ? totalIncome.amount - totalExpense.amount : undefined;

  return [
    {
      key: 'totalIncome',
      label: 'Total income',
      value: totalIncome ? formatCurrency(totalIncome.amount) : NONE,
      caption: totalIncome ? entries(totalIncome.count) : NONE,
      tint: 'green',
    },
    {
      key: 'totalExpense',
      label: 'Total expense',
      value: totalExpense ? formatCurrency(totalExpense.amount) : NONE,
      caption: totalExpense ? entries(totalExpense.count) : NONE,
      tint: 'orange',
    },
    {
      key: 'profitMargin',
      label: 'Profit margin',
      value: profitMargin ? `${profitMargin.percent}%` : NONE,
      caption: net !== undefined ? `Net ${formatCurrency(net)}` : NONE,
      tint: 'blue',
    },
    {
      key: 'toCollect',
      label: 'To collect',
      value: toCollect ? formatCurrency(toCollect.amount) : NONE,
      caption: toCollect ? entries(toCollect.count) : NONE,
      tint: 'orange',
    },
  ];
};
