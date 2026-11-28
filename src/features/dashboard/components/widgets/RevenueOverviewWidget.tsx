import React, { memo, useMemo, useState } from 'react';

import { formatCurrency } from '../../../branchManager/model/branchManager.utils';
import { buildRevenueMetrics } from '../../../branchManager/model/revenue';
import { withSampleData } from '../../../branchManager/model/sampleData';
import type { BranchDashboardData } from '../../../branchManager/service/dashboardService';
import { SectionLabel, useSessionToggle } from '../../../../shared/ui';
import { buildKeyInsight, RevenueMode } from '../../model/chart';
import { useSourceState } from '../../model/sourceStore';
import { WidgetProps } from '../../types/DashboardTypes';
import KeyInsightCard from '../charts/KeyInsightCard';
import RevenueLineChart from '../charts/RevenueLineChart';
import RevenueStatCards from '../charts/RevenueStatCards';

const NO_POINTS: never[] = [];

/** The four stat cards are hidden until the user opens "Breakdown". Set true to show them at first. */
const REVENUE_BREAKDOWN_DEFAULT_OPEN = false;

/**
 * REVENUE_OVERVIEW: the chart card (Income / Expense toggle), a "Key insight" sentence
 * and four stat cards (total income, total expense, profit margin, to collect) that the
 * "Breakdown" arrow shows or hides.
 * Data: `stats.revenue` from the widget's source. Numbers the API does not send come from
 * sample data while USE_SAMPLE_DASHBOARD_DATA is on (branchManager/model/sampleData.ts).
 * Nothing is drawn until the dashboard data is here.
 */
const RevenueOverviewWidget = ({ widget }: WidgetProps<'REVENUE_OVERVIEW'>) => {
  const { data } = useSourceState<BranchDashboardData>(widget.source);
  const [mode, setMode] = useState<RevenueMode>('income');

  const revenue = useMemo(() => (data ? withSampleData(data.stats).revenue : undefined), [data]);
  const series = revenue?.series ?? NO_POINTS;
  const metrics = useMemo(() => buildRevenueMetrics(revenue), [revenue]);
  const insight = useMemo(
    () => buildKeyInsight(series, mode, formatCurrency),
    [series, mode],
  );

  // The four stat cards start hidden; the arrow shows / hides them (remembered while the app runs)
  const [showBreakdown, toggleBreakdown] = useSessionToggle(
    'revenue.breakdown',
    REVENUE_BREAKDOWN_DEFAULT_OPEN,
  );

  if (!data) {
    return null;
  }
  return (
    <>
      <RevenueLineChart series={series} mode={mode} onModeChange={setMode} />
      {insight ? <KeyInsightCard text={insight} tone={mode} /> : null}
      <SectionLabel
        title="Breakdown"
        count={metrics.length}
        collapsible={{ open: showBreakdown, onToggle: toggleBreakdown }}
      />
      {showBreakdown ? <RevenueStatCards metrics={metrics} /> : null}
    </>
  );
};

export default memo(RevenueOverviewWidget);
