import { useMemo } from 'react';

import { useAccess } from '../../../core/access/accessStore';
import { useNavConfig } from '../../../navigation/dynamic/navConfigStore';
import { DashboardData } from '../model/dashboard.types';
import { useRoleGroup } from '../model/roles';
import { useSourceState } from '../model/sourceStore';
import { getDashboardQuickActions } from '../registry/dashboardRegistry';
import { DASHBOARD_STATS_SOURCE } from '../registry/dataSources';
import { resolveQuickActions } from '../registry/serverWidgets';
import { QuickAction } from '../types/DashboardTypes';

/** The quick actions of the user, from the dashboard API. The dashboard tiles and the bottom bar's Quick button show the same list. */
export const useQuickActions = (): readonly QuickAction[] => {
  const { dashboard } = useNavConfig();
  const role = useRoleGroup();
  const access = useAccess();
  const sent = useSourceState<DashboardData>(DASHBOARD_STATS_SOURCE).data?.quickActions;
  return useMemo(
    () => resolveQuickActions(sent, access, getDashboardQuickActions(dashboard, Number.MAX_SAFE_INTEGER, role)),
    [sent, access, dashboard, role],
  );
};
