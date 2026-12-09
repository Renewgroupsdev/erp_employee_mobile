import { useMemo } from 'react';

import { useAccess } from '../../../core/access/accessStore';
import { ModuleConfig, serverModules } from './modules';

/** The drawer items for the logged-in user: only the menu the server sent (empty when none). */
export const useMenuModules = (): readonly ModuleConfig[] => {
  const access = useAccess();
  return useMemo(() => serverModules(access) ?? [], [access]);
};
