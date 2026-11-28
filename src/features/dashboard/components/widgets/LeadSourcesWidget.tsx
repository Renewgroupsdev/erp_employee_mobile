import React, { memo, useCallback, useMemo } from 'react';

import { buildLeadSources } from '../../../branchManager/model/leadSources';
import { withSampleData } from '../../../branchManager/model/sampleData';
import type { BranchDashboardData } from '../../../branchManager/service/dashboardService';
import { useSourceState } from '../../model/sourceStore';
import { WidgetProps } from '../../types/DashboardTypes';
import { showComingSoon } from '../../utils/comingSoon';
import LeadSourcesCard from '../charts/LeadSourcesCard';

/**
 * LEAD_SOURCES: donut + ranked list of leads by source (`stats.leadSources`).
 * Numbers the API does not send come from sample data while USE_SAMPLE_DASHBOARD_DATA is on
 * (branchManager/model/sampleData.ts). "View details" has no screen yet: it shows "coming soon".
 */
const LeadSourcesWidget = ({ widget }: WidgetProps<'LEAD_SOURCES'>) => {
  const { data } = useSourceState<BranchDashboardData>(widget.source);

  const stats = useMemo(() => (data ? withSampleData(data.stats) : null), [data]);
  const summary = useMemo(() => buildLeadSources(stats?.leadSources), [stats]);
  const openDetails = useCallback(() => showComingSoon('Lead sources'), []);

  if (!stats) {
    return null;
  }
  return (
    <LeadSourcesCard
      summary={summary}
      convertedPercent={stats.leadsConvertedPercent ?? null}
      onViewDetails={openDetails}
    />
  );
};

export default memo(LeadSourcesWidget);
