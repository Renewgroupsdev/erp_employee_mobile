import { useCallback, useMemo } from 'react';

import { buildDetailSections } from '../../branchManager/model/branchManager.utils';
import type { BranchDashboardData } from '../../branchManager/service/dashboardService';
import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';

/**
 * Returns `(sectionKey) => (() => void) | undefined`: the press handler that opens the
 * SectionDetail screen (same route + params as always), or undefined when the API did not
 * send that section (so the card is simply not tappable).
 */
export const useSectionOpener = (data: BranchDashboardData | null) => {
  const sectionKeys = useMemo(
    () => new Set(data ? buildDetailSections(data.stats).map(s => s.key) : []),
    [data],
  );

  return useCallback(
    (sectionKey: string) =>
      sectionKeys.has(sectionKey)
        ? () => NavigationService.navigate(Routes.SectionDetail, { sectionKey })
        : undefined,
    [sectionKeys],
  );
};
