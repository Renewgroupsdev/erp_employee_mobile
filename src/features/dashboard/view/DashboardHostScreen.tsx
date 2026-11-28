import React, { memo, useMemo } from 'react';

import { useNavConfig } from '../../../navigation/dynamic/navConfigStore';
import { TabScreenProps } from '../../../navigation/types';
import { getDashboard } from '../registry/dashboardRegistry';

/**
 * COMMON HOME SCREEN
 * Shows the dashboard named in the nav config ("dashboard").
 * A tab can override it with params: { dashboard: 'branchManager' }.
 *
 * Dashboards are built by the shared engine from a DashboardConfig
 * (registry/dashboardRegistry.ts, configs/). A role with genuinely different needs
 * can register a custom screen there instead.
 */
const DashboardHostScreen = ({ route }: TabScreenProps) => {
  const { dashboard } = useNavConfig();

  const params = route.params as { dashboard?: unknown } | undefined;
  const dashboardKey =
    typeof params?.dashboard === 'string' ? params.dashboard : dashboard;

  // Same key = same component: no remount, no reload
  const Dashboard = useMemo(() => getDashboard(dashboardKey), [dashboardKey]);

  return <Dashboard />;
};

export default memo(DashboardHostScreen);
