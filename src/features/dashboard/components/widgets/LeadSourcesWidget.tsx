import React, { memo, useCallback, useMemo } from 'react';

import { buildLeadSources } from '../../model/leadSources';
import type { DashboardData } from '../../model/dashboard.types';
import { useSourceState } from '../../model/sourceStore';
import { WidgetProps } from '../../types/DashboardTypes';
import { showComingSoon } from '../../utils/comingSoon';
import LeadSourcesCard from '../charts/LeadSourcesCard';

/**
 * LEAD_SOURCES: donut + ranked list of leads by source (`stats.leadSources`).
 * Hidden when the API sends no lead sources.
 * "View details" has no screen yet: it shows "coming soon".
 */
const LeadSourcesWidget = ({ widget }: WidgetProps<'LEAD_SOURCES'>) => {
  const { data } = useSourceState<DashboardData>(widget.source);

  const stats = useMemo(() => (data ? data.stats : null), [data]);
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
